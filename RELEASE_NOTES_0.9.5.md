# WSM Pro Release 0.9.5 – Payment and AI Reliability

## Included
- Independent live test of each configured AI provider: OpenRouter, Gemini, OpenAI, xAI, Claude, Mistral and Groq. DeepSeek is not included.
- AI diagnostics return per-provider configured/connected/failed status, model and a sanitized error category.
- AI drafting tries every configured provider in the configured order, then appends any configured provider omitted from the environment order. One provider failure does not stop other providers from being attempted.
- AI status endpoint reports all seven configured-key flags. A configured key is not represented as proof of successful connectivity; use the independent test.
- Paystack verification logs the Supabase RPC error code/message server-side and gives the customer a safe retry instruction rather than suggesting another payment.
- New additive Supabase migration makes verified payment activation idempotent and recoverable, recording the payment reference on the workspace add-on entitlement and a transaction-level activation timestamp to prevent repeat verification extending a term twice.
- Prices updated to ₦8,000 monthly, ₦25,000 annual and ₦350,000 lifetime. Workspace add-on remains ₦2,500 monthly / ₦25,000 annually.

## Required deployment action
1. Back up the current Render deployment source and database.
2. Apply `supabase/migrations/20261031_paystack_activation_recovery_0_9_5.sql` in Supabase SQL Editor. Do not re-run old migrations blindly.
3. Deploy this source to Render and confirm all required environment variables are set server-side.
4. In WSM Pro → Settings → AI gateway, run the independent provider test.
5. Retry verification for an already-paid Paystack reference; do not initiate another charge.

## Verification limits
Source syntax and automated tests can be run locally. This package has not been connected to the user's Render service, Supabase project, Paystack account or provider API keys. Live activation and live provider success must be confirmed after deployment.
