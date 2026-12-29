# Phase 3 — API Implementation

## Response Envelope
All endpoints return a unified JSON structure:

Success:
```json
{
  "success": true,
  "message": "Tickets retrieved successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "title": ["Title must be between 5 and 140 characters."]
  }
}
```

## Endpoint Catalog

### Health
- `GET /health` and `GET /api/v1/health` — Liveness probe.
- `GET /ready` and `GET /api/v1/ready` — Readiness probe running `SELECT 1`.

### Authentication (`/api/v1/auth`)
- `POST /register` — Creates a `REQUESTER` account, opens a server-side session, sets HttpOnly session cookie + readable `csrf_token` cookie, returns `{ user, csrf_token }`.
- `POST /login` — Validates credentials and `is_active`, rotates/creates session cookie + CSRF token.
- `POST /logout` — Revokes active session in DB and clears cookies.
- `GET /me` — Returns current authenticated user profile and active CSRF token.

### Tickets (`/api/v1/tickets`)
- `POST /` — Create ticket (`OPEN` status + initial `TicketStatusHistory` record).
- `GET /` — List tickets scoped by role with `scope`, `status`, `priority`, `category`, `assigned_to`, `search`, `sort_by`, `sort_order`, `page`, `page_size`.
- `GET /<ticket_id>` — Full ticket details with nested `comments` (including `replies`), `attachments`, and `status_history`.
- `PUT /<ticket_id>` — Update ticket fields (Admins/Agents can assign; Requesters may only edit own `OPEN` tickets).
- `PATCH /<ticket_id>/status` — Sequential transition (`OPEN → IN_PROGRESS → RESOLVED → CLOSED`), restricted to Agents/Admins, logged in `ticket_status_history`.
- `DELETE /<ticket_id>` — Delete ticket (Admin only).

### Comments & Replies
- `GET /api/v1/tickets/<ticket_id>/comments`
- `POST /api/v1/tickets/<ticket_id>/comments`
- `POST /api/v1/comments/<comment_id>/replies` (single-level replies to top-level comments)

### Attachments
- `POST /api/v1/tickets/<ticket_id>/attachments/presign` — Validates type/size/filename, persists `PENDING` metadata, returns presigned upload details.
- `POST /api/v1/tickets/<ticket_id>/attachments/complete` — Verifies object presence via storage adapter and transitions status to `READY` or `THUMBNAIL_PENDING`.
- `GET /api/v1/tickets/<ticket_id>/attachments`
- `GET /api/v1/attachments/<attachment_id>/download` — Returns short-lived download URL after RBAC check.
- `DELETE /api/v1/attachments/<attachment_id>` — Removes storage object and database record after ownership/role check.

### Dashboard (`/api/v1/dashboard`)
- `GET /summary`, `GET /by-status`, `GET /by-priority`, `GET /by-category`, `GET /recent`

### Users (`/api/v1/users`)
- `GET /` — List all users (Admin only).
- `GET /agents` — List active Support Agents and Admins (Admin/Support Agent).
- `PUT /me` — Update own `full_name`, `department`, `job_title`.
