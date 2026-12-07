# OpenShelf — Social Digital Library (Phase 1 & 2 MVP)

**Your books, your reading history, your notes.**  
OpenShelf is a digital library and browser e-reader built with **Next.js (TypeScript + Tailwind CSS)**, **Java 21 + Spring Boot**, and **PostgreSQL**, packaged for single-EC2 deployment behind **Caddy** or **Nginx** with automatic HTTPS.

> **Current Scope:** Phase 1 (Core Library & Trash Lifecycle) and Phase 2 (Browser PDF/EPUB Reader, Progress Sync, Bookmarks, Highlights & Private Notes). Phase 3 (Social Reading) is planned for future release.

---

## Project Structure

```text
openshelf/
├── frontend/               # Next.js 15 + TypeScript + Tailwind CSS (:3000)
├── backend/                # Java 21 + Spring Boot 3 REST API (:8080)
├── infrastructure/
│   ├── caddy/              # Caddyfile (auto-HTTPS reverse proxy)
│   ├── nginx/              # Nginx reverse proxy config
│   ├── docker/             # Dockerfiles & EC2 compose stack
│   └── ec2/                # EC2 setup & deployment guide
├── database/
│   ├── migrations/         # PostgreSQL schema migrations (Flyway-compatible)
│   └── seeds/              # Sample catalog seed data
├── docs/                   # PRD, BRD, SRS, NFR, API-SPEC, ARCHITECTURE, SECURITY
└── README.md
```

---

## Quick Start (EC2 + Domain with Docker & Caddy)

1. Point your domain DNS `A` record (`openshelf.example.com`) to your EC2 Public IP.
2. Copy `.env.example` to `.env` and set `DOMAIN`, `POSTGRES_PASSWORD`, and `APP_JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Launch the stack from `infrastructure/docker/`:
   ```bash
   docker compose --env-file ../../.env up -d --build
   ```
4. Caddy automatically provisions HTTPS for `https://<DOMAIN>` and routes:
   - `/` → Next.js Frontend (`:3000`)
   - `/api/*` → Spring Boot Backend (`:8080`)

See [infrastructure/ec2/DEPLOY.md](infrastructure/ec2/DEPLOY.md) for full EC2 setup instructions (firewall ports 80/443, EBS storage, backups, and Nginx alternative).

---

## Local Development

- **Database:** Start PostgreSQL 16 and apply `database/migrations/V1__init_openshelf.sql`.
- **Backend:** `cd backend && mvn spring-boot:run` (requires Java 21 & Maven 3.9+).
- **Frontend:** `cd frontend && npm install && npm run dev` (requires Node.js 20+).
