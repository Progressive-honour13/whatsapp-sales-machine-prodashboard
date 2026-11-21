## Release 0.7.3 note

This release is compatible with the existing project structure and does not require a database migration for its UI changes. Preserve the existing Supabase project, Render environment variables, and user data. The message-template refresh indicator reports the number of records returned by the current authenticated API request; it does not bypass RLS.

# WhatsApp Sales Machine Pro — Release 0.5.6 Setup

IMPORTANT: This release must not be used as a reason to create a new Supabase project or replace production data. Preserve the existing Supabase project, workspace, membership, records, and credentials. Review every migration before applying it; do not run destructive SQL. The setup steps below describe configuration and local testing only.

## Included
- Responsive frontend/dashboard and mobile navigation
- Supabase Auth UI: sign in, sign up, password reset
- Express backend with health/config endpoints
- User JWT validation; API requests use the user's token so Supabase RLS applies
- Validated CRUD API for contacts, tasks, products, message templates and opportunities
- Contacts, sales pipeline, tasks, template library, product catalogue, education overview, reports, team blueprint and integration screen
- CSV contact export
- PostgreSQL schema for workspaces, membership, contacts, tasks, products, templates, opportunities, conversations, messages, orders, subscriptions and audit events

## Privacy and legal notice
The app includes starter Terms of Use and Privacy Notice text and a required acknowledgement checkbox at sign-in/sign-up. These are templates, not legal advice. Before commercial launch, customise them to match actual data practices, add a verified privacy contact, jurisdiction, effective date, retention/deletion process, and review them with a qualified professional. Checkbox acceptance is currently client-side UI only and is not recorded as a durable server-side consent/audit event.

## Not yet implemented
Live WhatsApp sending/receiving, Paystack checkout/webhooks, Selar sync, AI calls, background reminders, multi-workspace switching, complete role-specific write policies, file storage, production monitoring and backup/restore. This is a development foundation, not a production-ready SaaS product.

## Setup
1. Install Node.js 20 or later.
2. Extract the ZIP and open a terminal in the folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env`.
6. In a NEW development Supabase project, review and run `supabase/schema.sql` in SQL Editor.
7. Set the same project URL and anon/public key in `public/config.js`. The anon key is intended for browser use with RLS; never put the service-role key there.
8. Configure Supabase Auth email settings and redirect URLs for `http://localhost:3000`.
9. Run `npm start`.
10. Open `http://localhost:3000`.

## Provision a first development workspace
The app intentionally does not allow public users to assign themselves the owner role. Create and verify a user through the signup screen, then use Supabase SQL Editor with that user's Auth UUID:

```sql
insert into public.workspaces(name,business_type,currency)
values ('My Test Business','general','NGN')
returning id;
```

Copy the returned workspace UUID, then run:

```sql
insert into public.workspace_members(workspace_id,user_id,role)
values ('PASTE_WORKSPACE_UUID','PASTE_AUTH_USER_UUID','owner');
```

Replace the placeholders with actual UUIDs. Do not share passwords or keys. The first build supports one workspace membership per user. A secure onboarding/invitation workflow and multi-workspace switching are later phases.

## Environment variables
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PORT`, and `NODE_ENV` are used by the app. WSM Pro 0.9.2 billing additionally requires the server-only `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, and `APP_ORIGIN`. Never commit `.env`.

## Deployment
- Configure environment variables in the hosting provider.
- Set `NODE_ENV=production`.
- Configure Supabase Auth redirect URLs for the deployed domain.
- Ensure HTTPS.
- Test RLS and tenant isolation using two separate accounts.
- Keep Paystack in test mode until the billing migration, server-side verification, webhook signature validation and test transactions have all been checked.
- Do not advertise live WhatsApp automation until official messaging, opt-in and webhook flows are tested.

## Pricing carried forward from previous planning
- Monthly: ₦7,500
- Annual: ₦75,000
- Lifetime: ₦250,000

These are planning prices only; no checkout is active in this build. Validate hosting, messaging, AI and support costs before launch.

