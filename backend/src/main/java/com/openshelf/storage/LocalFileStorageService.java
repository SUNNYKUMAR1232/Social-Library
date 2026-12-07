package com.openshelf.storage;

import com.openshelf.common.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Service
public class LocalFileStorageService implements StorageService {
    private final Path basePath;

    public LocalFileStorageService(@Value("${app.storage.base-path}") String basePath) {
        this.basePath = Paths.get(basePath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.basePath);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize book storage directory: " + this.basePath, e);
        }
    }

    @Override
    public StoredFileMetadata storeIfAbsent(MultipartFile file, String format) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is empty");
        }

        String normalizedFormat = detectAndValidateFormat(file, format);
        String mimeType = "PDF".equals(normalizedFormat) ? "application/pdf" : "application/epub+zip";
        String ext = normalizedFormat.toLowerCase();

        Path tempFile = null;
        try {
            tempFile = Files.createTempFile(basePath, "upload-", "." + ext);
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            try (InputStream in = new DigestInputStream(file.getInputStream(), md)) {
                Files.copy(in, tempFile, StandardCopyOption.REPLACE_EXISTING);
            }
            String sha256 = HexFormat.of().formatHex(md.digest());
            String storageKey = sha256.substring(0, 2) + "/" + sha256 + "." + ext;
            Path targetPath = basePath.resolve(storageKey).normalize();
            if (!targetPath.startsWith(basePath)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage path");
            }
            Files.createDirectories(targetPath.getParent());
            if (!Files.exists(targetPath)) {
                Files.move(tempFile, targetPath, StandardCopyOption.REPLACE_EXISTING);
            } else {
                Files.deleteIfExists(tempFile);
            }

            String originalName = file.getOriginalFilename() != null
                    ? Path.of(file.getOriginalFilename()).getFileName().toString()
                    : "book." + ext;

            return new StoredFileMetadata(
                    sha256,
                    storageKey,
                    originalName,
                    normalizedFormat,
                    mimeType,
                    file.getSize()
            );
        } catch (IOException | NoSuchAlgorithmException e) {
            if (tempFile != null) {
                try { Files.deleteIfExists(tempFile); } catch (IOException ignored) {}
            }
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded book");
        }
    }

    @Override
    public Resource loadAsResource(String storageKey) {
        try {
            Path filePath = basePath.resolve(storageKey).normalize();
            if (!filePath.startsWith(basePath) || !Files.exists(filePath)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Book file not found");
            }
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Invalid file path");
        }
    }

    @Override
    public void deleteIfExists(String storageKey) {
        try {
            Path filePath = basePath.resolve(storageKey).normalize();
            if (filePath.startsWith(basePath)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
        }
    }

    private String detectAndValidateFormat(MultipartFile file, String requestedFormat) {
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String format;
        if (requestedFormat != null && !requestedFormat.isBlank()) {
            format = requestedFormat.trim().toUpperCase();
        } else if (original.endsWith(".pdf")) {
            format = "PDF";
        } else if (original.endsWith(".epub")) {
            format = "EPUB";
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF and EPUB formats are supported");
        }

        if (!"PDF".equals(format) && !"EPUB".equals(format)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF and EPUB formats are supported");
        }

        try (InputStream is = file.getInputStream()) {
            byte[] header = is.readNBytes(4);
            if ("PDF".equals(format)) {
                if (header.length < 4 || header[0] != '%' || header[1] != 'P' || header[2] != 'D' || header[3] != 'F') {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid PDF file signature");
                }
            } else {
                // EPUB is a ZIP container starting with PK\x03\x04
                if (header.length < 4 || header[0] != 0x50 || header[1] != 0x4B || header[2] != 0x03 || header[3] != 0x04) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid EPUB file signature");
                }
            }
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to read uploaded file");
        }
        return format;
    }
}
