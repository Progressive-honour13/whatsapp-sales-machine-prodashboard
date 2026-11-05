# ElevenLabs speech integration — 0.9.14

ElevenLabs is integrated as a dedicated speech/audio provider, not as a chat LLM in the existing seven-provider text gateway.

## Render environment
- `ELEVENLABS_API_KEY` (secret; Text to Speech permission required)
- `ELEVENLABS_VOICE_ID` (voice accessible to the account)
- `ELEVENLABS_MODEL_ID` (optional; defaults to `eleven_multilingual_v2`)

## Authenticated endpoints
- `GET /api/integrations/elevenlabs/status`: reports configuration presence only.
- `POST /api/integrations/elevenlabs/test`: makes a small real TTS request and discards the audio.
- `POST /api/integrations/elevenlabs/speech`: accepts `{ "text": "...", "voiceId": "optional override" }`, returns `audio/mpeg`.

The API key is read only on the server and sent to ElevenLabs in the `xi-api-key` header. It is never returned to the browser. Error responses are sanitised. The TTS provider is deliberately not added to `AI_PROVIDER_ORDER`, because ElevenLabs speech synthesis is not a text/chat completion service. A working LLM generates the script; ElevenLabs converts that script into voice audio.

## Important security action
If a key has been pasted into a chat, screenshot, issue, or source file, revoke it in ElevenLabs and create a replacement. Store the replacement only in Render environment variables. Use a key restricted to Text to Speech where possible and set a usage/credit limit.

## Verification boundary
Local syntax and automated tests do not prove that the user's ElevenLabs account key, voice ID, permissions, quota, or billing are valid. Run the authenticated test endpoint after configuring the new key in Render.
