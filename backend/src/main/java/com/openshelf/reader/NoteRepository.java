package com.openshelf.reader;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    List<Note> findByUserIdAndBookIdOrderByCreatedAtDesc(UUID userId, UUID bookId);
    Optional<Note> findByIdAndUserId(UUID id, UUID userId);
}
