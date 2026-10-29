# WSM Pro Release 0.8.3 — Test Report

## Prepared package automated tests
- Automated Node test suite: **31 passed, 0 failed**.
- Backend JavaScript syntax check (`node --check server.js`): **passed**.
- Frontend JavaScript syntax check (`node --check public/app.js`): **passed**.
- Currency dataset count: **181 codes** verified by the automated suite.
- Scope tests verify currency selectors, expanded retail categories, and the Leadash-inspired agreement document.

## Original uploaded ZIP (Release 0.8.2) results
- Automated Node test suite: **27 passed, 8 failed** (35 tests total).
- Six failures came from a duplicate root-level `smoke.test.js` whose relative paths pointed outside the project directory, causing files to be reported missing.
- Two failures found that root `app.js` did not match the served `public/app.js` copy, despite tests requiring them to match.
- The prepared package removes the stale duplicate test file and synchronizes the app source copies; the resulting suite passes 31/31.

## Not tested by this report
- No deployment was made to the live Render service.
- No live connection to the user's Supabase project was performed.
- No live Paystack transaction, WhatsApp send, or AI-provider request was executed.
- The 181-code selector does not guarantee that Paystack supports every currency for this merchant account.
