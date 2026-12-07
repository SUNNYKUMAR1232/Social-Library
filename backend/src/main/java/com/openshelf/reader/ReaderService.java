package com.openshelf.reader;

import com.openshelf.books.Book;
import com.openshelf.books.BookService;
import com.openshelf.common.ApiException;
import com.openshelf.users.User;
import com.openshelf.users.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Service
public class ReaderService {
    private final ReadingProgressRepository progressRepository;
    private final BookmarkRepository bookmarkRepository;
    private final HighlightRepository highlightRepository;
    private final NoteRepository noteRepository;
    private final BookService bookService;
    private final UserService userService;

    public ReaderService(
            ReadingProgressRepository progressRepository,
            BookmarkRepository bookmarkRepository,
            HighlightRepository highlightRepository,
            NoteRepository noteRepository,
            BookService bookService,
            UserService userService
    ) {
        this.progressRepository = progressRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.highlightRepository = highlightRepository;
        this.noteRepository = noteRepository;
        this.bookService = bookService;
        this.userService = userService;
    }

    public ReaderDtos.ReaderStateResponse getState(UUID userId, UUID bookId) {
        bookService.getAccessibleBook(userId, bookId);
        ReaderDtos.ProgressResponse progress = progressRepository.findByUserIdAndBookId(userId, bookId)
                .map(ReaderDtos.ProgressResponse::from)
                .orElse(new ReaderDtos.ProgressResponse("", BigDecimal.ZERO, 1, 1, null));

        var bookmarks = bookmarkRepository.findByUserIdAndBookIdOrderByCreatedAtDesc(userId, bookId)
                .stream().map(ReaderDtos.BookmarkResponse::from).toList();
        var highlights = highlightRepository.findByUserIdAndBookIdOrderByCreatedAtDesc(userId, bookId)
                .stream().map(ReaderDtos.HighlightResponse::from).toList();
        var notes = noteRepository.findByUserIdAndBookIdOrderByCreatedAtDesc(userId, bookId)
                .stream().map(ReaderDtos.NoteResponse::from).toList();

        return new ReaderDtos.ReaderStateResponse(progress, bookmarks, highlights, notes);
    }

    @Transactional
    public ReaderDtos.ProgressResponse upsertProgress(UUID userId, UUID bookId, ReaderDtos.UpsertProgressRequest req) {
        Book book = bookService.getAccessibleBook(userId, bookId);
        User user = userService.getById(userId);

        ReadingProgress rp = progressRepository.findByUserIdAndBookId(userId, bookId)
                .orElseGet(() -> {
                    ReadingProgress created = new ReadingProgress();
                    created.setUser(user);
                    created.setBook(book);
                    return created;
                });

        if (req.location() != null) rp.setLocation(req.location());
        if (req.percentage() != null) rp.setPercentage(req.percentage());
        if (req.currentPage() != null && req.currentPage() > 0) rp.setCurrentPage(req.currentPage());
        if (req.totalPages() != null && req.totalPages() > 0) rp.setTotalPages(req.totalPages());
        rp.setUpdatedAt(Instant.now());

        return ReaderDtos.ProgressResponse.from(progressRepository.save(rp));
    }

    @Transactional
    public ReaderDtos.BookmarkResponse addBookmark(UUID userId, UUID bookId, ReaderDtos.CreateBookmarkRequest req) {
        Book book = bookService.getAccessibleBook(userId, bookId);
        User user = userService.getById(userId);

        Bookmark b = new Bookmark();
        b.setUser(user);
        b.setBook(book);
        b.setLocation(req.location());
        b.setPageNumber(req.pageNumber());
        b.setLabel((req.label() != null && !req.label().isBlank()) ? req.label().trim() : "Bookmark");
        return ReaderDtos.BookmarkResponse.from(bookmarkRepository.save(b));
    }

    @Transactional
    public void deleteBookmark(UUID userId, UUID bookmarkId) {
        Bookmark b = bookmarkRepository.findByIdAndUserId(bookmarkId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Bookmark not found"));
        bookmarkRepository.delete(b);
    }

    @Transactional
    public ReaderDtos.HighlightResponse addHighlight(UUID userId, UUID bookId, ReaderDtos.CreateHighlightRequest req) {
        Book book = bookService.getAccessibleBook(userId, bookId);
        User user = userService.getById(userId);

        Highlight h = new Highlight();
        h.setUser(user);
        h.setBook(book);
        h.setLocation(req.location());
        h.setSelectedText(req.selectedText());
        h.setColor((req.color() != null && !req.color().isBlank()) ? req.color().trim() : "yellow");
        h.setNote(req.note());
        return ReaderDtos.HighlightResponse.from(highlightRepository.save(h));
    }

    @Transactional
    public ReaderDtos.HighlightResponse updateHighlight(UUID userId, UUID highlightId, ReaderDtos.UpdateHighlightRequest req) {
        Highlight h = highlightRepository.findByIdAndUserId(highlightId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Highlight not found"));
        if (req.color() != null && !req.color().isBlank()) h.setColor(req.color().trim());
        if (req.note() != null) h.setNote(req.note());
        return ReaderDtos.HighlightResponse.from(highlightRepository.save(h));
    }

    @Transactional
    public void deleteHighlight(UUID userId, UUID highlightId) {
        Highlight h = highlightRepository.findByIdAndUserId(highlightId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Highlight not found"));
        highlightRepository.delete(h);
    }

    @Transactional
    public ReaderDtos.NoteResponse addNote(UUID userId, UUID bookId, ReaderDtos.CreateNoteRequest req) {
        Book book = bookService.getAccessibleBook(userId, bookId);
        User user = userService.getById(userId);

        Note n = new Note();
        n.setUser(user);
        n.setBook(book);
        n.setLocation(req.location() != null ? req.location() : "");
        n.setPageNumber(req.pageNumber());
        n.setContent(req.content().trim());
        return ReaderDtos.NoteResponse.from(noteRepository.save(n));
    }

    @Transactional
    public ReaderDtos.NoteResponse updateNote(UUID userId, UUID noteId, ReaderDtos.UpdateNoteRequest req) {
        Note n = noteRepository.findByIdAndUserId(noteId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Note not found"));
        n.setContent(req.content().trim());
        return ReaderDtos.NoteResponse.from(noteRepository.save(n));
    }

    @Transactional
    public void deleteNote(UUID userId, UUID noteId) {
        Note n = noteRepository.findByIdAndUserId(noteId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Note not found"));
        noteRepository.delete(n);
    }
}
