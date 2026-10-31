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
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PORT`, and `NODE_ENV` are used now. Paystack, WhatsApp, AI and service-role variables are placeholders for later phases. Never commit `.env`.

## Deployment
- Configure environment variables in the hosting provider.
- Set `NODE_ENV=production`.
- Configure Supabase Auth redirect URLs for the deployed domain.
- Ensure HTTPS.
- Test RLS and tenant isolation using two separate accounts.
- Do not enable live payments until server-side Paystack verification and webhook signature validation are implemented.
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
The Pay / View plans buttons are presentation-only. They do not open a real checkout or collect money. Before launch, connect a server-created Paystack transaction, verify its callback/webhook server-side, and enforce entitlements on the server. Never put a Paystack secret key in frontend code.


## Release 0.6.7 integration rollout (staged; do not paste secrets into GitHub)

Configure these as **Render Environment variables**, not in `public/config.js`:

- `APP_ORIGIN`: the exact public HTTPS origin for the Render app (for example, your actual `https://...onrender.com` URL; do not use the example literally).
- Paystack: `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY`. Use test-mode keys first. The public key is currently used only as a presence check; checkout initialization and verification are server-to-server.
- WhatsApp: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`; optional `WHATSAPP_GRAPH_VERSION` (default `v22.0`). Use credentials for a Meta app and WhatsApp Business phone number you control.
- AI Gateway primary: `OPENROUTER_API_KEY`; optional `OPENROUTER_MODEL` (default `openai/gpt-4o-mini`).
- AI Gateway direct backup: `GEMINI_API_KEY`; optional `GEMINI_MODEL` (default `gemini-2.5-flash`).
- Optional routing preference: `AI_PRIMARY_PROVIDER=openrouter` (or `gemini`). Legacy `OPENAI_API_KEY` / `OPENAI_MODEL` remains an optional final migration fallback.
- Keep `SUPABASE_URL` and `SUPABASE_ANON_KEY` as currently configured. Never expose `SUPABASE_SERVICE_ROLE_KEY`, Paystack secret keys, WhatsApp tokens, Meta app secrets, or AI keys in browser files or GitHub.

Open Settings → AI gateway after deployment to view key-presence status and run the authenticated Test AI connection request. Add provider keys only in Render → Web Service → Environment; never paste keys into the browser or commit them to GitHub. Open Settings → Integrations for WhatsApp and Paystack. The screen provides a Paystack checkout start and transaction verification, a WhatsApp send action restricted to saved contacts marked `opted_in`, and AI drafting. Only click WhatsApp send when you have valid consent and the recipient is correct; it can send a real message.

**Important limitations in this staged release:** Paystack checkout uses server-fixed role prices and verifies the transaction against the signed-in user, metadata, amount, currency and email. It does not grant paid role entitlements. Automated webhook processing, persisted payment ledger, refunds/cancellations, and subscription enforcement are not complete. WhatsApp outbound text sending is wired to the official Graph API, but inbound webhook verification, delivery receipts, templates, opt-out automation and audit logs are not complete. AI drafting now uses the Universal AI Gateway: OpenRouter primary, Gemini direct fallback, and optional legacy OpenAI fallback. Review all output and control provider usage costs. The connection-status screen only detects whether environment keys exist; use Test AI connection for a real provider request. Do not advertise these as fully production-ready until sandbox/provider tests, role and workspace isolation tests, webhook work and security review are complete.

For initial Paystack testing, use test-mode keys and test transactions only. Do not switch to live keys until the verification, webhook, subscription entitlement and refund paths have been implemented and independently tested.
