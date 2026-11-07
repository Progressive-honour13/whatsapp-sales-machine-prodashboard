# WSM Pro 0.9.17 Release Notes

## Navigation
The sidebar is now organised by work type rather than broad priority bands. Related customer/sales, product/operations, AI/automation, and administration modules are grouped together. Desktop navigation remains fixed; internal scrolling activates only while the pointer or keyboard focus is inside the sidebar.

## Academy videos
Six existing MP4 preview and quick-demo clips are now visible and playable in the Academy. These clips are short demonstrations, not full narrated training courses.

## TinyFish integration
- Added server-side authenticated proxy routes for TinyFish Search and Fetch.
- Added TinyFish connection status to the backend configuration response.
- Added Search and Fetch controls to the Integrations screen.
- Added `TINYFISH_API_KEY` to environment examples and setup instructions.
- The key must be stored in Render Environment, never in frontend code or GitHub.

## Verification
- `npm test`: 56 tests passed.
- `npm run check`: passed for server.js, app.js and public/app.js.

## Billing and plan tiers
The existing payment catalogue still contains the prior Pro Monthly, Pro Annual and Pro Lifetime products. Monthly/Annual tier families (Basic, Growth, Business, etc.) and strict per-tier feature entitlements are intentionally not changed in this release pending the owner's final tier prices and feature allocation. Do not enable new tier checkout until those values are confirmed and a matching Supabase migration is applied.
