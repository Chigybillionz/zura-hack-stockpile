# Cleanup report

Branch: `cleanup/production-readiness`

## Changed

- Centralized frontend API URL selection and `/api` normalization in `frontend/src/config.js`; the frontend now reads only `VITE_API_URL`. Email and portability requests use the shared authenticated API client, including blob downloads.
- Replaced frontend environment examples with the single API URL setting and documented backend variables as required or optional. Renamed the example email sender to Stockpile and the local MongoDB database to `stockpile_dev`.
- Backend startup now checks `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY` together and reports missing variable names without values. Gemini routes load after startup validation.
- Removed email-only API authentication. Account and data endpoints now require JWT access tokens, and PIN/password recovery uses five-minute, purpose-bound tokens issued only after OTP verification.
- Protected every debtor route and scoped debtor reads, updates, and linked transaction cleanup to the authenticated trader's account. Existing debtor email ownership is migrated when an account email changes.
- Required `JWT_SECRET` at startup and `MONGO_URI` plus `CORS_ORIGINS` in production, and delayed HTTP listening until MongoDB connects. Added SIGTERM/SIGINT shutdown handling.
- Restricted browser origins through `CORS_ORIGINS`, added Helmet, general and sensitive-route rate limits, bounded request bodies, centralized 404/error handling, and development-only method/path/status logging.
- Added Zod body validation for account recovery, login/signup, PIN, transaction, transfer, debtor amount/phone, and email-update writes.
- Updated Render to use `npm ci`, Node 20.19.5, and explicit MongoDB/CORS environment configuration; moved backend `nodemon` to devDependencies.
- Added production dependency audit fixes and verified the final backend and frontend production dependency audits report zero vulnerabilities.
- Replaced the backend's placeholder `npm test` command with the existing database-free unit tests.
- Changed request logging to record method, response status, and duration without URLs or query data.
- Removed the hardcoded JWT signing fallback; token issuance now requires the configured `JWT_SECRET`.
- Removed duplicate translation keys whose later values were already the effective values at runtime.
- Scoped local variables in financial engine switch cases to remove declaration hazards without changing calculations.
- Added root `npm run lint` and included the database-free backend suite in root `npm test`.
- Removed unused frontend imports and a dead wallet calculation; rendered components are unchanged.
- Clarified local savings fallbacks and removed redundant initial assignments without changing fallback results.
- Declared the notification count loader before its effect and documented its silent fallback.
- Removed unused frontend parameters, state values, catches, and imports while retaining existing requests and state updates.
- Removed an unused analysis guard ref and icon helper; the prior ref was never read and did not affect requests or screens.
- Used state for the Pulse audio element's render-time URL while retaining the ref for imperative playback and cleanup.
- Stabilized the StockpileHero gradient refs as explicit hooks and bound each layer directly in JSX.
- Removed unread savings loading/stats state and the unused stats request; the savings plan/history shown to users is unchanged.
- Deferred initial notification and Pulse data-loader calls to the next microtask so effects do not trigger synchronous state updates.
- Added explicit hook dependencies and stable callbacks for async loaders and form sync effects; allowed the language provider's stable hook/constants exports in Fast Refresh lint.
- Recompressed the four market category PNGs with lossless DEFLATE settings; decompressed pixel data was verified byte-for-byte identical. Combined asset size decreased by about 1.0 MB.
- Established `backend/src/utils/financialEngine.js` as the canonical money calculation module; the frontend now imports it through a thin adapter, preserving the existing calculations across both runtimes.
- Reused the backend phone normalizer in the frontend WhatsApp service and added shared number, naira, date, and time formatters used by backend messages and frontend screens.
- Kept the existing API service as the shared network/error layer and updated the savings and WhatsApp helpers to use shared utilities rather than repeated local logic.
- Split translation dictionaries by language and load selected non-English dictionaries lazily; added a test that each language has the same key set as English.
- Extracted route definitions from `App.jsx` into `routes.jsx` and `paths.js` without changing route paths or guards.
- Ran `npx jscpd frontend/src backend/src`: 155 clone blocks remain (CSS 66, JavaScript 26, JSX 63; 4.93% of analyzed lines). The scan no longer reports duplicated financial-engine or phone-normalization implementations.
- Renamed lowercase React component files to PascalCase with `git mv`, corrected the `listeng.jsx` filename to `Listening.jsx`, and updated imports while keeping the app's route IDs unchanged.
- Corrected the market-category image directory typo and updated all four asset URLs.
- Split backend startup into `src/app.js`, `src/server.js`, and `src/config/{env,db}.js`; importing the app no longer opens a listener or connects to MongoDB.
- Converted backend tests to `node:test` files and replaced direct database integration scripts with tests that connect only to a pinned `mongodb-memory-server` instance. Added auth-token and cross-trader debtor access tests.
- Rewrote the README, moved Gemini and Vercel deployment guides into `docs/`, and documented the voice-to-ledger request flow in `docs/ARCHITECTURE.md`.
- Added a push/pull-request GitHub Actions workflow, an MIT `LICENSE`, and a contributor setup and commit guide.
- Added root Prettier format and format-check scripts and wired the source-tree check into CI.
- Removed unused frontend React type packages, Autoprefixer, standalone Tailwind/PostCSS packages, and the unreferenced legacy Tailwind v3 config; the active Tailwind v4 plugin remains in use.
- Lazy-loaded route screens from `routes.jsx`. The initial JavaScript chunk decreased from about 756 kB to 289.38 kB (199.73 kB to 93.11 kB gzipped), and the Vite large-chunk warning is gone.

