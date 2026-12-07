package com.openshelf.reader;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/reader/{bookId}")
public class ReaderController {
    private final ReaderService readerService;

    public ReaderController(ReaderService readerService) {
        this.readerService = readerService;
    }

    @GetMapping("/state")
    public ReaderDtos.ReaderStateResponse getState(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        return readerService.getState(userId, bookId);
    }

    @PutMapping("/progress")
    public ReaderDtos.ProgressResponse upsertProgress(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @RequestBody ReaderDtos.UpsertProgressRequest request
    ) {
        return readerService.upsertProgress(userId, bookId, request);
    }

    @PostMapping("/bookmarks")
    @ResponseStatus(HttpStatus.CREATED)
    public ReaderDtos.BookmarkResponse addBookmark(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @Valid @RequestBody ReaderDtos.CreateBookmarkRequest request
    ) {
        return readerService.addBookmark(userId, bookId, request);
    }

    @DeleteMapping("/bookmarks/{bookmarkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBookmark(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @PathVariable UUID bookmarkId
    ) {
        readerService.deleteBookmark(userId, bookmarkId);
    }

    @PostMapping("/highlights")
    @ResponseStatus(HttpStatus.CREATED)
    public ReaderDtos.HighlightResponse addHighlight(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @Valid @RequestBody ReaderDtos.CreateHighlightRequest request
    ) {
        return readerService.addHighlight(userId, bookId, request);
    }

    @PatchMapping("/highlights/{highlightId}")
    public ReaderDtos.HighlightResponse updateHighlight(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @PathVariable UUID highlightId,
            @RequestBody ReaderDtos.UpdateHighlightRequest request
    ) {
        return readerService.updateHighlight(userId, highlightId, request);
    }

    @DeleteMapping("/highlights/{highlightId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHighlight(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @PathVariable UUID highlightId
    ) {
        readerService.deleteHighlight(userId, highlightId);
    }

    @PostMapping("/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public ReaderDtos.NoteResponse addNote(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @Valid @RequestBody ReaderDtos.CreateNoteRequest request
    ) {
        return readerService.addNote(userId, bookId, request);
    }

    @PatchMapping("/notes/{noteId}")
    public ReaderDtos.NoteResponse updateNote(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @PathVariable UUID noteId,
            @Valid @RequestBody ReaderDtos.UpdateNoteRequest request
    ) {
        return readerService.updateNote(userId, noteId, request);
    }

    @DeleteMapping("/notes/{noteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNote(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @PathVariable UUID noteId
    ) {
        readerService.deleteNote(userId, noteId);
    }
}
