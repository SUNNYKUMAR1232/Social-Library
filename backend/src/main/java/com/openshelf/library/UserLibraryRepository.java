package com.openshelf.library;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserLibraryRepository extends JpaRepository<UserLibrary, UUID> {
    boolean existsByUserIdAndBookId(UUID userId, UUID bookId);
    Optional<UserLibrary> findByUserIdAndBookId(UUID userId, UUID bookId);
    long countByBookId(UUID bookId);

    @Query("""
        SELECT ul FROM UserLibrary ul
        JOIN FETCH ul.book b
        JOIN FETCH b.file f
        WHERE ul.user.id = :userId
          AND ul.deletedAt IS NULL
          AND (:q IS NULL OR :q = '' OR
               LOWER(b.title) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(b.author) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(b.isbn, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:format IS NULL OR :format = '' OR f.format = UPPER(:format))
        ORDER BY ul.addedAt DESC
        """)
    Page<UserLibrary> findActiveLibrary(
            @Param("userId") UUID userId,
            @Param("q") String q,
            @Param("format") String format,
            Pageable pageable
    );

    @Query("""
        SELECT ul FROM UserLibrary ul
        JOIN FETCH ul.book b
        JOIN FETCH b.file f
        WHERE ul.user.id = :userId
          AND ul.deletedAt IS NOT NULL
        ORDER BY ul.deletedAt DESC
        """)
    List<UserLibrary> findTrashByUserId(@Param("userId") UUID userId);

    List<UserLibrary> findAllByDeletedAtIsNotNullAndExpiresAtBefore(Instant now);
}
