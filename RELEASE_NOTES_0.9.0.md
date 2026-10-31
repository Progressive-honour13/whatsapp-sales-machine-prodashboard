# WSM Pro Release 0.9.0

## Included
- Added a provider-independent Universal AI Gateway.
- OpenRouter is the default primary provider; Gemini direct API is attempted as backup when configured.
- Existing OpenAI Responses API remains an optional final migration fallback.
- Added authenticated AI provider status and connection-test endpoints.
- AI provider keys remain server-side environment variables; no secret is returned to the browser.
- Replaced the long Settings card page with compact Supabase-inspired category navigation and focused panels.
- Added workspace overview and switching/creation panel, AI gateway panel, appearance panel, and links to existing integrations, team and billing modules.
- Updated application version to 0.9.0.

## Required Render environment variables
- `OPENROUTER_API_KEY` (recommended primary)
- `GEMINI_API_KEY` (recommended direct backup)
- `OPENROUTER_MODEL` (optional; default `openai/gpt-4o-mini`)
- `GEMINI_MODEL` (optional; default `gemini-2.5-flash`)
- `AI_PRIMARY_PROVIDER` (optional; `openrouter` by default)

Do not put provider keys in frontend files, Supabase SQL, GitHub commits, or chat messages. Add them in Render → Web Service → Environment.

## Important limitations
- Provider keys are not included; the owner must configure them in Render.
- Connection status detects key presence; the Test AI Connection button performs a real authenticated request.
- Fallback is attempted when the primary provider fails. Provider billing, quota, network and model access remain subject to each provider.
- No live Render deployment or live Supabase changes were performed by generating this package.
