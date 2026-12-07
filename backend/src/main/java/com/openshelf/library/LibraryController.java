package com.openshelf.library;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/library")
public class LibraryController {
    private final LibraryService libraryService;

    public LibraryController(LibraryService libraryService) {
        this.libraryService = libraryService;
    }

    @GetMapping
    public Page<LibraryDtos.LibraryItemResponse> getLibrary(
            @AuthenticationPrincipal UUID userId,
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "format", required = false) String format,
            @RequestParam(value = "collectionId", required = false) UUID collectionId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        return libraryService.getActiveLibrary(userId, q, format, collectionId, page, size);
    }

    @PostMapping("/{bookId}")
    @ResponseStatus(HttpStatus.CREATED)
    public LibraryDtos.LibraryItemResponse addBook(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        return libraryService.addCatalogBookToLibrary(userId, bookId);
    }

    @DeleteMapping("/{bookId}")
    public LibraryDtos.LibraryItemResponse moveToTrash(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        return libraryService.moveToTrash(userId, bookId);
    }

    @GetMapping("/trash")
    public List<LibraryDtos.LibraryItemResponse> getTrash(@AuthenticationPrincipal UUID userId) {
        return libraryService.getTrash(userId);
    }

    @PostMapping("/{bookId}/restore")
    public LibraryDtos.LibraryItemResponse restore(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        return libraryService.restoreFromTrash(userId, bookId);
    }

    @DeleteMapping("/{bookId}/permanent")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void permanentlyDelete(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        libraryService.permanentlyDelete(userId, bookId);
    }
}
