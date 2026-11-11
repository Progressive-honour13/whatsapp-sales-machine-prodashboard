# WSM PRO 0.9.25 — Temporary Free Verification Access

Set `WSM_TEST_MODE=true` in the Render web service environment to temporarily unlock all plan-gated application routes, AI drafting, WhatsApp/TinyFish/ElevenLabs integration routes, premium navigation and record-count limits for authenticated workspace members. The billing status endpoint advertises `testMode: true`, a tier-4 verification entitlement and `FREE TEST ACCESS` in the account badge.

This does not make third-party services free: DeepSeek, TinyFish, WhatsApp/Meta and ElevenLabs still require valid credentials and may charge their own usage fees. It does not simulate integrations or implement features whose readiness registry says planned/not implemented. Paystack checkout and payment verification remain intact; do not use live checkout for feature testing.

After verification, set `WSM_TEST_MODE=false` or remove it from Render and redeploy. Normal plan gates and record limits resume. No Supabase schema migration is required.
