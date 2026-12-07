package com.openshelf.library;

import com.openshelf.books.BookDtos;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class LibraryDtos {
    public record LibraryItemResponse(
            UUID libraryEntryId,
            BookDtos.BookResponse book,
            Instant addedAt,
            Instant deletedAt,
            Instant expiresAt
    ) {
        public static LibraryItemResponse from(UserLibrary ul) {
            return new LibraryItemResponse(
                    ul.getId(),
                    BookDtos.BookResponse.from(ul.getBook()),
                    ul.getAddedAt(),
                    ul.getDeletedAt(),
                    ul.getExpiresAt()
            );
        }
    }

    public record CollectionResponse(
            UUID id,
            String name,
            String description,
            long bookCount,
            List<UUID> bookIds,
            Instant createdAt
    ) {
        public static CollectionResponse from(BookCollection c) {
            List<UUID> activeBookIds = c.getLibraryEntries().stream()
                    .filter(ul -> ul.getDeletedAt() == null)
                    .map(ul -> ul.getBook().getId())
                    .toList();
            return new CollectionResponse(
                    c.getId(),
                    c.getName(),
                    c.getDescription(),
                    activeBookIds.size(),
                    activeBookIds,
                    c.getCreatedAt()
            );
        }
    }

    public record CreateCollectionRequest(
            @NotBlank @Size(min = 1, max = 120) String name,
            String description
    ) {}

    public record UpdateCollectionRequest(
            @Size(min = 1, max = 120) String name,
            String description
    ) {}
}
