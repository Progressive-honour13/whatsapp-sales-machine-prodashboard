# Start Here — WSM Pro 0.9.50 API integration development

This archive contains the complete WhatsApp Sales Machine Pro project.

## Before deployment

1. Back up the existing GitHub repository and Render service configuration.
2. Keep using the existing Supabase project and Render Web Service; do not create replacement infrastructure.
3. Review `SETUP.md` and `RELEASE_NOTES_0.9.18.md`.
4. Confirm the environment variables in Render. Never put secrets in GitHub, browser code, screenshots or chat.
5. Apply Supabase migrations in order. Apply `supabase/migrations/20261107_tiered_plan_catalog.sql` after the existing Paystack billing migration and before offering the new plan codes.
6. Deploy the ZIP contents to the existing repository, then allow Render to build and deploy.
7. Test with Paystack test keys before switching to live payments.

## Recommended prices

- Basic: ₦7,500 monthly / ₦75,000 annually
- Growth: ₦15,000 monthly / ₦150,000 annually
- Business: ₦30,000 monthly / ₦300,000 annually
- Enterprise: ₦60,000 monthly / ₦600,000 annually

Annual access is 12 months for the price of 10 monthly payments. Renewals are manual.

## Required server-side Render variables

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only; needed for billing and verified entitlements)
- `PAYSTACK_SECRET_KEY` (server only)
- `PAYSTACK_PUBLIC_KEY` (if used by the checkout UI)
- `APP_ORIGIN` (the deployed HTTPS app URL)
- `TINYFISH_API_KEY` (optional; server only)
- Existing AI, WhatsApp and ElevenLabs variables only if those integrations are enabled for the account

## Test commands

```bash
npm install
npm run check
npm test
npm start
```

A passing local test suite does not replace live tests of Supabase, Paystack, TinyFish, WhatsApp, AI providers or Render.


## WSM Pro 0.9.50 API integration phase 1

This development branch adds optional OpenRouter AI fallback, Sentry server error monitoring, Resend transactional-email connection test, and a PostHog synthetic analytics connection test. Existing Supabase, Paystack, WhatsApp Cloud API, LLM7, DeepSeek, TinyFish and ElevenLabs integrations are preserved. See `docs/API_INTEGRATION_PHASE1.md` for environment setup and testing details. This branch is not approved for production deployment until verification is completed.
