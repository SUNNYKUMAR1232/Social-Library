package com.openshelf.library;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Component
public class TrashCleanupScheduler {
    private static final Logger log = LoggerFactory.getLogger(TrashCleanupScheduler.class);
    private final UserLibraryRepository userLibraryRepository;
    private final LibraryService libraryService;

    public TrashCleanupScheduler(UserLibraryRepository userLibraryRepository, LibraryService libraryService) {
        this.userLibraryRepository = userLibraryRepository;
        this.libraryService = libraryService;
    }

    /**
     * Runs every hour to permanently delete expired trash items and prune unreferenced files.
     */
    @Scheduled(cron = "0 0 * * * *")
    public void cleanExpiredTrash() {
        List<UserLibrary> expired = userLibraryRepository.findAllByDeletedAtIsNotNullAndExpiresAtBefore(Instant.now());
        if (expired.isEmpty()) {
            return;
        }
        int deletedCount = 0;
        for (UserLibrary entry : expired) {
            try {
                libraryService.permanentlyDeleteEntry(entry);
                deletedCount++;
            } catch (Exception e) {
                log.warn("Failed to purge expired trash entry {}: {}", entry.getId(), e.getMessage());
            }
        }
        log.info("Trash cleanup purged {} expired library entries", deletedCount);
    }
}