## Deliberately skipped

- The deployed Vercel domain could not be confirmed from repository configuration; Render currently has `https://zura-hack-stockpile.vercel.app` as the CORS origin. Confirm this alias or replace it in Render's `CORS_ORIGINS` before deployment. No wildcard Vercel origin was added.
- MongoDB integration scripts (`test_credit_resolution.js`, `test_credit_reminders.js`, `test_portability.js`, `test_deletion.js`, and `test_profile_metrics.js`) were not run. They connect using `MONGO_URI` or default to a local database and create, update, or delete records. The local URI was not verified as disposable.
- The requested WebP conversion of the four market category images remains incomplete. No local WebP conversion tool is available in this environment; the prior lossless PNG optimization preserves exact decoded pixels but leaves assets above the requested 200 kB target. Do not replace them with regenerated imagery because that would alter the demo visuals.
- Extraction of the named oversized screen components and backend services/controllers remains outstanding. Their inline form, request, and state lifecycles need narrower component/service boundaries to avoid changing screens, API shapes, or timing. The shared financial engine and route definitions are completed; remaining files need smaller follow-up changes.
- Extraction of the other oversized UI and backend service/controller files remains outstanding. Their inline form, request, and state lifecycles need narrower component/service boundaries to avoid changing screens, API shapes, or timing. The shared financial engine and route definitions are completed; the remaining files will be handled in smaller follow-up changes.
- The jscpd scan still reports repeated CSS responsive rules and repeated JSX shells. They were left untouched in this pass because consolidating responsive selectors or replacing separate page markup can alter rendered behavior; the requested named-file decompositions also need focused, screen-by-screen validation.
- The configured Vercel URL could not be reached from the available web checker, so the deployed app's live availability and repo link ownership were not independently confirmed. The README identifies the Vercel host from the existing Render CORS configuration and Git remote.
- Pre-existing visual edits in `frontend/src/App.css`, `frontend/src/components/home/QuickActionsGrid.jsx`, `frontend/src/components/layout/MobileMenu.jsx`, `frontend/src/components/layout/Sidebar.jsx`, `frontend/src/styles/responsive.css`, and untracked `frontend/src/components/icons/` remain unmodified in the working tree.
- Pre-existing edits in `frontend/src/components/coach/VoiceCoach.jsx` and `frontend/src/components/profile.jsx` were preserved, with narrow lint fixes applied. Their whole-file changes were included in commit `bf77bd8` when those files were staged; review that combined commit diff if the original edits need separate attribution.
- Outer workspace build logs were left untouched.

## Baseline

- Frontend build and tests passed.
- Frontend lint reported 110 errors and 10 warnings before cleanup changes.
- Backend `npm test` failed because its script was a placeholder. The selected database-free tests passed when run directly.
- Frontend build reported existing large-chunk and ineffective dynamic-import warnings.

## Latest checks

- Frontend lint passes with no warnings or errors.
- Frontend build and tests pass; backend and root test commands pass.
- Phase 2 frontend lint, build, and tests pass; backend database-free tests pass. The frontend build still reports the existing large-bundle and ineffective dynamic-import warnings.
- After `ca17fd3`, frontend lint, build, and tests pass, as do the database-free backend tests. The main bundle is 757.91 kB (200.11 kB gzipped); the large-chunk and ineffective dynamic-import warnings remain.
- After `409e39e`, frontend lint, build, and tests pass, and all 26 backend `node:test` tests pass using in-memory MongoDB. The frontend bundle remains 757.92 kB (200.11 kB gzipped).
- Backend and frontend `npm audit --omit=dev` report zero vulnerabilities after updating the backend production lockfile.
- Phase 1 validation uses the existing database-free backend test suite; database integration suites remain skipped to avoid unverified database writes.
- The four category PNGs decreased from 6,812,894 bytes combined to 5,807,450 bytes combined. Their decompressed pixel data is unchanged.
- After `f222437`, frontend lint, build, frontend tests, and backend tests passed (4 frontend and 26 backend tests). The build still had a 756.55 kB entry chunk warning before route splitting.
- After `7a3e8d7`, format check, lint, build, and both test suites passed.
- After `8fbded8`, format check, lint, build, and both test suites passed. The initial JavaScript chunk is 289.38 kB (93.11 kB gzipped); route screens are separate chunks.