## Next build sequence
1. Configure Supabase and test sign-in.
2. Provision first workspace; test data persistence and tenant isolation.
3. Build workspace onboarding, invitations and fine-grained roles.
4. Add audit logging, backup/restore and security testing.
5. Implement Paystack checkout, server verification and webhooks.
6. Implement official WhatsApp Business Platform, opt-in, templates and webhooks.
7. Implement supported Selar import/sync and AI assistant.
8. Expand institutional/company workflows and advanced reports.
9. Test on your phone and with an independent friend before advertising.


## Release 0.6.3 payment button note
Plans & Upgrade now starts a server-created Paystack transaction. The server verifies reference, user, customer email, product, amount and currency before calling the restricted entitlement-activation RPC. Never put a Paystack secret key or Supabase service-role key in frontend code.


## Release 0.6.7 integration rollout (staged; do not paste secrets into GitHub)

Configure these as **Render Environment variables**, not in `public/config.js`:

- `APP_ORIGIN`: the exact public HTTPS origin for the Render app (for example, your actual `https://...onrender.com` URL; do not use the example literally).
- Paystack: `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY`. Use test-mode keys first. The public key is currently used only as a presence check; checkout initialization and verification are server-to-server.
- WhatsApp: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`; optional `WHATSAPP_GRAPH_VERSION` (default `v22.0`). Use credentials for a Meta app and WhatsApp Business phone number you control.
- AI provider: `DEEPSEEK_API_KEY` and optional `DEEPSEEK_MODEL` (default `deepseek-flash`). TinyFish and ElevenLabs are separate integrations.
- DeepSeek is the only text/chat AI provider. Configure `DEEPSEEK_API_KEY` in Render; optionally set `DEEPSEEK_MODEL=deepseek-flash` or `deepseek-v4-pro`.
- Keep `SUPABASE_URL` and `SUPABASE_ANON_KEY` as currently configured. Never expose `SUPABASE_SERVICE_ROLE_KEY`, Paystack secret keys, WhatsApp tokens, Meta app secrets, or AI keys in browser files or GitHub.

Open Settings → AI gateway after deployment to view DeepSeek key-presence status and run the authenticated Test DeepSeek connection request. Add DEEPSEEK_API_KEY only in Render → Web Service → Environment; never paste keys into the browser or commit them to GitHub. Open Settings → Integrations for WhatsApp and Paystack. The screen provides a Paystack checkout start and transaction verification, a WhatsApp send action restricted to saved contacts marked `opted_in`, and AI drafting. Only click WhatsApp send when you have valid consent and the recipient is correct; it can send a real message.

**Important limitations in this staged release:** Paystack checkout supports WSM Pro core plans and the additional-workspace add-on. Successful transactions are verified server-side, recorded in a payment ledger and activate the matching plan/add-on through a service-role-only database function. Monthly and annual terms renew manually; automatic recurring card charging, refunds/chargebacks, cancellation self-service and fine-grained feature gating are not complete. WhatsApp outbound text sending is wired to the official Graph API, but inbound webhook verification, delivery receipts, templates, opt-out automation and audit logs are not complete. AI drafting uses DeepSeek as the single text/chat model provider. TinyFish is a separate web research and website-fetch integration; ElevenLabs is a separate speech-generation integration. The dashboard reports key presence only; the authenticated test calls the first configured provider that succeeds. Review all output and control provider usage costs. The connection-status screen only detects whether environment keys exist; use Test AI connection for a real provider request. Do not advertise these as fully production-ready until sandbox/provider tests, role and workspace isolation tests, webhook work and security review are complete.

For initial Paystack testing, use test-mode keys and test transactions only. Refund/chargeback handling and automatic recurring card charging are not included in this release; monthly and annual plans are prepaid and renew manually.


## WSM Pro 0.9.2 Paystack billing setup

1. The two-free-workspace policy is in `supabase/migrations/20261031_workspace_two_free_policy.sql`; this includes the selected-workspace trigger and the two-owned-workspace limit. If those exact changes have already been applied in your project, do not run it again unnecessarily. Apply `supabase/migrations/20261031_paystack_billing_entitlements.sql` in the production Supabase SQL Editor. This creates server-managed billing and payment tables and an activation RPC.
2. In Render → Web Service → Environment, set `SUPABASE_SERVICE_ROLE_KEY` to the Supabase service-role key. Keep it server-side only; never put it in `public/config.js`, frontend code, GitHub client bundles, or chat.
3. Set `PAYSTACK_SECRET_KEY` to the matching Paystack test key first. `PAYSTACK_PUBLIC_KEY` is retained for configuration visibility but checkout is initialized server-to-server.
4. Set `APP_ORIGIN` to the exact public HTTPS origin of the deployed WSM Pro app, without a trailing slash.
5. In Paystack Dashboard → Settings/API Keys & Webhooks, configure the webhook URL as `https://YOUR-APP-DOMAIN/api/webhooks/paystack`. Paystack's webhook signature is verified using the Paystack secret key.
6. Deploy the application and test with Paystack test credentials and a test customer. Confirm `/api/health` reports `0.9.2`, then open Plans & Upgrade.
7. Test a monthly core plan and the monthly workspace add-on. Confirm payment appears in Payment History and the server returns the expected entitlement. Test failed and duplicate references too.
8. Only after successful test-mode verification should you switch to live Paystack keys. Never send secret keys to support or commit them to the repository.

