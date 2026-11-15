# WSM PRO 0.9.49 — LLM7 integration patch

This is a targeted source patch, not a complete application archive.

## Files to replace in the existing GitHub repository
1. Replace the repository-root `server.js` with this patch's `server.js`.
2. Replace the repository-root `app.js` with this patch's `app.js`.
3. Replace `public/app.js` with this patch's `public/app.js`.
4. Update `package.json` to version 0.9.49 (the scripts and dependencies are unchanged).
5. Merge the LLM7 variables from `.env.example` into Render's Environment settings. Do not upload `.env.example` as a real environment file.

Do not replace the existing Supabase project, database, migrations, `public/index.html`, CSS, config, billing module, or existing assets.

## Render variables
- `LLM7_ENABLED=true`
- `LLM7_BASE_URL=https://api.llm7.io/v1`
- `LLM7_MODEL=gemini-3-flash`
- `LLM7_ALLOW_UNAUTHENTICATED=true` only if the LLM7 endpoint/account supports requests without a key. If a key is required, set this to `false` and add `LLM7_API_KEY` privately in Render.
- `AI_PRIMARY_PROVIDER=llm7`
- `AI_PROVIDER_ORDER=llm7,deepseek`
- Keep `DEEPSEEK_API_KEY` if DeepSeek fallback is wanted.

## Verification
The provider settings are server-side. The AI Settings panel's Test AI providers button calls the authenticated backend test endpoint and tests each configured provider independently. A configured status is not proof of a successful live call. Confirm that the selected model ID is available to your LLM7 account; if not, change `LLM7_MODEL` in Render to an available LLM7 model.

## Important
This patch has not been deployed to Render and has not been tested against the user's LLM7 account. Do not call Stage B fully verified until the live LLM7 test and an actual AI draft both succeed on the deployed app.
