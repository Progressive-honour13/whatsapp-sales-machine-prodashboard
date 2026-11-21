# WhatsApp Sales Machine Pro — v0.9.50 (API integration development)

A Node.js/Express and Supabase-backed business sales workspace. This ZIP is the complete source project for deployment to the existing Render service and Supabase project.

## Release 0.9.18 highlights

- Grouped sidebar navigation organised by workflow.
- Desktop sidebar stays fixed and does not scroll until the pointer hovers over it or keyboard focus enters it.
- WSM Pro Academy includes six MP4 demonstrations with inline playback and direct-open fallbacks.
- Separate Monthly PRO and Annual PRO subscription sections: Basic, Growth, Business and Enterprise.
- Annual pricing is ten monthly payments for twelve months of prepaid access.
- Server-side Paystack amount/product verification and active subscription checks.
- Backend feature gates for Growth-level AI drafting and WhatsApp sending, and Business-level TinyFish Search/Fetch and ElevenLabs speech.
- Per-workspace record caps checked on record creation.
- Legacy billing product codes remain accepted for existing customers.

## Recommended NGN pricing

| Tier | Monthly PRO | Annual PRO |
|---|---:|---:|
| Basic | ₦7,500 | ₦75,000 |
| Growth | ₦15,000 | ₦150,000 |
| Business | ₦30,000 | ₦300,000 |
| Enterprise | ₦60,000 | ₦600,000 |

Annual plans provide 12 months of access for the price of 10 monthly payments. Renewals are manual.

## Free plan allowances

- 100 contacts, 100 tasks, 25 products, 20 message templates and 25 opportunities per workspace.
- Dashboard, workspace setup, core CRM, basic sales pipeline and reports, contact CSV export and Academy videos.
- Two owned workspaces remain free.
- Paid integrations and premium API actions are denied by the backend unless an active qualifying subscription is confirmed.

## Local setup

1. Use Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill in development values. Never commit `.env`.
4. Run `npm run check` and `npm test`.
5. Run `npm start`.

## Deployment

See `START_HERE.md` and `SETUP.md`. Apply existing migrations in order, then apply `supabase/migrations/20261107_tiered_plan_catalog.sql` before selling the new tiered products. Keep Paystack secret keys, Supabase service-role key and TinyFish API key in Render Environment Variables only.

## Verification boundary

The included syntax checks and automated tests passed during packaging. They validate source-level contracts, route guards, pricing catalogue, migrations, navigation and media assets. They do not prove live Render deployment, Supabase migration execution, Paystack payment activation, or third-party API credentials. Those require deployment smoke tests using the actual connected accounts.


## API integrations (0.9.50 development branch)

This branch stages optional OpenRouter fallback, Sentry server error monitoring, Resend transactional email test, and PostHog synthetic analytics test. Existing APIs are preserved. Automatic PostHog user tracking is intentionally disabled. See `docs/API_INTEGRATION_PHASE1.md`. Not production-approved until tests and live provider verification pass.
