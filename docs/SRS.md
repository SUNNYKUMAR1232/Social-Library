# OpenShelf — Software Requirements Specification (SRS)

## 1. System Overview
OpenShelf consists of:
- **Frontend (`frontend/`):** Next.js (App Router, TypeScript, Tailwind CSS) running on port `3000`.
- **Backend (`backend/`):** Java 21 + Spring Boot 3 REST API running on port `8080`.
- **Database (`database/`):** PostgreSQL 16 running on port `5432`, managed with SQL migrations.
- **Reverse Proxy (`infrastructure/`):** Caddy or Nginx terminating HTTPS on `:443` and routing `/api/*` to Spring Boot (`:8080`) and all other traffic to Next.js (`:3000`).

## 2. Functional Specifications

### 2.1 Authentication & User Settings
- `POST /api/auth/register`: Register with `name`, `username`, `email`, `password`. Returns JWT access token + user profile.
- `POST /api/auth/login`: Authenticate with `email` (or `username`) and `password`. Returns JWT access token.
- `GET /api/users/me`: Fetch current user profile and `trashRetentionDays` preference (`7`, `30`, `60`, `90`, or `null` for manual).
- `PATCH /api/users/me/settings`: Update `trashRetentionDays` and reader defaults.

### 2.2 Books & Personal Library
- `POST /api/books/upload`: Multipart upload (`file` [PDF/EPUB], `title`, `author`, `isbn`, `description`, `visibility`, `licenseType`). Computes SHA-256 hash; reuses existing `book_files` record if hash matches, otherwise stores file and creates `book_files` + `books` + `user_libraries` entry.
- `GET /api/library`: List active books in the authenticated user's library with search (`q`), `format`, `collectionId`, and pagination.
- `GET /api/catalog`: Search shared/public catalog books and add one to personal library via `POST /api/library/{bookId}`.
- `PATCH /api/books/{bookId}`: Update book metadata (owner/admin or personal library override).
- `DELETE /api/library/{bookId}`: Soft-delete book from user's library into Trash (`deleted_at = now()`, `expires_at` computed from user's `trashRetentionDays`).
- `GET /api/library/trash`: List trashed books with remaining days before expiration.
- `POST /api/library/{bookId}/restore`: Restore trashed book back to active library.
- `DELETE /api/library/{bookId}/permanent`: Permanently remove from user's library; garbage-collects unreferenced `book_files` from disk.
- `GET /api/books/{bookId}/file`: Stream/download book file with `Range` support for PDF.js/EPUB.js and `Content-Disposition: attachment` when `?download=true` (if permitted by license/ownership).

### 2.3 Collections
- `GET /api/collections`, `POST /api/collections`, `PATCH /api/collections/{id}`, `DELETE /api/collections/{id}`
- `POST /api/collections/{id}/books/{bookId}`, `DELETE /api/collections/{id}/books/{bookId}`

### 2.4 Reader Sync, Bookmarks, Highlights & Notes (Phase 2)
- `GET /api/reader/{bookId}/state`: Returns saved reading position (`location`, `percentage`, `currentPage`, `totalPages`), bookmarks, highlights, and notes for the user+book.
- `PUT /api/reader/{bookId}/progress`: Upserts reading position and percentage.
- `POST /api/reader/{bookId}/bookmarks` / `DELETE /api/reader/{bookId}/bookmarks/{bookmarkId}`
- `POST /api/reader/{bookId}/highlights` / `PATCH /api/reader/{bookId}/highlights/{highlightId}` / `DELETE /api/reader/{bookId}/highlights/{highlightId}`
- `POST /api/reader/{bookId}/notes` / `PATCH /api/reader/{bookId}/notes/{noteId}` / `DELETE /api/reader/{bookId}/notes/{noteId}`