### Billing behaviour and limits

- Core plans: Pro Monthly ₦7,500 for one prepaid month; Pro Annual ₦75,000 for 12 prepaid months; Pro Lifetime ₦250,000 one-time.
- Additional-workspace add-on: ₦2,500 for one prepaid month or ₦25,000 for 12 prepaid months. An active add-on permits unlimited additional owned workspaces; the first two owned workspaces remain free.
- Monthly and annual terms in this release are prepaid and renewed manually. Automatic recurring card charging is not enabled; that requires Paystack plan configuration, customer authorization and a separate recurring billing lifecycle.
- Paystack verification happens on the server. Payment activation uses a unique transaction reference and an atomic Supabase RPC. The browser cannot grant itself entitlements.
- This release records paid core-plan status and workspace add-on status. Detailed feature-by-feature Pro gating, refunds, chargebacks, subscription cancellation UI and automated recurring renewals require separate implementation before being advertised as available.

## Release 0.9.3 workspace improvements

Before deploying 0.9.3, apply `supabase/migrations/20261031_workspace_invitations.sql` in Supabase SQL Editor. Keep `SUPABASE_SERVICE_ROLE_KEY` configured only in Render environment variables. After deployment:

- Settings → Workspace lists all workspaces the signed-in account belongs to. Use Open workspace to switch.
- Team & roles → Create invitation code lets a workspace owner/admin create a seven-day, single-use code. Send the code privately to the intended colleague.
- The colleague signs in to their own WSM Pro account, opens Settings → Workspace, enters the code under Join a workspace, and selects Join workspace. A joined workspace is a membership, not an owned workspace, so it does not consume the two-free-owned-workspace allowance.
- Products & services → Explore demo products adds four sample catalogue records to the currently active workspace. It skips sample SKUs already present to avoid duplicates. Delete or edit the examples after exploring if desired.


## Historical WSM Pro 0.9.4 multi-provider AI setup (superseded in v0.9.24)

This section describes a historical architecture and is superseded by v0.9.24. Current installations use only DeepSeek for text/chat. Configure `DEEPSEEK_API_KEY` in Render and optionally `DEEPSEEK_MODEL=deepseek-flash` or `deepseek-v4-pro`.

## Release 0.9.5 payment and AI reliability update

Before deploying, back up the current Render source and database. Apply `supabase/migrations/20261031_paystack_activation_recovery_0_9_5.sql` once in the Supabase SQL Editor. This is an additive migration; do not re-run older migrations blindly. It adds an activation timestamp and replaces the Paystack activation function with a retry-safe version.

Core plan prices in this release are ₦8,000 monthly, ₦25,000 annually and ₦350,000 lifetime. Workspace add-ons remain ₦2,500 monthly and ₦25,000 annually. Ensure the Paystack account is configured for the corresponding NGN amounts before publishing these prices.

Historical note: from v0.9.24 onward, the AI settings page tests the single configured DeepSeek connection. A key being present is not proof that provider billing/model access works; use the test result.

## ElevenLabs speech generation (separate from chat AI)
ElevenLabs is a speech/audio provider, not a chat-completion model. Configure these server-only Render environment variables:

