package com.openshelf.reader;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HighlightRepository extends JpaRepository<Highlight, UUID> {
    List<Highlight> findByUserIdAndBookIdOrderByCreatedAtDesc(UUID userId, UUID bookId);
    Optional<Highlight> findByIdAndUserId(UUID id, UUID userId);
}
