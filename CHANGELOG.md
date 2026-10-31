# Release 0.7.9

- Refreshed the dashboard and contacts workspace with a polished responsive visual system.
- Added CSV import for contacts, duplicate checks, row-level failure reporting, and consent-safe defaults.

## 0.7.8 — Customer-facing interface cleanup

- Removed the Product readiness panel from Settings.
- Removed setup-status badges and the configuration-refresh diagnostic control from the customer-facing Connections & Integrations page.
- Preserved underlying backend integration routes and core app information.
- Updated package metadata, release marker, and backend health version.
- Kept the archive consolidated without nested older ZIP releases.

## Known outstanding work
The live application still requires end-to-end implementation and verification of payment verification and subscription activation, all nine role entitlements, message-template create/update compatibility with the production schema, AI credit ledger and deductions, additional credit purchases, international currency handling, and real AI provider connectivity. This release does not claim those items are complete.

## 0.8.4 — 2026-10-29
- Rebuilt the overview dashboard with vibrant metric cards, stage-count bars, record-derived recent activity, upcoming tasks and six quick actions.
- Added responsive dashboard styling while preserving the existing desktop hover sidebar and mobile navigation.
- Added dashboard scope documentation and automated regression checks.

## 0.9.0 — Universal AI Gateway and compact Settings
- OpenRouter primary AI route, Gemini direct fallback, optional legacy OpenAI fallback.
- Authenticated provider status and live connection test endpoints.
- Compact Supabase-inspired Settings navigation and focused panels.
- Provider keys remain server-side in hosting environment variables.