- `ELEVENLABS_API_KEY` — secret API key with Text to Speech permission.
- `ELEVENLABS_VOICE_ID` — voice ID available to the ElevenLabs account.
- `ELEVENLABS_MODEL_ID` — optional; defaults to `eleven_multilingual_v2`.

Never put the key in browser code, GitHub, screenshots, or a client-side settings form. After adding/changing variables, restart or redeploy the existing Render web service. Authenticated endpoints are `/api/integrations/elevenlabs/status`, `/api/integrations/elevenlabs/test`, and `/api/integrations/elevenlabs/speech` (POST JSON `{ "text": "..." }`). Speech generation returns MP3 audio. This integration is independent of `AI_PROVIDER_ORDER`; ElevenLabs does not replace OpenRouter/Gemini/OpenAI/etc. for text/chat generation.


## TinyFish Search and Fetch integration (0.9.18)

WSM Pro can call TinyFish Search and Fetch through authenticated backend routes. The TinyFish key is server-only and must never be placed in `public/config.js`, browser JavaScript, or GitHub.

Add this environment variable to the Render backend Web Service:

- `TINYFISH_API_KEY` = your TinyFish API key

After saving the Render environment variable, allow the service to redeploy. The Integrations screen will show whether the backend detects the key.

Backend routes:
- `POST /api/integrations/tinyfish/search` with `{ "query": "..." }`
- `POST /api/integrations/tinyfish/fetch` with `{ "urls": ["https://example.com"], "format": "markdown", "ttl": 0 }`
- `GET /api/integrations/tinyfish/status`

All three routes require a signed-in user. Search and Fetch requests are proxied server-side; the TinyFish API key is not returned to the browser. TinyFish currently documents a free allowance of up to 12,000 Search requests/day and 1,000 Fetch URLs/day; actual account limits and provider terms apply. See https://docs.tinyfish.ai/search-api and https://docs.tinyfish.ai/fetch-api.


## 0.9.18 tiered plans update

Apply `supabase/migrations/20261107_tiered_plan_catalog.sql` after the original Paystack billing migration before selling the new Basic/Growth/Business/Enterprise plan codes. The new catalogue uses Monthly PRO and Annual PRO sections. Annual pricing equals ten monthly payments for twelve months. Configure `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_ORIGIN` on the backend in Render. Do not put secrets in `public/config.js` or GitHub.

The backend enforces active plan access for paid AI drafting, WhatsApp sending, TinyFish Search/Fetch and ElevenLabs speech. It also checks per-workspace record caps when creating records. Test purchases with Paystack test credentials before live launch.

## WSM PRO v0.9.24 — DeepSeek single-provider AI
Configure `DEEPSEEK_API_KEY` and optionally `DEEPSEEK_MODEL=deepseek-flash` in Render. The default `deepseek-flash` model is used for normal AI drafting and general assistant work. `deepseek-v4-pro` may be selected for advanced reasoning if available to your account. TinyFish remains a complementary live-web research/fetch tool, not the language model. The feature screens use subtle ambient animation and hover movement, with reduced-motion support.


# WSM Pro 0.9.50 API Integration Phase 1 (optional)

The following integrations are optional and remain disabled until their server environment variables are configured. Do not paste secrets into GitHub, browser code, chat or the app UI.

- **OpenRouter AI fallback:** `OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL` (default `openrouter/auto`). The AI gateway tries providers in the configured `AI_PROVIDER_ORDER`; default is LLM7, OpenRouter, DeepSeek.
- **Sentry monitoring:** `SENTRY_DSN`, optional `WSM_RELEASE`. Sentry captures server exceptions only. Default PII collection is disabled; no request bodies are attached by WSM Pro.
- **Resend email:** `RESEND_API_KEY`, `RESEND_FROM_EMAIL`. The test endpoint sends one fixed message to the authenticated user's own account email. The sender domain must be verified in Resend.
- **PostHog analytics:** `POSTHOG_PROJECT_API_KEY`, optional `POSTHOG_HOST` (defaults to US host). Automatic product analytics is deliberately not enabled. The connection test sends one synthetic event using a fixed non-user identifier.

Open Integrations → Operational APIs to run each connection test. These tests require valid credentials and provider account configuration. A configured key alone is not proof of a successful connection. This feature branch is pending automated and live-provider testing; do not deploy to production until tests pass and the branch is reviewed.
