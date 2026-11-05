# WSM Pro 0.9.9 — AI provider diagnostics remediation

## Included
- AI provider diagnostic categories now distinguish invalid/expired keys (401), account/model permission (403), billing/credit (402), model/endpoint (404), quota/rate limit (429), timeout and provider-side errors.
- Each provider failure now includes a specific recommended next action in AI Settings.
- Provider error text is bounded and common key/token patterns are redacted before being returned to the client.
- The AI Settings diagnostics display the recommended action under each failed provider.
- Existing seven-provider fallback order and server-side-only key handling are retained.

## Important limitation
This source update cannot repair an invalid API key, missing provider permission, exhausted credit, rate limit or provider outage in an external account. Those conditions must be corrected in the relevant provider account and the existing Render environment. No live provider credentials were available to this local build, so no external provider can be certified as connected.

## Validation
- `node --check server.js`: passed
- `node --check public/app.js`: passed
- `npm test`: 39 passed, 3 failed. The failing tests concern pre-existing frontend/feature assertions (password visibility, education cards, and 0.8.6 clickable routes), not the AI diagnostic changes. They are recorded rather than concealed.
- No Render deployment or Supabase migration was performed.
