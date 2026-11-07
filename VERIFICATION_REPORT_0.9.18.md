# Verification Report — WSM Pro 0.9.18

## Local checks completed

- `npm run check`: passed (Node syntax checks for backend and both frontend compatibility copies).
- `npm test`: passed, 62 tests; 0 failures.
- Academy media: all six Academy MP4s inspected with `ffprobe`; each contains an H.264 video stream and a valid duration.
- ZIP contents: `.env`, `node_modules`, and the accidentally public `public/server.js` are excluded.
- Frontend compatibility copies: root `app.js`, `index.html`, and `styles.css` match their served `public/` counterparts.

## Covered by automated tests

- Existing authentication, workspace, data validation, integrations and Paystack source contracts.
- TinyFish Search/Fetch server routes and secret-key isolation.
- Grouped navigation and desktop hover/focus sidebar scrolling.
- Six Academy video players, media references and direct-open links.
- Monthly PRO and Annual PRO pricing catalogue and plan benefits.
- Backend subscription checks for paid AI, WhatsApp, TinyFish and ElevenLabs actions.
- Server-side per-workspace record caps and tiered-plan SQL migration.

## Not verified by local source tests

- Live Render build/deployment and runtime health.
- Actual Supabase migration execution and RLS behaviour in the connected project.
- Paystack test/live checkout, transaction verification and entitlement activation.
- TinyFish, WhatsApp, AI-provider and ElevenLabs API credentials or provider quotas.
- Actual browser playback on the deployed host.

Before selling the new tiered plans, apply `supabase/migrations/20261107_tiered_plan_catalog.sql` in the existing Supabase project and complete a Paystack test-mode purchase for each plan code.
