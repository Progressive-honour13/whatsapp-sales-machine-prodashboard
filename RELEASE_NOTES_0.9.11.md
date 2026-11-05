# WSM Pro Release 0.9.11

## AI gateway configuration correction
- `AI_PRIMARY_PROVIDER` is now guaranteed to be attempted first.
- `AI_PROVIDER_ORDER` defines the fallback sequence after the primary provider.
- Unknown provider names are ignored safely; supported providers are appended as final fallback candidates.
- AI status now distinguishes configured keys from a tested operational connection. Presence of a key is not reported as proof that a provider works.
- Added a clear example of Render environment configuration and provider fallback behaviour.

## Example configuration
```env
AI_PRIMARY_PROVIDER=openrouter
AI_PROVIDER_ORDER=openrouter,gemini,openai,xai,claude,mistral,groq
```

Set actual provider credentials privately in the existing Render Web Service environment. Never put credentials in source control or frontend code. Restart/redeploy after changing environment variables.

## Verification
- `node --check server.js`: passed
- `npm test`: 42 passed, 0 failed
- Live provider authentication and generation are not certified by local tests; use AI Settings diagnostics after deployment.
