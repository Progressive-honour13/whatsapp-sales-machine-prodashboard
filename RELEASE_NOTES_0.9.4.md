# WSM Pro Release 0.9.4 — Multi-provider AI Gateway

## Added
- Expanded the server-side AI gateway to support OpenRouter, Google Gemini, OpenAI, xAI Grok, Anthropic Claude, Mistral and Groq.
- Added `XAI_API_KEY` / `XAI_MODEL` and `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` environment settings.
- Added configurable provider preference and failover order through `AI_PRIMARY_PROVIDER` and `AI_PROVIDER_ORDER`.
- Added provider key-presence status to the authenticated AI integration status endpoint and AI settings panel.
- Added xAI and Anthropic console links in AI settings.
- Provider credentials remain server-side; no keys are sent to the browser.

## Default provider order
`openrouter,gemini,openai,xai,claude,mistral,groq`

Change this in Render with `AI_PROVIDER_ORDER`. Set `AI_PRIMARY_PROVIDER` to choose the preferred first provider. Only configured providers are attempted. DeepSeek is not included.

## Render environment variables
- Existing: `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`
- New: `XAI_API_KEY`, optional `XAI_MODEL` (default `grok-3-mini`)
- New: `ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL` (default `claude-sonnet-4-5`)
- Optional: `AI_PRIMARY_PROVIDER`, `AI_PROVIDER_ORDER`

## Important limitations
- Adding a key in Render only makes a provider available; it does not guarantee provider account credit, model access, uptime or successful calls.
- The Test AI connection action tests the first configured provider that completes a request, not every provider independently.
- The dashboard reports whether a key exists, not whether its balance/model permissions are valid.
- Mistral and Groq are supported as optional direct providers. No DeepSeek provider is included.
- This release is a source package; it has not been deployed to the user's Render service or tested with their private API credentials.


### Additional providers
- Mistral: `MISTRAL_API_KEY`, optional `MISTRAL_MODEL` (default `mistral-small-latest`).
- Groq: `GROQ_API_KEY`, optional `GROQ_MODEL` (default `llama-3.3-70b-versatile`).
- Both use server-side API calls and participate in the configurable fallback sequence. Confirm model availability and account billing with each provider before use.
