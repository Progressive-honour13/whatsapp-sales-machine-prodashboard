# WSM Pro 0.9.6 — AI provider deployment and verification

This release retains the existing WSM Pro application and its seven-provider AI gateway. It does not create a new Render service, Supabase project, database, or provider account.

## Important limitation
No source-code package can guarantee that a third-party AI provider will never reject a request. Successful generation depends on a valid provider-issued API key, enabled API access, available billing/credits, quota, supported model access, and provider availability. This package must not be described as live-connected until a real generation succeeds through the deployed Render service.

## Supported providers
- OpenRouter (`OPENROUTER_API_KEY`)
- Google Gemini (`GEMINI_API_KEY`)
- OpenAI (`OPENAI_API_KEY`)
- xAI (`XAI_API_KEY`)
- Anthropic Claude (`ANTHROPIC_API_KEY`)
- Mistral (`MISTRAL_API_KEY`)
- Groq (`GROQ_API_KEY`)

DeepSeek is intentionally not included.

## Existing Render service configuration
Set secrets only in Render → existing WSM Pro service → Environment. Never put secrets in GitHub, `.env.example`, browser code, screenshots, or chat messages.

At least one provider must have a real API key issued by that provider and enabled for API usage. Suggested initial configuration:

- `AI_PRIMARY_PROVIDER=openrouter`
- `AI_PROVIDER_ORDER=openrouter,gemini,openai,xai,claude,mistral,groq`
- `OPENROUTER_MODEL=openai/gpt-4o-mini`
- `GEMINI_MODEL=gemini-2.5-flash`
- `OPENAI_MODEL=gpt-4.1-mini`
- `XAI_MODEL=grok-3-mini`
- `ANTHROPIC_MODEL=claude-sonnet-4-5`
- `MISTRAL_MODEL=mistral-small-latest`
- `GROQ_MODEL=llama-3.3-70b-versatile`

Model availability can change and may depend on the provider account. If a model returns 404, use a model currently enabled in that provider account. Do not change model IDs at random.

Keep these server-side only: `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, all AI API keys, WhatsApp access tokens and Meta app secrets. Existing Supabase variable names are retained for compatibility.

## Safe verification sequence
1. Confirm the existing Render service is using this repository and the deployment has completed.
2. Confirm `SUPABASE_URL` and `SUPABASE_ANON_KEY` remain present; do not replace them as part of AI setup.
3. Confirm at least one provider key exists in Render. Do not share its value.
4. Open WSM Pro → Settings → AI gateway and run the independent provider test.
5. Require at least one provider to show `CONNECTED` before calling the AI service operational.
6. Generate a harmless test draft (for example: “Write a polite two-sentence follow-up to a customer who requested a quotation”). Confirm text is returned in the app.
7. If no provider connects, inspect Render Logs and the per-provider diagnostic status. Do not repeatedly redeploy or purchase credits blindly.

## Interpreting common errors
- HTTP 401: key invalid, revoked, malformed, or wrong account.
- HTTP 403: account, model, or API permission denied.
- HTTP 402: provider billing or credit requirement.
- HTTP 404: model name or endpoint unavailable.
- HTTP 429: rate limit, quota, or usage limit.
- HTTP 5xx / 503: provider-side service failure or temporary outage.
- Timeout: provider did not respond within the configured request window.

Fallback only helps when another configured provider has a valid key, model access, available quota and service availability. It cannot repair a missing/invalid key or an account with no credits.

## Deployment safety
- Back up the current source before replacing files.
- Preserve the existing Render service, GitHub repository, Supabase project and user data.
- Review the included Supabase migration before applying it. Do not run destructive SQL or re-run old migrations blindly.
- Do not initiate a second Paystack payment to recover an already verified transaction.
- Do not mark AI operational based only on “key detected”; require a successful provider test and a successful in-app generation.
