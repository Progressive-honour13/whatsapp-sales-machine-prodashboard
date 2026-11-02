# Deployment Checklist — Existing WSM Pro Service

This checklist is intentionally conservative. It is designed to avoid replacing the wrong service or exposing credentials.

## Before deployment
- [ ] Confirm this is the intended WSM Pro GitHub repository.
- [ ] Back up the current repository state.
- [ ] Confirm the existing Render Web Service is connected to that repository.
- [ ] Confirm the existing Supabase project and production data are retained.
- [ ] Review all included migrations; do not apply them automatically or destructively.
- [ ] Confirm the Node runtime is 20 or later.
- [ ] Confirm the Render build command is `npm install` and start command is `npm start`, subject to the existing service configuration.

## Environment and secrets
- [ ] Keep provider API keys only in Render Environment variables.
- [ ] Keep Supabase service-role/secret keys, Paystack secret keys, WhatsApp tokens and Meta app secrets server-side only.
- [ ] Do not paste secrets into GitHub, source code, `.env.example`, screenshots or chat.
- [ ] Preserve existing Supabase variable names unless source inspection proves a safe migration is required.

## AI live verification
- [ ] Confirm at least one provider has a valid provider-issued API key and API access.
- [ ] Run the individual provider connection test in WSM Pro.
- [ ] Require a successful provider response, not merely a detected key.
- [ ] Generate a harmless test draft in the deployed app.
- [ ] Confirm the generated text appears in the app.
- [ ] Check Render logs for errors if the test fails; redact credentials before sharing logs.
- [ ] Test fallback only after a second provider is independently confirmed operational.

## Completion rule
Do not mark AI operational until both a provider connection test and an actual in-app generation succeed on the existing Render deployment.
