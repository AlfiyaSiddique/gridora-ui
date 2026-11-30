# AI usage

## Tools

- **Claude Code** (Anthropic; Claude Opus model) running in the VS Code extension, used as a coding agent with terminal access on my machine.
- **Copilot SDK in VS Code**, used for a documentation-only review of the assessment brief, `Design_Round.md` and this file, including the clarification below.
- Libraries are listed in `package.json` and `requirements.txt`. No templates or other applicants' work were used.

## How AI was used

| Task | What the agent did | What I did |
| --- | --- | --- |
| Requirements analysis and plan | Turned the brief into a phased plan, requirements checklist, data model and API design | Chose the hosting stack (Render + Neon + Vercel), approved the plan, set scope priorities |
| Backend | Wrote the Django/DRF models, services, permissions, seed command and 33 API tests | Reviewed the code and decisions (see below) |
| Frontend | Wrote the React/TypeScript UI with Mantine and TanStack Query | Reviewed the UI on desktop and mobile |
| Playwright suite | Designed and wrote the E2E specs and ran them against the real servers | Reviewed the scenarios and recorded results |
| Documentation | Drafted README, DESIGN, AI_USAGE and the API README | Edited for accuracy |

## How outputs were checked

Nothing was accepted on the basis that it "looked right". Every claim in the docs is backed by a command that was actually run:

- **API:** `python manage.py test`: 33 tests passing (business rules, DB constraints, the permission matrix, user administration, history, seed idempotency).
- **Fresh-database rehearsal of the evaluator flow:** new `SQLITE_PATH`, `migrate --noinput`, `seed_demo` run **twice** (to check idempotency), `runserver --noreload` on a non-default port, the UI on non-default `HOST`/`PORT` with `API_BASE_URL`, then `npm test` with `PLAYWRIGHT_JSON_OUTPUT_FILE`. Final result on the submitted code: 30/30 passed, exit code 0, and again 30/30 when repeated on the same database without a reset; the JSON stats were checked (`expected: 30, unexpected: 0, skipped: 0, flaky: 0`). An earlier repeat run had one timing failure: a new user's first sign-in in a fresh browser context took just over the 10 s assertion timeout on a heavily loaded machine. The default assertion timeout was raised to 15 s (the 5-second sync check keeps its own strict timeout), and that test is marked slow.
- **Report hygiene:** the committed report and log were scanned to confirm no passwords appear in them.
- **Static checks:** `tsc -b` and ESLint are clean.
- **Visual review:** screenshots of every page at 1440 px and on a Pixel 7 viewport, inspected for layout and state problems.

## Concrete problems found and corrected

These were caught by tests, type checks, measurements or screenshot review, not by trusting generated code:

1. **SQL error in the movement ledger.** The `UNION` of loads and unloads failed on SQLite ("ORDER BY not allowed in subqueries of compound statements") because the model's default ordering leaked into each half. Caught by the API tests; fixed by clearing the ordering on each half (`warehouse/views.py`).
2. **Login blocked by a stale token.** A client still sending an expired `Authorization` header got a 401 from the *login* endpoint itself. Caught by a test; fixed by disabling authentication on the login view.
3. **Password hashing made login take ~4.6 s.** Django's default PBKDF2 (1,000,000 iterations) was measured at 4.6 s per hash on this laptop, and the free hosting tier has even less CPU. It caused E2E timeouts. Switched to Argon2id with OWASP baseline parameters (~0.15 s measured) and added a test that pins the parameters (`accounts/hashers.py`).
4. **16 MB icon bundle in dev mode.** Request profiling showed Vite pre-bundling the entire Tabler icon set on every cold page load. Replaced it with per-icon imports through `src/components/icons.ts`, and lazy-loaded the chart library for the dashboard only (cold load went from 4.3 s to 2.9 s).
5. **Mobile details sheet covered the whole screen.** Seen in a screenshot; the Drawer now sizes to its content.
6. **Destination accidentally cleared in the Load dialog.** A recorded E2E run failed once: the dialog had pre-selected the nearest free location, and re-picking that same option *deselected* it (Mantine `Select`'s default), so submit said "Choose a destination". It only showed up when the live map had already refreshed before the dialog opened. Fixed with `allowDeselect={false}`, which is a real UX bug fix, not a test change.
7. **Mantine 9 API differences** (e.g. `Grid gutter` → `gap`) were caught by the TypeScript compiler.
8. **Test-suite bugs, fixed rather than skipped:**
   - label selectors that didn't account for the required-field asterisk
   - a generated test password that Django's similarity validator rightly rejected because it resembled the generated username
   - one long user-lifecycle test that needed `test.slow()`

## Remaining uncertainty

- The hosted deployment is verified only after it is deployed. Its status and URLs are recorded in the README.
- Concurrency safety is proven at the database-constraint level (unit test) and through UI-level conflict scenarios (E2E). It was not load-tested with many truly simultaneous clients.
- E2E timings were measured on a single Windows laptop with the project in a OneDrive folder. A slower evaluation machine would run the suite more slowly, but per-test timeouts leave generous headroom.

## My own review

- **Data-model and API decisions:** The agent proposed the schema and endpoint design; I reviewed them against the brief and the required workflows. One consequential choice is to keep each pallet row as one stay in stock and close it on unload, rather than maintain a separate current-stock table and movement ledger. That lets the live stock and historical occupancy come from the same records; the trade-off is that pallet relocation would need additional modeling. I also reviewed the use of database constraints for concurrent loads and a pallet-ID-based conditional unload, so a stale screen cannot unload a different pallet that later occupies the same location. These are the design points I considered worth explaining; listing ordinary routes by itself would not demonstrate additional ownership.
- **Scope decisions:**
  - I chose the hosting stack: Render for the API, Neon PostgreSQL for the database, Vercel for the UI.
  - I questioned whether a sign-up page was needed and checked the brief: accounts are admin-created, so there is no self sign-up.
  - I considered organisation sign-up with configurable warehouses, and decided against it as outside the brief and too risky this late. It is recorded as future work in DESIGN.md §9.
- **Changes I asked for:** a public home page in the same visual style, and clear "no public sign-up" messaging on it and on the login page.
- **Running and deploying it myself:** I ran the API and UI locally, created both GitHub repositories, committed and pushed the code, and set up the Neon database, the Render service (including the hosted secrets) and the Vercel project.
- **Understanding:** I asked for explanations of the parts I'll need to defend, such as the nearest-free-location suggestion (Manhattan distance from A1), and I use the private notes to trace each workflow through the code.
