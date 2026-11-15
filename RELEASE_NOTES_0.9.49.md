# WSM PRO 0.9.49 — LLM7 AI Gateway

## Added
- LLM7 is the preferred OpenAI-compatible language-model provider.
- Default LLM7 endpoint: `https://api.llm7.io/v1`.
- Default model configured as `gemini-3-flash`, overridable with `LLM7_MODEL`.
- Optional server-side `LLM7_API_KEY`; unauthenticated mode can be disabled with `LLM7_ALLOW_UNAUTHENTICATED=false`.
- Configurable HTTPS endpoint through `LLM7_BASE_URL`.
- DeepSeek remains an optional fallback, controlled by `AI_PRIMARY_PROVIDER` and `AI_PROVIDER_ORDER`.
- Authenticated provider status and live generation tests report each provider separately.
- Frontend AI settings now identifies LLM7 as primary and DeepSeek as fallback.
- TinyFish Search/Fetch and ElevenLabs speech remain separate integrations.

## Render environment
- `LLM7_ENABLED=true`
- `LLM7_BASE_URL=https://api.llm7.io/v1`
- `LLM7_MODEL=gemini-3-flash`
- `LLM7_API_KEY=` (optional only if the selected LLM7 service permits unauthenticated access)
- `LLM7_ALLOW_UNAUTHENTICATED=true` (set false if your LLM7 account requires a key)
- `AI_PRIMARY_PROVIDER=llm7`
- `AI_PROVIDER_ORDER=llm7,deepseek`
- `DEEPSEEK_API_KEY=` (optional fallback)

## Verification boundary
This source update has not been deployed to Render and has not been tested with the user's LLM7 account. The `gemini-3-flash` model ID is configurable but must pass the live LLM7 test; if LLM7 does not expose that exact model ID, set `LLM7_MODEL` to a model listed in the user's LLM7 account. Never place API keys in frontend files, GitHub source, ZIP archives or chat.
