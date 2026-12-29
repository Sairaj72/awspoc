# TicketDesk Phase 3 — Repository Assessment

## 1. Existing Frontend Structure (Phase 2 — Preserved)
- **Framework**: React 19 + Vite 8 + TypeScript 7 + Tailwind CSS v4 + Lucide Icons (`lucide-react`).
- **Entry Points**: `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`.
- **Pages (17 routes)**: All public (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/404`, `/403`, `/500`) and authenticated (`/dashboard`, `/tickets`, `/tickets/create`, `/tickets/:id`, `/tickets/:id/edit`, `/my-tickets`, `/assigned-tickets`, `/profile`, `/settings`, `/notifications`) views are complete and styled with the Neobrutalist design system.
- **State & API Client**: `src/context/AppContext.tsx`, `src/api/client.ts`, `src/api/endpoints.ts`.
- **Demo Mode**: Fully functional `localStorage`-backed demo mode (`src/data/seed.ts`) with no plaintext passwords stored.

## 2. Existing Backend & Database Structure
- **Prior state**: None. No Python files, no `backend/` directory, no SQLAlchemy models, no Alembic migrations, and no Pytest suite existed.
- **Runtime environment inspection**:
  - `python3` **3.11.2** is available (used to verify syntax compilation via `python3 -m py_compile`).
  - `pip`, `pytest`, `gunicorn`, and `psql`/`postgres` are **not** pre-installed in this container sandbox. Running live PostgreSQL migrations and `pytest` requires a local Python virtual environment connected to a PostgreSQL server.

## 3. Existing Frontend Features Using Demo Data
- Authentication (`login`, `register`, `logout`, session restore)
- Ticket CRUD, assignment, status transitions, and activity timeline
- Comments and threaded replies
- Attachment metadata upload/download/removal (preview data URLs in demo mode)
- Dashboard KPIs and distribution charts
- Profile updates and notification inbox

## 4. Compatibility Issues Identified
1. **Response Envelope**: Flask Phase 3 APIs wrap payloads in `{ success, message, data }` (and `{ success: false, message, errors }` on failure), while the Phase 2 API client expected unwrapped JSON.
2. **Field Naming & Enums**: Phase 3 PostgreSQL/Flask models use `snake_case` fields and `UPPER_SNAKE` category enums (`ACCESS_MANAGEMENT`), whereas the Phase 2 TypeScript UI uses `camelCase` and display categories (`Access Management`).
3. **Browser Auth Token Handling**: Phase 2 stored an optional bearer token key in `localStorage` for API mode; Phase 3 uses `HttpOnly` server-side session cookies + `csrf_token` header verification with zero tokens stored in `localStorage`.

## 5. Plan: Files to Preserve, Modify, and Create
- **Preserve**: All existing pages (`src/pages/*` except targeted `TicketDetailsPage`/error tweaks if needed), components (`src/components/*`), design system (`src/index.css`), assets (`src/assets/*`), and Phase 2 docs.
- **Modify**: `src/api/client.ts`, `src/api/endpoints.ts`, `src/context/AppContext.tsx`, `.gitignore`, `.env.example`, `README.md`.
- **Create**:
  - `src/api/adapters.ts` + `src/api/adapters.test.ts`
  - Complete modular `backend/` Flask application (`app/`, `migrations/`, `tests/`, `requirements.txt`, `.env.example`, `wsgi.py`, `seed.py`, `README.md`)
  - All 8 `docs/phase-3/*.md` documents.
