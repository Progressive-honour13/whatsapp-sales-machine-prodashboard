# WSM PRO AI configuration — v0.9.24

WSM PRO now uses DeepSeek as its single text/chat AI provider. Configure these values only in Render → Web Service → Environment:

```env
DEEPSEEK_API_KEY=<your private DeepSeek API key>
DEEPSEEK_MODEL=deepseek-flash
```

The default model is `deepseek-flash` for everyday drafting, customer replies, business writing and general assistance. For demanding reasoning tasks, you may change the model to `deepseek-v4-pro` after confirming that your DeepSeek account has access.

TinyFish remains a separate web research and website-fetch integration. ElevenLabs remains a separate speech-generation integration. Neither is a text/chat model. API keys must never be committed to GitHub or placed in browser code.
