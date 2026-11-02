# WhatsApp Sales Machine Pro
## Professional Source Distribution Package

**Application source version:** 0.9.6  
**Package purpose:** Existing WSM Pro application source, release records, setup guidance and AI-provider deployment guidance.

### Important
This is a source-code distribution package. It is not a claim that the AI providers are already authenticated against your private accounts or that the application has been deployed to your Render service. A live AI connection is confirmed only after a provider test and a real AI generation succeed in the deployed application.

### Start here
1. Read `README.md`.
2. Read `SETUP.md` and `AI_PROVIDER_DEPLOYMENT_GUIDE_0.9.6.md`.
3. Review `PACKAGE_MANIFEST.md` and `RELEASE_NOTES_AI_READINESS_0.9.6.md`.
4. Keep all secrets in the Environment section of your existing Render service. Never add secrets to source files, GitHub, screenshots or chat.

### Preserve the existing service
Use the existing GitHub repository, Render web service and Supabase project. Do not create replacement infrastructure. Back up the current repository state before replacing any files. Review database migrations before applying them; do not run destructive SQL or blindly repeat migrations.

### Runtime
- Node.js 20 or later
- Install dependencies: `npm install`
- Start locally: `npm start`
- Syntax checks: `npm run check`
- Automated tests: `npm test`

### AI providers included in the source
OpenRouter, Google Gemini, OpenAI, xAI, Anthropic Claude, Mistral and Groq. DeepSeek is intentionally excluded.
