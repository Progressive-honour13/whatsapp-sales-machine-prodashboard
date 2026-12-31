# Production configuration

Nothing here has been applied. Apply it only with an approved release. Changing any setting in Render restarts the live service.

## New settings (Render, Environment)
- WSM_PLATFORM_ADMIN_USER_IDS: your own WSM Pro user ID. Shows set-up details to you only. Without it, nobody sees them.
- WSM_CHECKOUT_ENABLED: leave unset. Set to true only after the Stage 2 billing migration is approved, applied and tested.
- WSM_WHATSAPP_SENDING_ENABLED: leave unset. Sending stays off.
- WSM_CHANNEL_KEY: leave unset until WhatsApp opens. Then set 64 characters made with `openssl rand -hex 32`, and keep a copy in your password manager. It encrypts each customer's own WhatsApp token. If it is lost, every customer must reconnect.
- WSM_SITE_INDEXING: leave unset on every test site. Set to true on the live site only when the articles have been read and published. Until then search engines are told to stay out.
- WSM_ADS_ENABLED: leave unset. Set to true only when you have approved campaigns.
- WSM_CHECKOUT_ENABLED now covers website sales too. While it is empty, nothing can be bought anywhere. After it is on, each kind of website sale also needs its own switch under Revenue, Settings.
- PAYSTACK_SECRET_KEY decides whether money is real. Use the sk_test_ key on every test site. Payments made with it are shown as simulated.
- GOOGLE_SITE_VERIFICATION: the code from Google Search Console, if you use the HTML tag method.
- APP_ORIGIN must be the public address, for example https://your-domain. It is used in the site map, sharing links and referral links.

- RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO, RESEND_WEBHOOK_SECRET: email that WSM Pro sends itself, such as team invitations and notices before a plan ends. Leave all empty until you have a mail account and a proven domain. In Resend, the webhook address is https://your-domain/api/webhooks/resend with the events delivered, bounced and complained.

There is no setting that reopens the wallet. That needs a code change.

Platform administration is at /admin. It opens only for accounts in WSM_PLATFORM_ADMIN_USER_IDS.

## What each existing key is used for
- WHATSAPP_VERIFY_TOKEN and META_APP_SECRET: incoming WhatsApp notifications, for every connected number. Keep. Customers' numbers must be subscribed to this same Meta app.
- WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID: used by today's live version. The new version does not read them, because each workspace connects its own number. Keep them until the release is proven, in case you roll back.
- PAYSTACK_SECRET_KEY: starting checkout, verifying past payments AND checking that Paystack notices are genuine. KEEP. Removing it would block verification of earlier payments.
- SUPABASE_SERVICE_ROLE_KEY: billing and invitations. Keep.

## Not used by the server code
API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID.
Remove them with the release, and cancel any key you do not use elsewhere.

## Release
Follow docs/BACKUP_AND_MIGRATION_RUNBOOK.md. This version needs all eighteen database files first. Without them most pages answer "please try again shortly".

## Supabase, Authentication, URL Configuration
Add your site address followed by /app to the allowed redirect addresses. Password-reset and sign-up links open there. Keep the plain site address too. Not checked on production.

## Supabase, Authentication, Emails: needed before real customers sign up
Supabase's own email is only for trying things out: about 2 emails an hour, and only to people in your Supabase team. Connect a mail service under SMTP Settings, then raise the hourly limit. Test with an address outside your team. Details: docs/delivery/WSM-PRO-INTEGRATION-VERIFICATION.md, part 4.

## Sign-in follows the server's own settings (since 0.17.1)
The browser now gets SUPABASE_URL and SUPABASE_ANON_KEY from the server at /config.js. A test site needs the values of its **own** Supabase project. The old file public/config.js is no longer used. If the two settings are missing, sign-in stays closed.

## Google Search Console (free)
1. Open search.google.com/search-console, choose Add property, then URL prefix, and enter the public address
2. Choose HTML tag. Copy only the text inside content="..."
3. Put it in Render as GOOGLE_SITE_VERIFICATION, wait for the restart, and press Verify
4. Set WSM_SITE_INDEXING to true
5. In Search Console, open Sitemaps and submit sitemap.xml
6. After a few days, look at Pages for problems. New sites often take weeks to appear

## Email ownership, from 0.19.0-dev

1. In Supabase, open Authentication, Sign In / Providers, Email. Switch on Confirm email. Without it, addresses are not proven. The administration shows this under System health
2. Email link time: 3600 seconds is right for password links. Supabase uses one setting for both kinds
3. Under SMTP Settings, connect your mail service. A Gmail account may be used to try it. It sends the emails; it never confirms anybody else's address
4. Test with an address that is not yours, on a phone, before the launch

5. Under Hooks, look at Send Email. When it is on, Supabase does not send emails itself and ignores SMTP. Keep it on only if the address belongs to you and really sends emails: it receives every confirmation and password link
6. Under URL Configuration, the Site URL must be the public address, never localhost, and the public address followed by /app must be in the list of redirect addresses

## WSM Service Fee

The rate is in the database, 20 percent after the step 20270101100000_service_fee. The administrator changes it under Commercial settings. Ask your adviser how VAT applies to the fee.

## Free email for the start: Gmail as the sender (not switched on)

Without this, new customers get no confirmation email. It costs nothing and needs no domain. Changing it is a production setting: do it only after the owner approves.

1. In the Google account eliasveriton.business@gmail.com, switch on 2-Step Verification
2. Open myaccount.google.com/apppasswords and make an app password called WSM Pro
3. In Supabase, open Authentication, Emails, SMTP Settings and switch on custom SMTP
4. Sender email: the same Gmail address. Sender name: WSM Pro. Host: smtp.gmail.com. Port: 587. Username: the same Gmail address. Password: the app password. The owner types it himself and never sends it to anyone
5. Under Rate Limits, start at 30 emails an hour
6. Register once with an address outside the Supabase team and check the inbox and the spam folder

Limits: about 500 emails a day. The sender shown is a Gmail address. Move to a mail service with your own domain when sales grow.

## Paystack test system on staging (not switched on)

1. In Paystack, switch to Test Mode and copy the test secret key. It starts with sk_test_
2. In Render, open wsm-pro-staging, Environment, and add PAYSTACK_TEST_KEY. Never on the live service. A live key stops the site
3. In Paystack Test Mode, set the webhook address to https://wsm-pro-staging.onrender.com/api/webhooks/paystack
4. Deploy staging, sign in as the test customer and buy a plan with Paystack's test card

## Settings for search engines and store apps (all may stay empty)

- BING_SITE_VERIFICATION: the content of Bing's proof tag. Google has GOOGLE_SITE_VERIFICATION
- WSM_ANDROID_PACKAGE and WSM_ANDROID_SHA256: name and key fingerprint of the Android app
- WSM_APPLE_APP_ID: team and app name, for example ABCDE12345.com.example.app

Guides: docs/store
