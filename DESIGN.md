# Gridora — Design

This document explains how I interpreted the brief, how the system is built, and the decisions, trade-offs and limitations behind it. Setup instructions are in [README.md](README.md) and the [API README](https://github.com/AlfiyaSiddique/gridora-api#readme).

## 1. Interpretation of the brief

| Brief | Interpretation in Gridora |
| --- | --- |
| 5×5 floor, A1 transfer point, 24 storage locations of one pallet each | `Location` rows A1–E5 created by a data migration. A1 has kind `TRANSFER` and can never hold stock. |
| Load = palletise at A1, then shuttle to the destination | One atomic API call creates an in-stock `Pallet` at the chosen **free storage** location. A1 is transient, so nothing is ever stored there. |
| Unload = return to A1 and leave stock | Stamps `unloaded_at` / `unloaded_by` on the pallet. The location becomes free immediately, with no separate "clear A1" step. |
| Pallet number, barcode, product, quantity | **Pallet number** and **barcode** identify the physical pallet: each must be unique *among pallets in stock* (the barcode is treated as the pallet label, SSCC-style). The same pallet can be loaded again after it leaves. |
| No self sign-up | The brief makes account creation an admin responsibility and only says users "log in". A public sign-up would bypass admin-controlled role assignment, so there is none. The public home page and login screen both say accounts come from an administrator. |
| Roles | Admin = everything; Technician = stock operations; Auditor = read-only plus dashboard. Everyone can see the map, pallet details and the shuttle. |
| Admin user management: create users, set/reset passwords, assign auditor/technician roles, remove access | Admins create **auditors and technicians** only. Admin accounts come from the seed (no in-app privilege escalation, and an admin can never lock out the last admin). "Remove access" **deactivates** the account rather than deleting it, so history keeps its author. |
| Changes from other sessions within 5 s | Every client polls one warehouse snapshot endpoint every 2.5 s (paused in hidden tabs, refreshed on focus). |
| Dashboard: current counts + 7-day occupied/free chart + "useful information" | Stat cards, a stacked bar chart with an accessible data table, a movement ledger and a searchable inventory table with dwell times. |

## 2. Architecture

```
React SPA (Vite, TS, Mantine, TanStack Query)
   │  HTTPS + JSON, Authorization: Token …   (polling every 2.5 s)
   ▼
Django REST Framework API
   views (thin) → serializers (input format) → services (state rules, transactions)
   │
   ▼
SQLite (local/evaluation)  |  PostgreSQL on Neon (hosted)
```

- **Backend apps:** `accounts` (custom `User` with a `role` field, token auth with expiry, role permissions, user admin) and `warehouse` (models, stock services, history derivation, seeding, read endpoints).
- **Frontend:** feature folders (`floor`, `dashboard`, `shuttle`, `users`). Server state lives only in TanStack Query (`src/api/hooks.ts`), and a small fetch wrapper (`src/api/client.ts`) turns every error into a typed `ApiError`.
- **Why token auth instead of session cookies:** the UI and API are on different origins in hosting. Cross-site cookies need `SameSite=None` and are increasingly blocked by browsers. A bearer token avoids that and needs no CSRF handling. The token is in `localStorage`; the XSS exposure is accepted here, mitigated by React's escaping, no third-party scripts, a 12-hour expiry and server-side revocation.

### Data model

```
User(id, username, role ∈ {ADMIN, AUDITOR, TECHNICIAN}, is_active, …)
Location(id, code "A1".."E5", column, row, kind ∈ {TRANSFER, STORAGE})
Pallet(id, pallet_number, barcode, product_name, quantity,
       location → Location, loaded_at, loaded_by → User,
       unloaded_at?, unloaded_by? → User)          -- one row per stay in stock
Shuttle(id, identifier, status, battery_percent, updated_at)
```

A pallet is **in stock** while `unloaded_at IS NULL`. Rows are never deleted, so the `Pallet` table is also the movement ledger. Integrity is enforced by the database, not just the code:

- Partial unique indexes on `location`, `pallet_number` and `barcode` **where `unloaded_at IS NULL`**: at most one pallet per location, and no duplicate IDs in stock (SQLite and PostgreSQL both support these).
- Check constraints: `quantity ≥ 1`, `unloaded_at ≥ loaded_at`, and `unloaded_at` / `unloaded_by` set together.
- `PROTECT` foreign keys: users and locations referenced by history cannot be deleted.

## 3. Workflows and permissions

Permissions are enforced on the backend by `accounts/permissions.py` (`IsAdmin`, `CanOperateStock`, `CanAudit`, each a list of allowed roles). The UI mirrors them in `src/auth/roles.ts` only to hide actions.

| Workflow | Endpoint(s) | Safeguards |
| --- | --- | --- |
| Sign in / out | `POST auth/login`, `auth/logout` | Generic "invalid username or password" (no user enumeration; inactive accounts are treated the same). Login is throttled per IP. Tokens expire after 12 h. Logout deletes the token. |
| View map | `GET warehouse/` | One query for locations and one for in-stock pallets. Polled. |
| Load | `POST pallets/` | Format validation (serializer), then state rules (service) inside a transaction. The partial unique index is the final arbiter under concurrency. |
| Unload | `POST pallets/{id}/unload/` | Confirmation dialog. Atomic compare-and-set update. Targets the pallet **id**, so a stale screen cannot unload a different pallet that took the same slot. |
| Dashboard | `GET dashboard/`, `GET movements/` | Auditor or admin only. |
| Shuttle | `GET shuttle/` | Read-only, all roles. |
| User admin | `users/…` | Admin only. Admin rows are immutable in-app. There is no DELETE. Deactivation and password reset revoke the user's tokens immediately. Role changes apply on the user's next request, because permissions read the role from the DB every time. |

## 4. Validation and failure handling

- **Load input:** values are trimmed and upper-cased. Pallet number `^[A-Z0-9][A-Z0-9-]{2,19}$`; barcode 6–32 letters or digits; product name 2–120 characters (inner whitespace collapsed); quantity is an integer from 1 to 100,000 (`1.5`, `0` and negatives are rejected); destination must be an existing **storage** location (A1 → 400). The client mirrors these rules for instant feedback, and the server is authoritative.
- **State conflicts → HTTP 409** with a precise message that the UI shows in place: "B2 is already occupied by pallet PLT-1003", "Pallet PLT-1003 is already in stock at C4", "…was already unloaded from B2 by demo_admin (30 Nov 14:02)".
- **Race conditions:** if two loads target the same slot at the same moment, both pass the friendly pre-check, but the second INSERT violates the partial unique index (`IntegrityError`). The service converts that into a 409 after re-checking what was taken. Concurrent unloads of the same pallet are resolved by the conditional `UPDATE … WHERE unloaded_at IS NULL`: exactly one request updates a row. No locks are needed, and the behaviour is the same on SQLite and PostgreSQL.
- **Stale UI:** the Load dialog removes slots that are taken while it is open and warns if the selected one disappears. A 409 always refreshes every stock view.
- **Errors everywhere share one envelope**, `{detail, code, errors?}`, so field errors land on the right form fields.
- **Session problems:** a 401 on any request clears the token and returns to the login page with "Your session has ended". A 403 re-reads the profile, so navigation updates after a role change. Signing out in one tab signs out all tabs (`storage` event).
- **Network/server failures:** queries retry twice (never for 4xx), error states have a retry button, the header indicator turns amber ("Offline · retrying"), and profile loading explains that the free-tier API may be waking up.

## 5. The history chart: what a daily value means

- **Occupied on day D** = number of pallets that were in stock at the **end of D** (midnight in `WAREHOUSE_TIME_ZONE`, default Asia/Kolkata): `loaded_at < end(D)` and (`unloaded_at` is null or `≥ end(D)`).
- **Today** shows the live value, which is exactly the count on the floor map.
- **Free** = 24 − occupied. Loads and unloads per day are shown in the table under the chart.
- The values are **derived from the same `Pallet` rows** the map uses (`warehouse/history.py`, one conditional-aggregate query for all 7 days). The chart therefore cannot disagree with the current state, and every operation performed in the app immediately becomes part of the history.
- **Sample history:** on an empty database, `seed_demo` replays a deterministic 8-day sequence of loads and unloads (fixed random seed) through the real service functions, with timestamps relative to the seed time and never in the future. The current stock after seeding *is* the end state of that history. Seeding is reproducible: the same seed produces the same sequence. Dates shift with the day you seed, and days after seeding show a flat line until real operations happen.

## 6. USP features

1. **Traceable movement ledger.** Every load and unload records who and when. The dashboard shows a live activity feed, pallet details show who loaded the pallet and how long it has been in stock, and the inventory table shows dwell time. History is the ledger itself, so there is no separate snapshot table that could drift.
2. **Find & place assist.** "Locate" highlights cells matching a pallet number, barcode, product or location code (Enter selects the first match), and the Load dialog pre-selects the **free slot nearest A1** by shuttle travel distance (Manhattan distance), with the list sorted by distance.

Smaller touches: a public home page (`/`) with an animated, decorative floor preview (no API data; disabled for reduced motion); grid keyboard navigation (arrow keys), a live-sync indicator, a bottom-sheet details panel on mobile, and reduced-motion support.

## 7. UI decisions

- **Colours carry meaning only on the floor.** Green means free, red means occupied, and amber hazard stripes mark A1. The brand colour is indigo so it is never confused with a stock state. Colour is never the only signal: free cells say "Free" (with a dashed outline), occupied cells show a box icon and the pallet number, A1 says "Transfer", and every cell has a descriptive `aria-label`.
- **Typography:** IBM Plex Sans and Plex Mono (self-hosted). The monospace face is used for codes such as `B2`, `PLT-1042` and barcodes.
- **Component library:** Mantine, for accessible dialogs, forms, notifications and charts with little custom code. Icons come from Tabler and are imported per icon (`src/components/icons.ts`), because the barrel import made dev-server page loads about 1.5 s slower.

## 8. Testing strategy

- **Backend unit/integration (33 tests, `python manage.py test`):**
  - business rules
  - DB constraints
  - the complete role × endpoint matrix, including anonymous access
  - user administration
  - history derivation
  - seed idempotency
- **End-to-end (Playwright, 30 tests, Chromium):** runs against the real UI and API, with no mocks. It covers:
  - login failure, redirects and logout revocation
  - role navigation
  - load (with persistence across reload), unload, and client and server validation
  - UI and API permission enforcement
  - **cross-session sync within 5 s**
  - **stale-unload and lost-race load conflicts**
  - dashboard numbers against the API and the history definition
  - the full user lifecycle (create, sign in, role change, password reset and deactivation revoking open sessions)
  - shuttle values for every role
  - a phone viewport
  - the public home page (no sign-up link, sign-in round trip, signed-in shortcut)

  Tests create their own uniquely named data, pick free locations at runtime and clean up after themselves, so they can be re-run against the same database. Results are in the README.

## 9. Trade-offs and deferred work

- **Polling instead of WebSockets/SSE:** simpler, works on free hosting without sticky connections, and meets the 5 s target. Each client costs one small request every 2.5 s, which is fine at this scale; push updates would be the next step for many concurrent users.
- **One token per user:** signing out (or a password reset) ends all of that user's sessions. A per-device token table would allow selective logout.
- **No pallet editing or relocation** (move between slots), because the brief doesn't ask for it. The ledger design supports adding a `RELOCATE` movement later.
- **Shuttle values are static** database values, as the brief allows: no status editing, battery simulation or telemetry.
- **History before the seed** does not exist, so the chart starts from the seeded week.
- **Dev server in evaluation:** `npm start` runs Vite's dev server as requested. The first page load after start is slower while Vite compiles.
- **Not done:** pagination of the users list (small scale), audit export (CSV), dark mode.

### Future direction: multiple organisations (deliberately not built)

The brief describes one warehouse with a fixed 5×5 floor, three seeded demo accounts and admin-created users, so Gridora is single-tenant on purpose. Self-service organisation sign-up was considered and deferred: it would change the product the brief specifies, and it would touch every query and test. If it were needed, the plan would be:

- **Data model:** an `Organization` table (name, `columns`, `rows`, transfer-point code). `User`, `Location`, `Pallet` and `Shuttle` get a non-null `organization` foreign key. Unique constraints become per-organisation, e.g. `(organization, code)` for locations and `(organization, location) WHERE unloaded_at IS NULL` for stock.
- **Sign-up:** one atomic endpoint creates the organisation, generates its grid, and creates its first admin with a validated password, protected by throttling and email verification. Existing user administration is unchanged, scoped to the admin's organisation.
- **Tenant isolation (the main risk):**
  - an organisation-scoped manager and a request-level helper, so every query filters by `request.user.organization`
  - object lookups that return 404 rather than 403 across organisations
  - a test matrix proving that one organisation can never read or change another's data
- **Configurable floor:** capacity, the history "free" value, nearest-to-transfer distance and the grid layout are computed from the organisation's dimensions instead of the current constants (`STORAGE_CAPACITY = 24`, `COLUMNS`, `ROWS`).

