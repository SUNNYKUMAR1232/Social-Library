package com.openshelf.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {
    StoredFileMetadata storeIfAbsent(MultipartFile file, String format);
    Resource loadAsResource(String storageKey);
    void deleteIfExists(String storageKey);

    record StoredFileMetadata(
            String sha256Hash,
            String storageKey,
            String originalFilename,
            String format,
            String mimeType,
            long sizeBytes
    ) {}
}
