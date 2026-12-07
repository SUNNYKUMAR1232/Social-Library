# OpenShelf — Non-Functional Requirements (NFR)

| Category | Requirement | Phase 1–2 EC2 Target | Long-Term Target |
|---|---|---|---|
| **Availability** | Platform uptime | 99.5% (single EC2 + systemd/Docker restart) | 99.95% (multi-AZ) |
| **Performance** | Standard API p95 latency | < 300 ms | < 300 ms |
| **Reader Load** | Initial book display | < 2s for typical PDF/EPUB (< 25 MB) | < 2s via CDN |
| **Durability** | Progress & annotations | Transactional PostgreSQL persistence | Multi-AZ RDS + backups |
| **Storage Efficiency** | File deduplication | SHA-256 content-addressed file storage | S3 + lifecycle tiers |
| **Security** | Transport & auth | HTTPS (TLS 1.2/1.3) via Caddy/Nginx, BCrypt + JWT | KMS + Managed IdP |
| **Accessibility** | UI compliance | Keyboard navigation, contrast-safe themes (Light/Dark/Sepia) | WCAG 2.2 AA |
| **Compatibility** | Browsers & devices | Responsive desktop, tablet, mobile web | + React Native |
| **Maintainability** | Codebase structure | Modular monolith (`auth`, `users`, `books`, `library`, `reader`, `storage`) | Independent services |
