package com.openshelf.books;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface BookFileRepository extends JpaRepository<BookFile, UUID> {
    Optional<BookFile> findBySha256Hash(String sha256Hash);
}
