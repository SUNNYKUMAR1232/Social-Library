package com.openshelf.library;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/collections")
public class CollectionController {
    private final LibraryService libraryService;

    public CollectionController(LibraryService libraryService) {
        this.libraryService = libraryService;
    }

    @GetMapping
    public List<LibraryDtos.CollectionResponse> list(@AuthenticationPrincipal UUID userId) {
        return libraryService.listCollections(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LibraryDtos.CollectionResponse create(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody LibraryDtos.CreateCollectionRequest request
    ) {
        return libraryService.createCollection(userId, request);
    }

    @PatchMapping("/{collectionId}")
    public LibraryDtos.CollectionResponse update(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID collectionId,
            @Valid @RequestBody LibraryDtos.UpdateCollectionRequest request
    ) {
        return libraryService.updateCollection(userId, collectionId, request);
    }

    @DeleteMapping("/{collectionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID collectionId
    ) {
        libraryService.deleteCollection(userId, collectionId);
    }

    @PostMapping("/{collectionId}/books/{bookId}")
    public LibraryDtos.CollectionResponse addBook(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID collectionId,
            @PathVariable UUID bookId
    ) {
        return libraryService.addBookToCollection(userId, collectionId, bookId);
    }

    @DeleteMapping("/{collectionId}/books/{bookId}")
    public LibraryDtos.CollectionResponse removeBook(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID collectionId,
            @PathVariable UUID bookId
    ) {
        return libraryService.removeBookFromCollection(userId, collectionId, bookId);
    }
}
