# Phase 3 — Frontend Integration

## Preserved Phase 2 Frontend
The existing React 19 + Vite 8 + TypeScript 7 + Tailwind CSS v4 frontend was preserved intact, including all 17 routes, Neobrutalist styling, responsive layout, Lucide icons, and Demo Mode.

## Key Integration Updates
1. **Contract Adapter Layer (`src/api/adapters.ts`)**:
   - Unwraps unified Flask envelopes (`{ success, message, data }`).
   - Maps `snake_case` backend fields (`full_name`, `ticket_number`, `created_by`, `assigned_to`, `original_filename`, `object_key`, `content_type`, `file_size`, `status_history`) to frontend camelCase models.
   - Round-trips category labels (`Access Management` ↔ `ACCESS_MANAGEMENT`, etc.).
   - Validates remote URLs via `sanitizeRemoteUrl()` to allow only `http:`, `https:`, or relative `/` paths (blocking `javascript:` and untrusted `data:` URIs).
2. **Hardened API Client (`src/api/client.ts`)**:
   - Uses HttpOnly cookie sessions (`credentials: 'include'`) and sends `X-CSRF-Token` on mutating requests.
   - Holds the CSRF token in memory (with cookie fallback) and no longer stores or reads any auth token in `localStorage`.
   - Extracts field-level validation messages from Flask error envelopes into `ApiError.fieldErrors`.
3. **Aligned Endpoint Services (`src/api/endpoints.ts`)**:
   - Updated Auth, Tickets, Comments, Attachments, Dashboard, Users, and Health methods to match `/api/v1/*` contracts exactly.
4. **AppContext Integration (`src/context/AppContext.tsx`)**:
   - Restores session and CSRF token on reload via `GET /api/v1/auth/me` when in API Mode.
   - Loads real agents via `GET /api/v1/users/agents` for Admin/Support Agent roles.
   - Persists profile updates through `PUT /api/v1/users/me`.
   - Adds `loadTicketDetails(id)` to hydrate comments, replies, attachments, and timeline on `/tickets/:id`.
   - Never silently falls back to Demo Mode data when API requests fail.
5. **TicketDetailsPage & ProfilePage**:
   - `TicketDetailsPage` hydrates relational data in API Mode and fetches short-lived download URLs via `GET /api/v1/attachments/<id>/download` when needed.
   - `ProfilePage` awaits `updateProfile()` and surfaces real API errors via toast notifications.
