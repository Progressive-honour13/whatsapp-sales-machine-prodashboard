# WSM Pro Release 0.8.4 — Test Report

## Automated tests
- Command: `npm test`
- Result: **32 passed, 0 failed**
- Tests include frontend/backend/schema presence, browser configuration secret checks, auth and validation checks, cache/version consistency, session refresh retry, loading/branding, hover sidebar, privacy/legal/theme behavior, integration wiring and secret separation, product/role display policy, existing CSV import safeguards, workspace creation behavior, 181 currency dropdowns, expanded retail categories, Leadash scope agreement, and dashboard data/layout checks.

## Syntax checks
- `node --check server.js`: passed
- `node --check app.js`: passed
- `node --check public/app.js`: passed

## Important limits
- These are automated source-level checks, not a live browser end-to-end test.
- Live Render deployment and Supabase integration have not been tested from this environment.
- The dashboard's activity list is derived from existing record creation timestamps; it is not a full audit log.
- Estimated revenue card shows the total estimated value of open opportunities in NGN and explicitly does not represent verified payments.
