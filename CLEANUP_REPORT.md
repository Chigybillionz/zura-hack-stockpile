# Cleanup report

Branch: `cleanup/production-readiness`

## Changed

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

## Deliberately skipped

- MongoDB integration scripts (`test_credit_resolution.js`, `test_credit_reminders.js`, `test_portability.js`, `test_deletion.js`, and `test_profile_metrics.js`) were not run. They connect using `MONGO_URI` or default to a local database and create, update, or delete records. The local URI was not verified as disposable.
- Route-level JavaScript splitting and extraction of the large screen components were deferred. Lazy routes can add a loading state between existing screens, which risks diverging from the demo. The current main JavaScript bundle remains 833.83 kB (220.24 kB gzipped) and triggers Vite's 500 kB warning.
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
- The four category PNGs decreased from 6,812,894 bytes combined to 5,807,450 bytes combined. Their decompressed pixel data is unchanged.
