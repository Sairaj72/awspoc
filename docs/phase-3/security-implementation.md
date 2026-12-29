# Phase 3 — Security Implementation

## Implemented Safeguards
- **Password Security**: `bcrypt` hashing (cost factor 12) with per-password random salts; password hashes are never returned in API responses or logs.
- **Session Storage & Cookies**: Opaque CSPRNG tokens (`secrets.token_urlsafe(32)`) are stored server-side solely as SHA-256 digests (`auth_sessions.token_hash`). Browser cookies use `HttpOnly`, `SameSite=Lax`, and `Secure=True` outside development/testing. API Mode never writes auth tokens to `localStorage`.
- **CSRF Protection**: Every session stores a CSPRNG `csrf_token`. Mutating cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify `X-CSRF-Token` with `hmac.compare_digest`.
- **Authentication Rate Limiting**: Thread-safe sliding-window rate limiter guards `/api/v1/auth/login` and `/api/v1/auth/register`.
- **Least-Privilege Self-Registration**: `POST /api/v1/auth/register` always assigns `REQUESTER` regardless of request payload.
- **RBAC & IDOR Protection**: Every ticket, comment, reply, attachment, and dashboard query enforces server-side role and ownership checks.
- **Input Validation & Parameterized Queries**: All database queries use SQLAlchemy ORM parameterized bindings; `LIKE` search inputs escape wildcard characters; strict validators enforce length, enum, and format constraints.
- **Attachment Safety**: Original filenames are sanitized against path traversal (`../`) and unsafe characters; object keys use random UUID prefixes; content types and byte limits are allowlisted; remote URLs in the frontend are scheme-checked against `javascript:`/`data:` injection.
- **CORS & Security Headers**: `CORS_ALLOWED_ORIGINS` rejects wildcard `*` with credentials. API responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store`.
- **Secret Hygiene & Logging**: No hardcoded secrets; `ProductionConfig` requires `SECRET_KEY` from the environment; structured JSON logging redacts sensitive keys (`password`, `token`, `authorization`, `cookie`, `secret`).
- **Safe Dev Seed**: `backend/seed.py` reads optional passwords from environment variables and refuses to run in production.

## Operational Note
- The in-memory sliding-window rate limiter is suitable for single-process dev/small deployments; multi-worker production deployments should back rate limiting with Redis or an upstream WAF/API gateway.
