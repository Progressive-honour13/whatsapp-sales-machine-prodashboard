# WSM Pro Professional Academy — Release 0.9.13

## Changes
- Removed the three short Academy preview MP4 files and removed all embedded video players and preview links from the Academy page.
- Replaced the Academy hero media with a desktop/laptop-oriented web workspace illustration showing a full-width WSM Pro layout, left navigation, desktop metric cards, pipeline and activity panels.
- Explicitly states that Academy training is desktop-first and that final 5–6-minute narrated desktop lessons are not yet produced.
- Corrected Academy status text: subscription lesson gating and per-user completion tracking are not yet active; the page is a curriculum view only.
- Added a master 33-module scope register that preserves the approved product scope and separates existing foundations from incomplete and unverified work.

## Verification
- `node --check server.js`, `node --check app.js`, `node --check public/app.js` passed.
- `npm test`: 44 passed, 0 failed.
- ZIP archive integrity verified after packaging.

## Important limitations
- The desktop laptop illustration is a static desktop layout representation, not a live screen recording or completed tutorial.
- This release does not claim that all 33 product modules are implemented.
- No live Render deployment, Supabase migration, external provider connection or production browser test was performed as part of packaging.
