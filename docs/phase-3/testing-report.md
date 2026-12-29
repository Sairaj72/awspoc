# Phase 3 — Testing Report

## Environment Constraints
This container sandbox includes `python3` 3.11.2 and `sqlite3` 3.40.1, but does **not** include `pip`, `pytest`, `psycopg`, `gunicorn`, or a running PostgreSQL server. Accordingly:
- **Python syntax compilation** (`py_compile`) was executed across every Python file under `backend/`.
- **Pytest suites** were written in full under `backend/tests/` for execution in a standard Python/PostgreSQL environment, and were **not** executed in this sandbox.
- **Live PostgreSQL migrations** (`flask db upgrade`) and **Gunicorn boot** were **not** executed in this sandbox.

## Test Suites Created (`backend/tests/`)
- `unit/test_permissions_and_validators.py`: Sequential status transitions, filename sanitization, password strength validation, enum normalization, attachment type/size rejection.
- `api/test_auth.py`: Register → login → me → logout lifecycle, duplicate email rejection (`409`), wrong password (`401`), inactive account (`403`), expired session (`401`), unauthenticated access (`401`).
- `api/test_tickets_and_comments.py`: Ticket CRUD, filtering, search, pagination, RBAC, IDOR denial, invalid status jumps (`409`), comments, and threaded replies.
- `api/test_dashboard_and_attachments.py`: Dashboard role scoping across endpoints, attachment presign/complete/download/validation/IDOR checks, `/health` and `/ready` probes.
- `integration/test_full_workflow.py`: End-to-end requester + agent workflow verifying status history and dashboard counts.

## How to Run Backend Tests Externally
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -v
```

To run against PostgreSQL:
```bash
TEST_DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/ticketdesk_test pytest -v
```

## Frontend Checks
Frontend unit tests (`src/utils/ticketLogic.test.ts`, `src/router.test.ts`, `src/api/adapters.test.ts`), TypeScript linting (`tsc --noEmit`), Vite production build, and live browser smoke check are executed directly in this environment.
