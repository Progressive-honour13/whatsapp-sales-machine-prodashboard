# WSM Pro AI provider configuration example

Set these in **Render → your existing Web Service → Environment**. These are variable names and example provider choices only; never paste real API keys into this file, GitHub, the browser, or the dashboard.

```env
AI_PRIMARY_PROVIDER=openrouter
AI_PROVIDER_ORDER=openrouter,gemini,openai,xai,claude,mistral,groq
```

Add only keys for providers whose accounts you control and have enabled:

```env
OPENROUTER_API_KEY=<set privately in Render>
GEMINI_API_KEY=<set privately in Render>
OPENAI_API_KEY=<set privately in Render>
XAI_API_KEY=<set privately in Render>
ANTHROPIC_API_KEY=<set privately in Render>
MISTRAL_API_KEY=<set privately in Render>
GROQ_API_KEY=<set privately in Render>
```

`AI_PRIMARY_PROVIDER` is always attempted first. `AI_PROVIDER_ORDER` controls the fallback order after it. Unconfigured providers are skipped. A key being detected only means a non-empty environment variable exists; it does not prove authentication, billing, model access, or successful generation. Use **AI Settings → Test AI Connection** to verify each provider. Render must restart/redeploy after environment changes.

Example: if OpenRouter is primary and fails with HTTP 402 (billing/credit), WSM Pro records that provider failure and tries Gemini next. If Gemini succeeds, the AI request succeeds through Gemini. If all configured providers fail, WSM Pro returns the sanitised per-provider diagnostics. The dashboard must never return the secret values.
