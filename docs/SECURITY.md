# OpenShelf — Security & Privacy Specification

## 1. Transport & Edge Security
- **HTTPS Enforced:** Caddy automatically provisions and renews Let's Encrypt TLS certificates for `openshelf.example.com` and redirects HTTP `:80` to HTTPS `:443`.
- **Nginx Alternative:** Provided in `infrastructure/nginx/openshelf.conf` with TLS 1.2/1.3, HSTS, and `client_max_body_size 100M` for book uploads.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`.

## 2. Authentication & Authorization
- **Password Hashing:** BCrypt (`BCryptPasswordEncoder`).
- **Stateless JWT:** Signed with HMAC-SHA256 using `APP_JWT_SECRET` (minimum 256-bit key in production).
- **Ownership Checks:** Every library, collection, trash, bookmark, highlight, note, and private book file endpoint verifies that `authenticatedUserId` owns the resource.

## 3. Upload & File Security
- **Format Allowlist:** Only `.pdf` (`application/pdf`) and `.epub` (`application/epub+zip`) are accepted, validated by both extension and magic bytes (`%PDF-` for PDF, `PK\x03\x04` ZIP header for EPUB).
- **Path Traversal Prevention:** Files are stored under content-addressed SHA-256 keys, never using user-supplied filenames on disk.
- **Copyright & Access Control:** Private uploads (`USER_PRIVATE`) are accessible only to their uploader. Downloads respect `allowDownload` / license flags.
