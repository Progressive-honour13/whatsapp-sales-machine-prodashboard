# Release 0.9.14 — ElevenLabs speech integration
- Added ElevenLabs as a dedicated server-side speech/audio integration.
- Added authenticated status, real TTS connection test, and MP3 speech generation endpoints.
- Added sanitised provider diagnostics and Render configuration documentation.
- Kept ElevenLabs separate from the seven-provider chat/LLM fallback chain.
- No API keys are bundled in the package.
- Live account authentication and TTS generation require the user's replacement key, voice ID, permissions and available quota in Render.
