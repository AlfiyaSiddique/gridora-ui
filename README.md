# Gridora — warehouse floor control

Gridora is a warehouse management system for a 5×5 floor:
- **A1** is the transfer point and the other **24 locations** hold one pallet each.
- **Technicians** load and unload pallets through a shuttle.
- **Auditors** inspect occupancy and history on a read-only dashboard.
- **Admins** manage user accounts.

The floor map updates across sessions within a few seconds.

This repository is the **React + TypeScript UI** and holds the primary documentation and the Playwright end-to-end suite.

| | Link |
| --- | --- |
| UI repository (this) | https://github.com/AlfiyaSiddique/gridora-ui |
| API repository | https://github.com/AlfiyaSiddique/gridora-api — [setup README](https://github.com/AlfiyaSiddique/gridora-api#readme) |
| Hosted UI | https://gridora-ui.vercel.app |
| Browser login | https://gridora-ui.vercel.app/login |
| Hosted API (base URL) | https://gridora-api-hdj1.onrender.com — health check: https://gridora-api-hdj1.onrender.com/health/ |
| Design and decisions | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

**Demo usernames:** `demo_admin`, `demo_auditor`, `demo_technician`. Hosted passwords are submitted separately and are not stored anywhere in either repository.

## Features

- **Home page (`/`):** a public landing page with an animated live-floor preview, features, workflow and roles. It has no sign-up: accounts are created by an administrator. Signed-in visitors get an "Open floor map" shortcut.
- **Floor map (`/floor`):**
  - free locations are green and say "Free"; occupied ones are red with a box icon and the pallet number
  - A1 has amber hazard stripes and says "Transfer"
  - a legend, keyboard navigation and a details panel (a bottom sheet on phones)
- **Load:** a dialog with pallet number, barcode, product, quantity and destination. It suggests the free location nearest A1.
- **Unload:** confirmation, then the pallet returns to A1 and leaves stock.
- **Live sync:** polling every 2.5 s, plus a "Live · synced Ns ago" indicator. Conflicting actions from stale screens are rejected with a clear message.
- **Audit dashboard:**
  - occupied/free counts, utilisation, units in stock and the oldest pallet
  - a 7-day occupancy chart with its data table and definition
  - a movement ledger
  - a searchable inventory with dwell times
- **Shuttle page:** identifier, status and battery, read from the database.
- **User administration:** create auditors and technicians, change roles, reset passwords, remove or restore access. Sessions are revoked immediately.
- **Locate:** highlights pallets on the map by pallet number, barcode, product or location.

## Supported runtimes

- **Node.js 20.19+** (tested on 20.19.0; Vite 8 requires ≥ 20.19), npm 10+
- **Python 3.12** for the API (see the API README)
- Playwright **Chromium**

## Run locally

