# Production configuration

Nothing here has been applied. Apply it only with an approved release. Changing any setting in Render restarts the live service.

## New settings (Render, Environment)
- WSM_PLATFORM_ADMIN_USER_IDS: your own WSM Pro user ID. Shows set-up details to you only. Without it, nobody sees them.
- WSM_CHECKOUT_ENABLED: leave unset. Set to true only after the Stage 2 billing migration is approved, applied and tested.
- WSM_WHATSAPP_SENDING_ENABLED: leave unset. Sending stays off.
- WSM_CHANNEL_KEY: leave unset until WhatsApp opens. Then set 64 characters made with `openssl rand -hex 32`, and keep a copy in your password manager. It encrypts each customer's own WhatsApp token. If it is lost, every customer must reconnect.

There is no setting that reopens the wallet. That needs a code change.

## What each existing key is used for
- WHATSAPP_VERIFY_TOKEN and META_APP_SECRET: incoming WhatsApp notifications, for every connected number. Keep. Customers' numbers must be subscribed to this same Meta app.
- WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID: used by today's live version. The new version does not read them, because each workspace connects its own number. Keep them until the release is proven, in case you roll back.
- PAYSTACK_SECRET_KEY: starting checkout, verifying past payments AND checking that Paystack notices are genuine. KEEP. Removing it would block verification of earlier payments.
- SUPABASE_SERVICE_ROLE_KEY: billing and invitations. Keep.

## Not used by the server code
API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID.
Remove them with the release, and cancel any key you do not use elsewhere.

## Release
Follow docs/BACKUP_AND_MIGRATION_RUNBOOK.md. This version needs all eight database files first. Without them most pages answer "please try again shortly".

## Supabase, Authentication, URL Configuration
Add your site address, ending in a slash, to the allowed redirect addresses. Password-reset links open there. Not checked on production.
