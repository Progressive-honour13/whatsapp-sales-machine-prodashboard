# What each outside service still needs

State of 2 January 2027, version 0.27.3-dev. Never send a key in chat or write it into a file. You type it yourself in Render, Environment, and choose "Save only".

## AI sales assistant: one free account
Ready in the program: eight jobs (write a message, suggest a follow-up, answer a customer, explain a product, handle an objection, read a conversation, improve a message, recommend next steps), tone, monthly limits for each plan, removal of phone numbers and email addresses, clear messages when the service is missing, full or faulty. Checked with a simulated service only. No real draft has been written yet.

Chosen: Cloudflare Workers AI, model Mistral Small 3.1 24B.
- Free: 10,000 units every day on the free plan, without a card. When they are used up, requests fail until 00:00 UTC. Nothing is charged
- Enough for about 400 short drafts a day (our estimate: 400 words read and 250 written cost about 25 units)
- Cloudflare says it does not train models with customer content. The model has the open licence Apache 2.0, which allows business use
- Not chosen: Google Gemini without payment (texts are used to improve Google's products, and it may not be offered to users in Europe), LLM7 and DeepSeek (paid), Groq (your decision), an AI model on our own server (the free server has too little memory)

You do this once, about five minutes:
1. Make a free account at dash.cloudflare.com. Choose no paid plan and enter no card
2. Open Workers AI, then Use REST API. Copy the Account ID
3. Press Create a Workers AI API Token and copy the token
4. In Render, wsm-pro-staging, Environment, add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN. Save only
5. Remove LLM7_API_KEY. It is not used any more

## WhatsApp: a Meta account
Ready and tested with simulated Meta messages: the check of the web address, signature of every notice, incoming messages, delivery states, templates, 24-hour rule, permission, linking to customers, separation of businesses, double messages, encrypted tokens, repeats after a fault, roles.

Meta needs from you:
1. A Meta Business account, verified as a business
2. A Meta app of the type Business with the product WhatsApp
3. A phone number that is not used in an ordinary WhatsApp app, and its display name
4. From Meta: the Phone number ID and a permanent System User token with whatsapp_business_messaging and whatsapp_business_management. The owner of each workspace enters these two in WSM Pro, WhatsApp inbox
5. In Render: META_APP_SECRET (from Meta), WHATSAPP_VERIFY_TOKEN (a word you invent), WSM_CHANNEL_KEY (64 characters, openssl rand -hex 32), WSM_WHATSAPP_SENDING_ENABLED=true only when you approve sending
6. In Meta, Webhooks: address https://YOUR-ADDRESS/api/webhooks/whatsapp, the same verify word, field "messages"
7. At least one approved message template, and a payment method at Meta. Meta charges for template messages. This needs your approval first
First real test: Meta's free test number and up to five own phone numbers.

## Paystack sandbox: one test key
Ready and tested with simulated Paystack messages: plans for a month and a year, Lifetime PRO, signatures, statuses, wrong amounts and currencies, double and false notices, failed and abandoned payments, refunds, disputes, the two customer classes. Real Paystack: NOT TESTED.

1. Paystack dashboard, switch to Test Mode, Settings, API Keys & Webhooks. Test mode needs no approved business
2. In Render, wsm-pro-staging: PAYSTACK_TEST_KEY = the key that starts with sk_test_. The staging site refuses every other key
3. In Paystack, Test Webhook URL: https://wsm-pro-staging.onrender.com/api/webhooks/paystack
4. Then these run on staging with Paystack's own test cards: success for a month, a year and Lifetime PRO in both classes, a declined card, an abandoned checkout, a refund, and a repeated notice
No real money moves in test mode.

## Voice
In use: the voice of each person's own phone or computer. Free, no account, the text stays on the device. The Academy films were spoken with Kokoro-82M, licence Apache 2.0.
ElevenLabs stays off. It starts only with VOICE_PROVIDER=elevenlabs, ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID together. Then these limits hold: Max plan or higher, 2,500 characters for each text, 20,000 characters a day for each workspace. It is a paid service and needs your approval.

## Web search
TinyFish works on staging with your key.