Start the API first (full details in the [API README](https://github.com/AlfiyaSiddique/gridora-api#readme)):

```bash
# in the API repository
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export EVAL_ADMIN_PASSWORD=... EVAL_AUDITOR_PASSWORD=... EVAL_TECHNICIAN_PASSWORD=...   # your own disposable values
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then start the UI:

```bash
# in this repository
npm install
npm start          # Vite dev server on $HOST:$PORT (default 127.0.0.1:5173)
```

Open http://127.0.0.1:5173 for the home page, or go straight to http://127.0.0.1:5173/login and sign in with a demo account.

### Environment variables (UI)

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST`, `PORT` | `127.0.0.1`, `5173` | Dev server address (`npm start`) |
| `VITE_API_BASE_URL` / `API_BASE_URL` / `REACT_APP_API_BASE_URL` | `http://127.0.0.1:8000` | API base URL. The first non-empty one, in that order, is compiled into the app. |
| `UI_BASE_URL` / `BASE_URL` | `http://127.0.0.1:5173` | Playwright target UI |
| `API_BASE_URL` | `http://127.0.0.1:8000` | API used by tests to arrange and verify data |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | `test-results/e2e-results.json` | Full JSON report path |
| `EVAL_{ADMIN,AUDITOR,TECHNICIAN}_{USERNAME,PASSWORD}` | usernames `demo_*` | Credentials the tests sign in with. They must match what the API was seeded with. |

See [`.env.example`](.env.example). For local test runs you can put the `EVAL_*` values in a git-ignored `.env.e2e` file; shell variables take precedence.

## Tests

### End-to-end (Playwright)

```bash
npx playwright install chromium       # once
npm test                              # = playwright test (non-interactive)
```

- The UI and API must already be running. The config deliberately has no `webServer`.
- Reporters: `list`, a **full JSON report** (`PLAYWRIGHT_JSON_OUTPUT_FILE`) and an HTML report in `playwright-report/`.
- The suite runs serially (one worker) because all tests share one real warehouse. Each test chooses free locations at runtime, uses unique pallet numbers and usernames, and unloads what it loaded, so the suite can be re-run against the same database.

| Spec | What it proves |
| --- | --- |
| `auth.setup.ts` | Each demo role can sign in through the UI. The sessions are saved for the other specs. |
| `home.spec.ts` | The public home page loads, has no sign-up link, its section links scroll, and Sign in leads to the login page (and back). Signed-in visitors get a shortcut to `/floor`. |
| `auth.spec.ts` | A wrong password is rejected; signed-out visitors are redirected; logout revokes the token on the server; each role sees exactly its navigation and actions. |
| `stock.spec.ts` | Load through the dialog (the map, details panel and server all agree, and the pallet survives a reload); unload with confirmation; client validation; a duplicate in-stock pallet number is rejected by the server and shown in the dialog. |
| `permissions.spec.ts` | The auditor floor is read-only; forbidden pages show an access message; the **API returns 403/401** for every forbidden call and nothing changes. |
| `sync-and-concurrency.spec.ts` | A load in one browser session appears in another session **within 5 s** (and an unload is reflected too). A stale unload and a lost race for a location are rejected with clear messages. |
| `dashboard.spec.ts` | Dashboard counts equal the live floor; 7 history days end with today's live value; a new load appears in today's history and the movement ledger. |
| `users.spec.ts` | An admin creates a technician who can sign in; a role change takes effect; a password reset and access removal end open sessions; admin rows are locked. |
| `shuttle.spec.ts` | Every role sees the stored identifier, status and battery. |
| `mobile.spec.ts` | On a Pixel 7 viewport, all 25 cells fit with no horizontal scroll, the burger navigation works and the details bottom sheet opens. |

#### Recorded results

The latest recorded run was on the submitted code (1 Dec 2026, IST), on Windows 11 with Node 20.19.0, Python 3.12.8 and Chromium (Playwright 1.65). It used a **fresh SQLite database** prepared with `migrate --noinput` and then `seed_demo` (run twice). The API ran with `runserver --noreload` on port 8001 and the UI with the Vite dev server that `npm start` runs, on port 5174 (`HOST`/`PORT` and `API_BASE_URL` from the environment; `--bypass-lock` was added only because a second dev server for the same project was already running on 5173):

```
UI_BASE_URL=http://127.0.0.1:5174 API_BASE_URL=http://127.0.0.1:8001 \
PLAYWRIGHT_JSON_OUTPUT_FILE=reports/e2e-results.json npm test
→ 30 passed (6.2m), exit code 0  — 0 failed, 0 skipped, 0 flaky
```

- Committed artifacts: [`reports/e2e-results.json`](reports/e2e-results.json) (full JSON report) and [`reports/e2e-run.log`](reports/e2e-run.log). The only edit made to them was replacing local absolute paths with `<repo>`.
- **Repeatability:** immediately re-running the suite against the **same** database (no reset) also gave 30 passed, exit code 0 (5.4m). See [`reports/e2e-repeat-results.json`](reports/e2e-repeat-results.json) and [`reports/e2e-repeat-run.log`](reports/e2e-repeat-run.log).
- Failures found and fixed during development are listed in [AI_USAGE.md](AI_USAGE.md).

### Static checks and API tests

```bash
npm run typecheck && npm run lint && npm run build
# in the API repository
python manage.py test        # 33 tests
```

## Project structure

```
src/
  api/         client.ts (fetch wrapper, ApiError), hooks.ts (TanStack Query), types.ts
  auth/        AuthProvider (token session), guards (route protection), roles (UI capability map)
  features/    floor/ (map, grid, dialogs), dashboard/, shuttle/, users/
  layout/      AppLayout (navigation shell), LiveIndicator
  components/  shared UI (state views, page header, logo, icon registry)
tests/e2e/     Playwright specs and support helpers
```

## Deployment

- **UI:** Vercel (static build, SPA rewrite in [`vercel.json`](vercel.json)), with `VITE_API_BASE_URL` set to the hosted API.
- **API:** Render free web service with Neon PostgreSQL. See the API README.

## Known limitations

- The hosted API is on Render's free tier. It **sleeps after about 15 minutes idle**, and the first request afterwards can take around a minute. The UI shows a loading state and offers a retry.
- Updates use polling (2.5 s), not push.
- One API token per user, so signing out ends all of that user's sessions.
- Admin accounts are managed only by the seed command, not in the app. Shuttle values are static records.
- The first page load right after `npm start` is slower while Vite compiles modules.
