package com.openshelf.books;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface BookRepository extends JpaRepository<Book, UUID> {
    long countByFileId(UUID fileId);

    @Query("""
        SELECT b FROM Book b
        JOIN FETCH b.file f
        WHERE b.publicCatalog = true
          AND (:q IS NULL OR :q = '' OR
               LOWER(b.title) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(b.author) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(b.isbn, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:format IS NULL OR :format = '' OR f.format = UPPER(:format))
        ORDER BY b.createdAt DESC
        """)
    Page<Book> searchPublicCatalog(
            @Param("q") String q,
            @Param("format") String format,
            Pageable pageable
    );
}
