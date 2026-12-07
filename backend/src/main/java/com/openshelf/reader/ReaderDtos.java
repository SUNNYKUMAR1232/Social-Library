package com.openshelf.reader;

import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class ReaderDtos {
    public record ProgressResponse(
            String location,
            BigDecimal percentage,
            int currentPage,
            int totalPages,
            Instant updatedAt
    ) {
        public static ProgressResponse from(ReadingProgress rp) {
            return new ProgressResponse(
                    rp.getLocation(),
                    rp.getPercentage(),
                    rp.getCurrentPage(),
                    rp.getTotalPages(),
                    rp.getUpdatedAt()
            );
        }
    }

    public record BookmarkResponse(
            UUID id,
            String location,
            Integer pageNumber,
            String label,
            Instant createdAt
    ) {
        public static BookmarkResponse from(Bookmark b) {
            return new BookmarkResponse(b.getId(), b.getLocation(), b.getPageNumber(), b.getLabel(), b.getCreatedAt());
        }
    }

    public record HighlightResponse(
            UUID id,
            String location,
            String selectedText,
            String color,
            String note,
            Instant createdAt
    ) {
        public static HighlightResponse from(Highlight h) {
            return new HighlightResponse(h.getId(), h.getLocation(), h.getSelectedText(), h.getColor(), h.getNote(), h.getCreatedAt());
        }
    }

    public record NoteResponse(
            UUID id,
            String location,
            Integer pageNumber,
            String content,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static NoteResponse from(Note n) {
            return new NoteResponse(n.getId(), n.getLocation(), n.getPageNumber(), n.getContent(), n.getCreatedAt(), n.getUpdatedAt());
        }
    }

    public record ReaderStateResponse(
            ProgressResponse progress,
            List<BookmarkResponse> bookmarks,
            List<HighlightResponse> highlights,
            List<NoteResponse> notes
    ) {}

    public record UpsertProgressRequest(
            String location,
            BigDecimal percentage,
            Integer currentPage,
            Integer totalPages
    ) {}

    public record CreateBookmarkRequest(
            @NotBlank String location,
            Integer pageNumber,
            String label
    ) {}

    public record CreateHighlightRequest(
            @NotBlank String location,
            @NotBlank String selectedText,
            String color,
            String note
    ) {}

    public record UpdateHighlightRequest(
            String color,
            String note
    ) {}

    public record CreateNoteRequest(
            String location,
            Integer pageNumber,
            @NotBlank String content
    ) {}

    public record UpdateNoteRequest(
            @NotBlank String content
    ) {}
}
