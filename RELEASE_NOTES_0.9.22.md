# WSM Pro 0.9.22 — Verified plan indicator & animated dashboard

- Added an always-visible account plan badge in the application header.
- The badge reads the authenticated user's server-verified `/api/billing/status` response; it does not trust a client-side checkout selection.
- Shows Free, Basic PRO, Growth PRO, Business PRO, Enterprise PRO, or Lifetime PRO as applicable.
- Refreshes after sign-in, successful Paystack return verification, and manual payment-reference verification.
- Added a subtle floating WSM PRO dashboard identity animation with Leads, Sales and Follow-ups chips.
- Added dark-theme styling and reduced-motion accessibility support.
- No database migration required.
