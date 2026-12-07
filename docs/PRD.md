# OpenShelf — Product Requirements Document (PRD)

## 1. Product Vision
**OpenShelf** is a digital library and e-reader platform that enables users to store, organize, read, annotate, and download books seamlessly across devices.

- **Current Implementation Scope:** **Phase 1 (Core Library)** and **Phase 2 (Reading Experience)**
- **Target Deployment:** Single AWS EC2 instance behind a custom domain (`openshelf.example.com`) with Caddy/Nginx HTTPS reverse proxy, Next.js (`:3000`), Spring Boot (`:8080`), and PostgreSQL (`:5432`).
- **Future Scope (Phase 3+):** Social reading network (public profiles, following, shared notes, discovery feeds).

---

## 2. User Personas (Phase 1 & 2)
| Persona | Goals |
|---|---|
| **Reader** | Upload/import authorized books, organize into collections, read PDF/EPUB in-browser, bookmark, highlight, take private notes, download permitted books, and manage trash retention. |
| **Contributor / Publisher** | Upload public-domain or licensed books to the shared catalog, manage metadata and distribution permissions. |
| **Administrator** | Manage users, review content/copyright flags, and enforce storage/retention policies. |

---

## 3. Functional Requirements (In-Scope)

### Module A: Personal Library Management (Phase 1)
- **FR-01:** Users can upload PDF and EPUB books they are authorized to store.
- **FR-02:** Users can add existing catalog books to their personal library without duplicating physical file storage.
- **FR-03:** Users can edit book metadata (title, author, ISBN, description, categories/tags).
- **FR-04:** Users can organize books into personal collections/folders.
- **FR-05:** Users can soft-delete books to Trash.
- **FR-06:** Users can restore deleted books from Trash.
- **FR-07:** Users can configure automatic trash cleanup retention (`7`, `30`, `60`, `90` days, or `manual`).
- **FR-08:** Users can search and filter their library by title, author, ISBN, format, or collection.

### Module B: Reading Experience (Phase 2)
- **FR-09:** Read books in a browser-based reader.
- **FR-10:** Support **PDF** (via PDF.js) and **EPUB** (via EPUB.js) formats.
- **FR-11:** Adjust font size, font family, and line spacing (EPUB).
- **FR-12:** Support **Light**, **Dark**, and **Sepia** reader themes.
- **FR-13:** Save reading position automatically.
- **FR-14:** Add, view, and delete bookmarks.
- **FR-15:** Highlight selected text with color options.
- **FR-16:** Add private notes attached to highlights or pages/locations.
- **FR-17:** Search text within a book.
- **FR-18:** Download permitted books for offline reading.
- **FR-19:** Synchronize reading progress across devices via backend persistence.

### Module D: Trash & File Lifecycle
- Soft-deleted library entries move to Trash with `deleted_at` and computed `expires_at`.
- Removing a book from a personal library does **not** delete a shared catalog book or physical file if other users or catalog entries still reference it.
- Scheduled background job cleans expired trash entries and prunes unreferenced physical files.

---

## 4. Out of Scope (Deferred to Phase 3+)
- Public/private reader profiles, following, public note sharing, comments/reactions, and global social discovery feeds.
- Multi-region CDN, OpenSearch cluster, Redis cluster, RabbitMQ, and mobile native apps.

---

## 5. Success Metrics (MVP)
- **Library Activation:** % of registered users who upload or add their first book.
- **Reader Activation:** % of users who open and read a book in the browser reader.
- **Progress Reliability:** 0 lost acknowledged reading progress updates.
- **Trash Recovery:** Users can restore soft-deleted books within their configured retention window.
