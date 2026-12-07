package com.openshelf.books;

import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public class BookDtos {
    public record BookResponse(
            UUID id,
            String title,
            String author,
            String isbn,
            String description,
            String category,
            String tags,
            String format,
            long fileSizeBytes,
            String licenseType,
            boolean publicCatalog,
            boolean allowDownload,
            UUID uploadedById,
            Instant createdAt
    ) {
        public static BookResponse from(Book b) {
            return new BookResponse(
                    b.getId(),
                    b.getTitle(),
                    b.getAuthor(),
                    b.getIsbn(),
                    b.getDescription(),
                    b.getCategory(),
                    b.getTags(),
                    b.getFile().getFormat(),
                    b.getFile().getFileSizeBytes(),
                    b.getLicenseType(),
                    b.isPublicCatalog(),
                    b.isAllowDownload(),
                    b.getUploadedBy().getId(),
                    b.getCreatedAt()
            );
        }
    }

    public record UpdateBookRequest(
            @Size(min = 1, max = 255) String title,
            @Size(min = 1, max = 255) String author,
            @Size(max = 32) String isbn,
            String description,
            @Size(max = 100) String category,
            @Size(max = 255) String tags,
            Boolean allowDownload
    ) {}
}
