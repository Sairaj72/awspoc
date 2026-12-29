# Phase 3 — Backend Implementation

## Architecture Overview
The backend lives under `backend/` as a modular Flask application using the application factory pattern (`create_app(config_name)` in `backend/app/__init__.py`) and WSGI entrypoint (`backend/wsgi.py`).

### Layer Responsibilities
- **`app/config.py`**: Environment-driven `BaseConfig`, `DevelopmentConfig`, `TestingConfig`, and `ProductionConfig`. Production startup fails fast if `SECRET_KEY` is missing.
- **`app/extensions.py`**: Shared SQLAlchemy (`db`) and Flask-Migrate (`migrate`) instances.
- **`app/models/`**: SQLAlchemy 2.0 ORM models (`User`, `AuthSession`, `Ticket`, `Comment`, `Attachment`, `TicketStatusHistory`).
- **`app/security/`**:
  - `passwords.py`: `bcrypt` password hashing (12 rounds) and verification.
  - `tokens.py`: CSPRNG opaque session tokens, SHA-256 hashing, CSRF token generation, and `hmac.compare_digest`.
  - `rate_limit.py`: Thread-safe sliding-window rate limiter protecting `/auth/login` and `/auth/register`.
- **`app/middleware/`**:
  - `request_context.py`: `X-Request-ID` propagation, baseline security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`), and structured request logging.
  - `auth.py`: Per-request session loader (`g.current_user`, `g.current_session`), `require_auth`, `require_roles`, and CSRF enforcement for mutating cookie-authenticated requests.
- **`app/schemas/validators.py`**: Pure input validation for auth, profiles, tickets, status updates, comments, attachments (type/size/filename sanitization), and query pagination/sorting.
- **`app/services/`**:
  - `permissions.py`: Role-based access rules, ownership checks, and sequential status transitions (`OPEN → IN_PROGRESS → RESOLVED → CLOSED`).
  - `auth_service.py`: Registration, authentication, session creation/revocation, profile updates.
  - `ticket_service.py`: Sequential `TKT-XXXX` generation, CRUD, search/filter/sort/pagination, status history auditing, threaded comments/replies, and attachment workflows.
  - `dashboard_service.py`: SQLAlchemy aggregation queries scoped by user role.
  - `storage_service.py`: Abstract adapter with `LocalStubStorageService` (local dev/tests) and `S3StorageService` (`boto3` short-lived presigned PUT/GET URLs and `head_object` verification).
- **`app/routes/`**: Versioned blueprints under `/api/v1` (`auth`, `tickets`, `comments`, `attachments`, `dashboard`, `users`, `health`).
- **`app/errors/`**: Domain exception classes and centralized JSON error handlers.
- **`app/utils/`**: Unified JSON response helpers (`ok`, `fail`) and secret-redacting JSON logger.
