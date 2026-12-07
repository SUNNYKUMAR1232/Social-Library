# OpenShelf — API Specification (Phase 1 & 2)

Base URL: `https://openshelf.example.com/api` (proxied to Spring Boot `:8080`)

## Authentication
All protected endpoints require `Authorization: Bearer <jwt>`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/auth/register` | Create account (`name`, `username`, `email`, `password`) |
| `POST` | `/auth/login` | Authenticate (`identifier`, `password`) -> `{ token, user }` |
| `GET` | `/users/me` | Get authenticated user profile & settings |
| `PATCH` | `/users/me/settings` | Update `trashRetentionDays` (`7, 30, 60, 90, null`) & reader prefs |

## Books & Library
| Method | Path | Description |
|---|---|---|
| `POST` | `/books/upload` | Multipart upload (`file`, `title`, `author`, `isbn`, `description`, `licenseType`, `isPublicCatalog`) |
| `GET` | `/library` | List user's active library (`?q=&format=&collectionId=&page=&size=`) |
| `POST` | `/library/{bookId}` | Add existing catalog book to personal library |
| `PATCH` | `/books/{bookId}` | Update book metadata (owner/admin) |
| `GET` | `/books/{bookId}` | Get book details & access permissions |
| `GET` | `/books/{bookId}/file` | Stream book file (supports HTTP `Range`; `?download=true` for attachment) |
| `GET` | `/catalog` | Browse/search public-domain & open catalog books (`?q=&format=`) |

## Trash Lifecycle
| Method | Path | Description |
|---|---|---|
| `DELETE` | `/library/{bookId}` | Move book to Trash (soft delete) |
| `GET` | `/library/trash` | List trashed books with `deletedAt` and `expiresAt` |
| `POST` | `/library/{bookId}/restore` | Restore book from Trash |
| `DELETE` | `/library/{bookId}/permanent` | Permanently delete from library (garbage-collects unreferenced files) |

## Collections
| Method | Path | Description |
|---|---|---|
| `GET` | `/collections` | List user collections with book counts |
| `POST` | `/collections` | Create collection (`name`, `description`) |
| `PATCH` | `/collections/{id}` | Rename/update collection |
| `DELETE` | `/collections/{id}` | Delete collection (keeps books in library) |
| `POST` | `/collections/{id}/books/{bookId}` | Add book to collection |
| `DELETE` | `/collections/{id}/books/{bookId}` | Remove book from collection |

## Reader (Phase 2)
| Method | Path | Description |
|---|---|---|
| `GET` | `/reader/{bookId}/state` | Get progress, bookmarks, highlights, notes |
| `PUT` | `/reader/{bookId}/progress` | Save reading position (`location`, `percentage`, `currentPage`, `totalPages`) |
| `POST` | `/reader/{bookId}/bookmarks` | Create bookmark (`location`, `pageNumber`, `label`) |
| `DELETE` | `/reader/{bookId}/bookmarks/{id}` | Delete bookmark |
| `POST` | `/reader/{bookId}/highlights` | Create highlight (`location`, `selectedText`, `color`, `note`) |
| `PATCH` | `/reader/{bookId}/highlights/{id}` | Update highlight color or note |
| `DELETE` | `/reader/{bookId}/highlights/{id}` | Delete highlight |
| `POST` | `/reader/{bookId}/notes` | Create standalone note (`location`, `pageNumber`, `content`) |
| `PATCH` | `/reader/{bookId}/notes/{id}` | Update note |
| `DELETE` | `/reader/{bookId}/notes/{id}` | Delete note |
