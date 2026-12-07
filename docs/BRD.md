# OpenShelf — Business Requirements Document (BRD)

## 1. Executive Summary
OpenShelf combines a personal digital library with an integrated browser e-reader. Phase 1 and Phase 2 validate the core value proposition: **can users effortlessly organize their books, read PDFs/EPUBs comfortably in the browser, and retain their reading progress and private annotations across devices?**

## 2. Business Objectives
1. **Validate Core Utility:** Deliver a fast, reliable personal library + e-reader MVP on lean single-EC2 infrastructure.
2. **Minimize Storage Costs:** Deduplicate uploaded book files using SHA-256 content hashing and separate the global book catalog from user library references.
3. **Respect Copyright & Licensing:** Distinguish between `USER_PRIVATE`, `PUBLIC_DOMAIN`, `OPEN_LICENSE`, and `PUBLISHER_LICENSED` content-access models before enabling downloads or shared catalog visibility.
4. **Low Operational Overhead:** Run the entire Phase 1–2 stack on a single EC2 instance with automated HTTPS (Caddy/Nginx) and PostgreSQL.

## 3. Stakeholders
- **End Users (Readers):** Need an uncluttered library, reliable reader, and safe trash recovery.
- **Contributors / Publishers:** Need clear attribution and permission controls on uploaded works.
- **Platform Operators:** Need predictable EC2 resource usage, automated backups, and clean separation of concerns for future Phase 3 scaling.

## 4. Constraints & Assumptions
- **Deployment Target:** Single EC2 instance (e.g., `t3.medium` or `t3.large`) with attached EBS volume for PostgreSQL data and book file storage.
- **Domain & TLS:** Custom domain (`openshelf.example.com`) pointing to the EC2 Public IP; TLS terminated at Caddy (automatic Let's Encrypt) or Nginx (Certbot).
- **Initial Formats:** PDF and EPUB only.
