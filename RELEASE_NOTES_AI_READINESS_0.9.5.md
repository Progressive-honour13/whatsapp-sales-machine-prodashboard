# WSM Pro Release 0.9.6 — AI deployment readiness package

## Included
- Full WSM Pro 0.9.5 source package retained as the application base.
- Seven-provider AI gateway retained: OpenRouter, Gemini, OpenAI, xAI, Claude, Mistral and Groq.
- Independent provider tests, ordered fallback and sanitized diagnostic categories retained.
- Added AI provider deployment, credential-safety, error interpretation and live verification guide.
- Package version advanced to 0.9.6.

## What this release does not claim
This ZIP has not been connected to the user's Render service or tested using the user's private provider credentials. Automated tests cannot prove that external provider accounts have valid keys, billing, quota, model permissions or current service availability. A live AI connection is confirmed only after the provider test and an actual in-app draft succeed on Render.

## Preserve existing infrastructure
Use the existing GitHub repository, Render web service and Supabase project. Do not create replacement services or databases. Keep all secrets in Render environment variables only.
