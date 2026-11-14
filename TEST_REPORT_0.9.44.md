# WSM PRO 0.9.44 Test Report

Scope: Integration trial access and plan wording.

- DeepSeek connection test is no longer disabled for Free users in Settings.
- AI drafting, TinyFish Search/Fetch and WhatsApp Business are not plan-gated in the Connections screen or corresponding server routes.
- WhatsApp endpoint still requires configured Meta credentials and recorded contact opt-in.
- TinyFish endpoints still require TINYFISH_API_KEY.
- AI drafting still requires a configured AI provider key.
- ElevenLabs remains separately tier-gated.
- Plans page copy updated to accurately describe trial access.

Run `npm run check` and `npm test` before deployment. Local checks do not establish that Render has the required credentials or that provider accounts will accept requests.
