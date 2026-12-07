package com.openshelf.library;

import com.openshelf.books.Book;
import com.openshelf.books.BookFile;
import com.openshelf.books.BookFileRepository;
import com.openshelf.books.BookRepository;
import com.openshelf.common.ApiException;
import com.openshelf.storage.StorageService;
import com.openshelf.users.User;
import com.openshelf.users.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class LibraryService {
    private final UserLibraryRepository userLibraryRepository;
    private final BookCollectionRepository collectionRepository;
    private final BookRepository bookRepository;
    private final BookFileRepository bookFileRepository;
    private final UserService userService;
    private final StorageService storageService;

    public LibraryService(
            UserLibraryRepository userLibraryRepository,
            BookCollectionRepository collectionRepository,
            BookRepository bookRepository,
            BookFileRepository bookFileRepository,
            UserService userService,
            StorageService storageService
    ) {
        this.userLibraryRepository = userLibraryRepository;
        this.collectionRepository = collectionRepository;
        this.bookRepository = bookRepository;
        this.bookFileRepository = bookFileRepository;
        this.userService = userService;
        this.storageService = storageService;
    }

    public Page<LibraryDtos.LibraryItemResponse> getActiveLibrary(
            UUID userId, String q, String format, UUID collectionId, int page, int size
    ) {
        if (collectionId != null) {
            BookCollection col = collectionRepository.findByIdAndUserId(collectionId, userId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
            List<LibraryDtos.LibraryItemResponse> filtered = col.getLibraryEntries().stream()
                    .filter(ul -> ul.getDeletedAt() == null)
                    .filter(ul -> format == null || format.isBlank()
                            || ul.getBook().getFile().getFormat().equalsIgnoreCase(format))
                    .filter(ul -> q == null || q.isBlank()
                            || ul.getBook().getTitle().toLowerCase().contains(q.toLowerCase())
                            || ul.getBook().getAuthor().toLowerCase().contains(q.toLowerCase()))
                    .map(LibraryDtos.LibraryItemResponse::from)
                    .toList();
            return new PageImpl<>(filtered, PageRequest.of(page, Math.min(size, 50)), filtered.size());
        }

        return userLibraryRepository.findActiveLibrary(userId, q, format, PageRequest.of(page, Math.min(size, 50)))
                .map(LibraryDtos.LibraryItemResponse::from);
    }

    @Transactional
    public LibraryDtos.LibraryItemResponse addCatalogBookToLibrary(UUID userId, UUID bookId) {
        User user = userService.getById(userId);
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found"));

        if (!book.isPublicCatalog() && !book.getUploadedBy().getId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Book is not in the public catalog");
        }

        UserLibrary entry = userLibraryRepository.findByUserIdAndBookId(userId, bookId)
                .map(existing -> {
                    existing.setDeletedAt(null);
                    existing.setExpiresAt(null);
                    return existing;
                })
                .orElseGet(() -> {
                    UserLibrary ul = new UserLibrary();
                    ul.setUser(user);
                    ul.setBook(book);
                    return ul;
                });

        return LibraryDtos.LibraryItemResponse.from(userLibraryRepository.save(entry));
    }

    @Transactional
    public LibraryDtos.LibraryItemResponse moveToTrash(UUID userId, UUID bookId) {
        User user = userService.getById(userId);
        UserLibrary entry = userLibraryRepository.findByUserIdAndBookId(userId, bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found in your library"));

        if (entry.getDeletedAt() == null) {
            Instant now = Instant.now();
            entry.setDeletedAt(now);
            Integer retentionDays = user.getTrashRetentionDays();
            entry.setExpiresAt(retentionDays != null ? now.plus(retentionDays, ChronoUnit.DAYS) : null);
            entry = userLibraryRepository.save(entry);
        }
        return LibraryDtos.LibraryItemResponse.from(entry);
    }

    public List<LibraryDtos.LibraryItemResponse> getTrash(UUID userId) {
        return userLibraryRepository.findTrashByUserId(userId).stream()
                .map(LibraryDtos.LibraryItemResponse::from)
                .toList();
    }

    @Transactional
    public LibraryDtos.LibraryItemResponse restoreFromTrash(UUID userId, UUID bookId) {
        UserLibrary entry = userLibraryRepository.findByUserIdAndBookId(userId, bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found in your library"));
        entry.setDeletedAt(null);
        entry.setExpiresAt(null);
        return LibraryDtos.LibraryItemResponse.from(userLibraryRepository.save(entry));
    }

    @Transactional
    public void permanentlyDelete(UUID userId, UUID bookId) {
        UserLibrary entry = userLibraryRepository.findByUserIdAndBookId(userId, bookId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found in your library"));
        permanentlyDeleteEntry(entry);
    }

    @Transactional
    public void permanentlyDeleteEntry(UserLibrary entry) {
        Book book = entry.getBook();
        UUID bookId = book.getId();
        userLibraryRepository.delete(entry);
        userLibraryRepository.flush();

        // Only delete the Book and physical BookFile if no library references remain
        // and it is not a shared public catalog book.
        long remainingRefs = userLibraryRepository.countByBookId(bookId);
        if (remainingRefs == 0 && !book.isPublicCatalog()) {
            BookFile file = book.getFile();
            UUID fileId = file.getId();
            bookRepository.delete(book);
            bookRepository.flush();

            if (bookRepository.countByFileId(fileId) == 0) {
                String storageKey = file.getStorageKey();
                bookFileRepository.delete(file);
                storageService.deleteIfExists(storageKey);
            }
        }
    }

    // --- Collections ---

    public List<LibraryDtos.CollectionResponse> listCollections(UUID userId) {
        return collectionRepository.findByUserIdOrderByNameAsc(userId).stream()
                .map(LibraryDtos.CollectionResponse::from)
                .toList();
    }

    @Transactional
    public LibraryDtos.CollectionResponse createCollection(UUID userId, LibraryDtos.CreateCollectionRequest req) {
        String name = req.name().trim();
        if (collectionRepository.existsByUserIdAndNameIgnoreCase(userId, name)) {
            throw new ApiException(HttpStatus.CONFLICT, "Collection with this name already exists");
        }
        User user = userService.getById(userId);
        BookCollection c = new BookCollection();
        c.setUser(user);
        c.setName(name);
        c.setDescription(req.description());
        return LibraryDtos.CollectionResponse.from(collectionRepository.save(c));
    }

    @Transactional
    public LibraryDtos.CollectionResponse updateCollection(UUID userId, UUID collectionId, LibraryDtos.UpdateCollectionRequest req) {
        BookCollection c = collectionRepository.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
        if (req.name() != null) {
            c.setName(req.name().trim());
        }
        if (req.description() != null) {
            c.setDescription(req.description());
        }
        return LibraryDtos.CollectionResponse.from(collectionRepository.save(c));
    }

    @Transactional
    public void deleteCollection(UUID userId, UUID collectionId) {
        BookCollection c = collectionRepository.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
        collectionRepository.delete(c);
    }

    @Transactional
    public LibraryDtos.CollectionResponse addBookToCollection(UUID userId, UUID collectionId, UUID bookId) {
        BookCollection c = collectionRepository.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
        UserLibrary entry = userLibraryRepository.findByUserIdAndBookId(userId, bookId)
                .filter(ul -> ul.getDeletedAt() == null)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Active book not found in your library"));
        c.getLibraryEntries().add(entry);
        return LibraryDtos.CollectionResponse.from(collectionRepository.save(c));
    }

    @Transactional
    public LibraryDtos.CollectionResponse removeBookFromCollection(UUID userId, UUID collectionId, UUID bookId) {
        BookCollection c = collectionRepository.findByIdAndUserId(collectionId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
        c.getLibraryEntries().removeIf(ul -> ul.getBook().getId().equals(bookId));
        return LibraryDtos.CollectionResponse.from(collectionRepository.save(c));
    }
}
