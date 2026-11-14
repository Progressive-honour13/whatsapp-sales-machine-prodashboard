# WSM PRO v0.9.40 — Stage 6 Combined Verification

Date: 14 November 2026

## Local verification
- JavaScript syntax checks: PASS (`npm run check`)
- Automated tests: 117 passed, 0 failed (`npm test`)
- Root/public application JavaScript: identical
- Root/public HTML entry points: identical
- Root/public stylesheets: identical
- `package.json`, `VERSION.txt` and `/api/health` version: all 0.9.40
- Free plan server-side record limits: 50 contacts, 50 tasks, 50 products, 10 message templates, 15 opportunities
- Paid plan limits: preserved from the prior source
- Record counting is scoped to the active workspace
- Find Leads and Find Opportunities have separate navigation entries
- Join Workspace paste, re-paste, join and dashboard actions are present
- Invitation message can be copied for sharing through any channel
- Academy tier visibility reads the billing tier and uses the central Academy area

## Important findings and corrections made during Stage 6
The first combined verification uncovered that the earlier working-source edit had updated the displayed Free plan card but had not changed the server-side record limit table. This was corrected during Stage 6. The backend cap table and Plans & Upgrade screen now agree on the approved Free limits. Regression tests were added to prevent this mismatch.

## Not verified in this local run
- Live Render deployment or health endpoint.
- Live Supabase database behaviour, RLS isolation or existing customer data.
- Paystack live/test transactions and subscription lifecycle.
- Real WhatsApp/email client launch and invitation redemption using two accounts.
- Protected server-side Academy lesson authorization, video playback and per-user lesson progress. Current Academy cards are curriculum outlines with tier-based visibility; original lesson media and protected delivery are still pending.

## Database
No database schema change was introduced by the verified changes in this release candidate. No new migration is required for the current scope.

## Result
Stage 6 local combined verification: PASS, with the limitations above. This is not a production acceptance sign-off.
