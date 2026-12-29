# TicketDesk Backend (Flask + PostgreSQL)

Modular Python 3 / Flask REST API implementing authentication, role-based access control, ticket lifecycle management, threaded comments, presigned attachment workflows, dashboard aggregations, and health checks.

## Prerequisites
- Python 3.11+
- PostgreSQL 15+ (for local/production runtime; Pytest uses SQLite in-memory by default unless `TEST_DATABASE_URL` is set)

## Local Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` with a strong `SECRET_KEY` and your PostgreSQL `DATABASE_URL`:

```env
FLASK_ENV=development
SECRET_KEY=<generate-with-python-secrets>
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/ticketdesk
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
SESSION_COOKIE_SECURE=false
```

## Database Migrations

```bash
export FLASK_APP=wsgi.py
flask db upgrade
```

## Seed Development Data (Optional, Dev Only)

```bash
SEED_ADMIN_PASSWORD='ChangeMe123!' \
SEED_AGENT_PASSWORD='ChangeMe123!' \
SEED_REQUESTER_PASSWORD='ChangeMe123!' \
python3 seed.py
```

`seed.py` refuses to run when `FLASK_ENV=production`.

## Run the Server

Development:

```bash
flask --app wsgi run --host 0.0.0.0 --port 5000 --debug
```

Production-style WSGI (Gunicorn):

```bash
gunicorn -w 2 -b 0.0.0.0:5000 wsgi:app
```

## Run Tests

```bash
pytest -v
```

To run against PostgreSQL instead of SQLite in-memory:

```bash
TEST_DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/ticketdesk_test pytest -v
```
