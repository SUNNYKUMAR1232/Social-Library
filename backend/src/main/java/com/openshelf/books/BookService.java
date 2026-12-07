package com.openshelf.books;

import com.openshelf.common.ApiException;
import com.openshelf.library.UserLibrary;
import com.openshelf.library.UserLibraryRepository;
import com.openshelf.storage.StorageService;
import com.openshelf.users.User;
import com.openshelf.users.UserService;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;
import java.util.UUID;

@Service
public class BookService {
    private static final Set<String> ALLOWED_LICENSES = Set.of(
            "USER_PRIVATE", "PUBLIC_DOMAIN", "OPEN_LICENSE", "PUBLISHER_LICENSED"
    );

    private final BookRepository bookRepository;
    private final BookFileRepository bookFileRepository;
    private final UserLibraryRepository userLibraryRepository;
    private final UserService userService;
    private final StorageService storageService;

    public BookService(
            BookRepository bookRepository,
            BookFileRepository bookFileRepository,
            UserLibraryRepository userLibraryRepository,
            UserService userService,
            StorageService storageService
    ) {
        this.bookRepository = bookRepository;
        this.bookFileRepository = bookFileRepository;
        this.userLibraryRepository = userLibraryRepository;
        this.userService = userService;
        this.storageService = storageService;
    }

    @Transactional
    public BookDtos.BookResponse uploadBook(
            UUID userId,
            MultipartFile file,
            String title,
            String author,
            String isbn,
            String description,
            String category,
            String tags,
            String licenseType,
            boolean publicCatalog,
            boolean allowDownload
    ) {
        User user = userService.getById(userId);
        String resolvedLicense = (licenseType == null || licenseType.isBlank())
                ? "USER_PRIVATE"
                : licenseType.trim().toUpperCase();
        if (!ALLOWED_LICENSES.contains(resolvedLicense)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid licenseType");
        }
        if (publicCatalog && "USER_PRIVATE".equals(resolvedLicense)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Private-license books cannot be published to the public catalog");
        }

        StorageService.StoredFileMetadata stored = storageService.storeIfAbsent(file, null);
        BookFile bookFile = bookFileRepository.findBySha256Hash(stored.sha256Hash())
                .orElseGet(() -> {
                    BookFile bf = new BookFile();
                    bf.setSha256Hash(stored.sha256Hash());
                    bf.setStorageKey(stored.storageKey());
                    bf.setOriginalFilename(stored.originalFilename());
                    bf.setFormat(stored.format());
                    bf.setMimeType(stored.mimeType());
                    bf.setFileSizeBytes(stored.sizeBytes());
                    return bookFileRepository.save(bf);
                });

        String resolvedTitle = (title != null && !title.isBlank())
                ? title.trim()
                : stripExtension(stored.originalFilename());

        Book book = new Book();
        book.setFile(bookFile);
        book.setUploadedBy(user);
        book.setTitle(resolvedTitle);
        book.setAuthor((author != null && !author.isBlank()) ? author.trim() : "Unknown Author");
        book.setIsbn(trimOrNull(isbn));
        book.setDescription(trimOrNull(description));
        book.setCategory(trimOrNull(category));
        book.setTags(trimOrNull(tags));
        book.setLicenseType(resolvedLicense);
        book.setPublicCatalog(publicCatalog);
        book.setAllowDownload(allowDownload);
        book = bookRepository.save(book);

        UserLibrary entry = new UserLibrary();
        entry.setUser(user);
        entry.setBook(book);
        userLibraryRepository.save(entry);

        return BookDtos.BookResponse.from(book);
    }

    public Page<BookDtos.BookResponse> searchPublicCatalog(String q, String format, int page, int size) {
        return bookRepository.searchPublicCatalog(q, format, PageRequest.of(page, Math.min(size, 50)))
                .map(BookDtos.BookResponse::from);
    }

    public Book getAccessibleBook(UUID userId, UUID bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found"));
        boolean isOwner = book.getUploadedBy().getId().equals(userId);
        boolean inLibrary = userLibraryRepository.existsByUserIdAndBookId(userId, bookId);
        if (!isOwner && !inLibrary && !book.isPublicCatalog()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this book");
        }
        return book;
    }

    @Transactional
    public BookDtos.BookResponse updateMetadata(UUID userId, UUID bookId, BookDtos.UpdateBookRequest req) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found"));
        if (!book.getUploadedBy().getId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the uploader can edit this book's metadata");
        }
        if (req.title() != null) book.setTitle(req.title().trim());
        if (req.author() != null) book.setAuthor(req.author().trim());
        if (req.isbn() != null) book.setIsbn(trimOrNull(req.isbn()));
        if (req.description() != null) book.setDescription(trimOrNull(req.description()));
        if (req.category() != null) book.setCategory(trimOrNull(req.category()));
        if (req.tags() != null) book.setTags(trimOrNull(req.tags()));
        if (req.allowDownload() != null) book.setAllowDownload(req.allowDownload());
        return BookDtos.BookResponse.from(bookRepository.save(book));
    }

    public LoadedBookFile loadBookFile(UUID userId, UUID bookId, boolean asDownload) {
        Book book = getAccessibleBook(userId, bookId);
        if (asDownload && !book.isAllowDownload() && !book.getUploadedBy().getId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Downloading is not permitted for this book");
        }
        Resource resource = storageService.loadAsResource(book.getFile().getStorageKey());
        return new LoadedBookFile(book, resource);
    }

    public record LoadedBookFile(Book book, Resource resource) {}

    private String stripExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return idx > 0 ? filename.substring(0, idx) : filename;
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String trimmed = s.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
