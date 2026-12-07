package com.openshelf.books;

import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class BookController {
    private final BookService bookService;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @PostMapping(value = "/books/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public BookDtos.BookResponse uploadBook(
            @AuthenticationPrincipal UUID userId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "author", required = false) String author,
            @RequestParam(value = "isbn", required = false) String isbn,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "tags", required = false) String tags,
            @RequestParam(value = "licenseType", required = false) String licenseType,
            @RequestParam(value = "publicCatalog", defaultValue = "false") boolean publicCatalog,
            @RequestParam(value = "allowDownload", defaultValue = "true") boolean allowDownload
    ) {
        return bookService.uploadBook(
                userId, file, title, author, isbn, description,
                category, tags, licenseType, publicCatalog, allowDownload
        );
    }

    @GetMapping("/catalog")
    public Page<BookDtos.BookResponse> browseCatalog(
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "format", required = false) String format,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        return bookService.searchPublicCatalog(q, format, page, size);
    }

    @GetMapping("/books/{bookId}")
    public BookDtos.BookResponse getBook(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId
    ) {
        return BookDtos.BookResponse.from(bookService.getAccessibleBook(userId, bookId));
    }

    @PatchMapping("/books/{bookId}")
    public BookDtos.BookResponse updateBook(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @Valid @RequestBody BookDtos.UpdateBookRequest request
    ) {
        return bookService.updateMetadata(userId, bookId, request);
    }

    @GetMapping("/books/{bookId}/file")
    public ResponseEntity<Resource> streamBookFile(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID bookId,
            @RequestParam(value = "download", defaultValue = "false") boolean download
    ) {
        BookService.LoadedBookFile loaded = bookService.loadBookFile(userId, bookId, download);
        BookFile file = loaded.book().getFile();
        String ext = file.getFormat().toLowerCase();
        String safeName = loaded.book().getTitle().replaceAll("[^a-zA-Z0-9._ -]", "_") + "." + ext;

        ContentDisposition disposition = (download
                ? ContentDisposition.attachment()
                : ContentDisposition.inline())
                .filename(safeName, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.getMimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(loaded.resource());
    }
}
