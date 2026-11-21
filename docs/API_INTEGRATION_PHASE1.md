# WSM Pro API Integration Phase 1

## Integrations added in this branch

### 1. OpenRouter (AI fallback)
- Environment: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (default `openrouter/auto`).
- Provider order defaults to LLM7 → OpenRouter → DeepSeek; override with `AI_PROVIDER_ORDER` and `AI_PRIMARY_PROVIDER`.
- Runs through the existing server-side AI gateway. API keys remain on the backend.
- Open Settings → AI gateway and use Test AI providers to verify.

### 2. Sentry (server error monitoring)
- Environment: `SENTRY_DSN`, optional `WSM_RELEASE`.
- Captures server exceptions in the Express error handler; no request body is attached by WSM Pro.
- PII collection disabled and performance tracing disabled by default.
- Integration test sends a synthetic info event, not a customer exception.

### 3. Resend (transactional email)
- Environment: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.
- Requires a verified sender domain/address in Resend.
- Test route sends a fixed email only to the signed-in account's own email; it does not accept arbitrary recipients or message content.
- Future use: verified account notices, invitations, billing notices and task reminders. These workflows are not yet automatically wired.

### 4. PostHog (analytics readiness)
- Environment: `POSTHOG_PROJECT_API_KEY`, optional `POSTHOG_HOST` (default US endpoint).
- Test route emits one synthetic event with fixed distinct ID `wsm-pro-integration-test`.
- Automatic user analytics and behavioral tracking are intentionally OFF until a consent-aware implementation is added.

## Existing integrations preserved

Supabase Auth/Database, Paystack verification and webhook, official WhatsApp Cloud API outbound and webhook verification, LLM7, DeepSeek, TinyFish Search/Fetch, ElevenLabs speech.

## Environment setup

Add optional keys in Render → WSM Pro Web Service → Environment, never in GitHub or frontend config. Save and redeploy. Open WSM Pro → Connections & integrations → Operational APIs to run the tests.

## Safety boundaries

- Status endpoints report configuration presence, not proof of connectivity.
- Test endpoints require authentication.
- Resend test sends only to the signed-in account email.
- PostHog test sends synthetic data only; no real user events are automatically captured.
- Sentry default PII collection is disabled; production privacy configuration still needs review.
- API providers may charge usage. Check each provider's current pricing and account limits before enabling.

## Security cleanup

The branch also removes the stale `public/server.js` file, which duplicated backend implementation in the public static directory. The browser does not reference it.

## Verification status

**Partial verification passed.** GitHub Actions on the current PR head passed dependency installation, `npm run check`, and the focused `npm run test:api` acceptance suite. The full legacy `npm test` suite was attempted earlier and reported 26 failures / 130 passes; those failures include historical release assertions, path assumptions and older AI-provider expectations. The full suite has not been rerun after the public `public/server.js` removal. Live tests with actual Resend, Sentry, PostHog and OpenRouter credentials, production deployment smoke tests, and full security review remain pending. Keep this PR in draft and do not merge/deploy until these remaining checks are completed.
