# WSM PRO 0.9.41 — Test Report

- `npm run check`: passed (server.js, app.js, public/app.js syntax).
- `npm test`: 117 passed, 0 failed.
- Root/public frontend files synchronized.
- Desktop sidebar override fixes the desktop rail at 292px and prevents hover/focus resizing.
- Authenticated Free users can call AI drafting and AI provider diagnostics, TinyFish Search/Fetch, and WhatsApp Business sending without WSM subscription gates.
- Existing authentication, workspace access, WhatsApp opt-in validation, provider credential checks, URL validation and rate/provider error handling remain in place.
- No database migration added.

## Not verified by local tests

- Actual Render deployment and browser hover behavior on the live site.
- Live AI provider response, TinyFish account/API access, or WhatsApp Meta delivery.
- External provider pricing, credits or quotas.

A valid server-side provider configuration is still required. Removing WSM plan gates does not waive external provider charges.
