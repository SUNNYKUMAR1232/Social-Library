package com.openshelf.library;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BookCollectionRepository extends JpaRepository<BookCollection, UUID> {
    List<BookCollection> findByUserIdOrderByNameAsc(UUID userId);
    Optional<BookCollection> findByIdAndUserId(UUID id, UUID userId);
    boolean existsByUserIdAndNameIgnoreCase(UUID userId, String name);
}
