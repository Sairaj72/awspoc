# Phase 3 — Database Implementation

## Technology
- PostgreSQL (via `psycopg[binary] 3.2.3`) for development and production.
- SQLAlchemy 2.0 ORM (`Flask-SQLAlchemy`).
- Alembic migrations (`Flask-Migrate`) stored under `backend/migrations/`.
- SQLite in-memory database used only by `TestingConfig` during unit/API tests when `TEST_DATABASE_URL` is not overridden.

## Schema & Tables
All primary keys use `VARCHAR(36)` UUID strings for cross-database compatibility and non-enumerable resource identifiers. Enums use `native_enum=False` for clean Alembic upgrades and SQLite test parity.

1. **`users`**
   - Unique indexed `email`, `password_hash` (`bcrypt`), `role` (`ADMIN | SUPPORT_AGENT | REQUESTER`), `department`, `job_title`, `is_active`, timestamps.
2. **`auth_sessions`**
   - Foreign key `user_id -> users.id (CASCADE)`, unique indexed `token_hash` (SHA-256 hex digest only), `csrf_token`, `expires_at`, `revoked_at`, composite index `(user_id, revoked_at)`.
3. **`tickets`**
   - Unique indexed `ticket_number`, `title`, `description`, `category`, `priority`, `status`, `created_by -> users.id (RESTRICT)`, `assigned_to -> users.id (SET NULL)`, `created_at`, `updated_at`, `resolved_at`.
   - Indexes on `category`, `priority`, `status`, `created_by`, `assigned_to`, `created_at`, composite `(status, priority)`, and descending `created_at DESC`.
4. **`comments`**
   - `ticket_id -> tickets.id (CASCADE)`, `user_id -> users.id (RESTRICT)`, self-referential `parent_comment_id -> comments.id (CASCADE)` for threaded replies, `content`, timestamps.
5. **`attachments`**
   - `ticket_id -> tickets.id (CASCADE)`, `uploaded_by -> users.id (RESTRICT)`, `original_filename`, unique `object_key`, `content_type`, `file_size`, `thumbnail_key`, `processing_status` (`PENDING | READY | THUMBNAIL_PENDING | FAILED`).
6. **`ticket_status_history`**
   - `ticket_id -> tickets.id (CASCADE)`, `changed_by -> users.id (RESTRICT)`, `previous_status`, `new_status`, `created_at`.

## Migrations & Seed Data
- Initial schema revision: `backend/migrations/versions/0001_initial_schema.py`.
- Production environments apply schema via `flask db upgrade` (never `db.create_all()`).
- Development seed script: `backend/seed.py` (idempotent, reads optional `SEED_*_PASSWORD` env vars, refuses to execute when `FLASK_ENV=production`).
