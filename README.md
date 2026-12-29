# TicketDesk — Enterprise IT Support Ticket Management Platform

TicketDesk is a full-stack IT Support Ticket Management Platform featuring a React 19 / TypeScript / Tailwind CSS v4 frontend and a modular Python 3 / Flask / SQLAlchemy / Alembic / PostgreSQL backend under `backend/`.

## Frontend (Local Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Frontend Scripts
- `npm run dev` — Start the development server on port 3000
- `npm run build` — Build the production bundle into `dist/`
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)
- `npx --yes tsx --test src/utils/ticketLogic.test.ts src/router.test.ts src/api/adapters.test.ts` — Run frontend unit tests

## Backend (Flask + PostgreSQL)

See `backend/README.md` for complete setup details:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Update SECRET_KEY and DATABASE_URL in backend/.env
export FLASK_APP=wsgi.py
flask db upgrade
python3 seed.py
flask --app wsgi run --host 0.0.0.0 --port 5000 --debug
```

Run backend automated tests:

```bash
cd backend
pytest -v
```

## Demo Mode & API Integration Mode

By default, the frontend starts in **Demo Mode** using `localStorage` sample data so every workflow can be explored immediately without a database.

Navigate to **Settings → Data Source & Backend Integration** to switch to **API Integration Mode**:
- Set **API Base URL** (for example `http://localhost:5000`, or leave blank when proxying `/api/*` on the same origin) or define `VITE_API_BASE_URL` at build time.
- Test connectivity against `GET /api/v1/health`.
- API Mode uses HttpOnly cookie sessions (`credentials: 'include'`) and CSRF synchronizer tokens (`X-CSRF-Token`) held in memory — session tokens are never stored in `localStorage`.
- API failures are surfaced directly with clear messages and never silently fall back to Demo Mode.

## Demo Mode Roles
- **Admin** (`maya.rao@ticketdesk.io`) — Full access to all tickets, assignment, edits, status workflow, and deletion.
- **Support Agent** (`david.chen@ticketdesk.io`) — Access to assigned tickets, status progression, comments, and attachments.
- **Requester** (`elena.rostova@ticketdesk.io`) — Create and track own tickets, comment, reply, and view status history.

## Routes
### Public
- `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/404`, `/403`, `/500`

### Authenticated
- `/dashboard`, `/tickets`, `/tickets/create`, `/tickets/:id`, `/tickets/:id/edit`, `/my-tickets`, `/assigned-tickets`, `/profile`, `/settings`, `/notifications`

## Documentation
- Phase 2 frontend docs: `docs/phase-2/`
- Phase 3 backend & integration docs: `docs/phase-3/`
