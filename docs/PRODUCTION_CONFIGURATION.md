# Production configuration

Nothing here has been applied. Apply it only with an approved release. Changing any setting in Render restarts the live service.

## New settings (Render, Environment)
- WSM_PLATFORM_ADMIN_USER_IDS: your own WSM Pro user ID. Shows set-up details to you only. Without it, nobody sees them.
- WSM_CHECKOUT_ENABLED: leave unset. Set to true only after the Stage 2 billing migration is approved, applied and tested.
- WSM_WHATSAPP_SENDING_ENABLED: leave unset. Sending stays off.
- WSM_WHATSAPP_WORKSPACE_IDS: leave unset. If sending is ever switched on, only the workspaces listed here can use the platform number.

There is no setting that reopens the wallet. That needs a code change.

## What each existing key is used for
- WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID: sending only. Incoming messages do not use them.
- WHATSAPP_VERIFY_TOKEN and META_APP_SECRET: incoming WhatsApp notifications. Keep.
- PAYSTACK_SECRET_KEY: starting checkout, verifying past payments AND checking that Paystack notices are genuine. KEEP. Removing it would block verification of earlier payments.
- SUPABASE_SERVICE_ROLE_KEY: billing and invitations. Keep.

## Not used by the server code
API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID.
Remove them with the release, and cancel any key you do not use elsewhere.

## Release
Follow docs/BACKUP_AND_MIGRATION_RUNBOOK.md. This version needs the three billing migrations first. Without them the app stays safe but plans, AI drafting and team management answer "please try again shortly".
