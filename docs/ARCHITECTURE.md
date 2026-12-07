# OpenShelf — System Architecture (Phase 1 & 2 EC2 Deployment)

## 1. Deployment Topology
```text
Browser (Web / Tablet / Mobile)
        │
        │ HTTPS (:443) — openshelf.example.com
        ▼
┌───────────────────────────────┐
│   AWS EC2 Instance            │
│                               │
│  ┌─────────────────────────┐  │
│  │ Caddy / Nginx           │  │
│  │ Reverse Proxy & TLS     │  │
│  └──────┬───────────┬──────┘  │
│         │ /         │ /api/*  │
│         ▼           ▼         │
│  ┌────────────┐ ┌──────────┐  │
│  │ Next.js    │ │ Spring   │  │
│  │ Frontend   │ │ Boot API │  │
│  │ :3000      │ │ :8080    │  │
│  └────────────┘ └────┬─────┘  │
│                      │        │
│         ┌────────────┴─────┐  │
│         ▼                  ▼  │
│  ┌─────────────┐  ┌─────────┐ │
│  │ PostgreSQL  │  │ EBS Vol │ │
│  │ :5432       │  │ /books  │ │
│  └─────────────┘  └─────────┘ │
└───────────────────────────────┘
```

## 2. Backend Modular Monolith Structure
- `auth`: Registration, login, JWT issuance & filter, Spring Security configuration.
- `users`: User profile, reader preferences, configurable trash retention (`7/30/60/90/manual`).
- `books`: Global catalog, metadata editing, SHA-256 deduplication, license/ownership checks, file streaming with HTTP `Range`.
- `library`: Personal library entries, collections/folders, soft-delete trash, restore, permanent delete, and scheduled trash cleanup job.
- `reader`: Reading progress sync, bookmarks, highlights, and private notes.
- `storage`: `StorageService` interface with local EBS disk implementation (`LocalFileStorageService`) ready for future S3 swap.

## 3. Data Separation (Catalog vs. User Library)
A physical file in `book_files` (keyed by SHA-256) and metadata in `books` are decoupled from `user_libraries`. Multiple users can reference the same public-domain/open catalog book without duplicating disk storage. Deleting a book from a user's library only soft-deletes their `user_libraries` row; physical files are only removed when zero `books` / `user_libraries` references remain.
