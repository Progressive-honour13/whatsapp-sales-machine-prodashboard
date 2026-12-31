# Release package: version 0.22.0

Prepared on 31 December 2026. **Not carried out.** It needs the owner's separate, written approval.

- Commit: 08ef42127a7cf9f06a29953e7ae27a3f702588f3
- Replaces the package for 0.21.1 (commit 1ff6702), which still shows the old plan names
- Destination: the existing Render service whatsapp-sales-machine-prodashboard. No new service
- Database: no step is needed for the release. Step 19 (plans) is separate, see below. Payments: closed. GitHub main: not touched
- Staging keeps running until the live service has passed every check below

## What the live service looks like now (read on 31 December)

- Version 0.9.49, commit 9ebf16d from main. The owner deployed it again at 14:46
- Region Singapore, free plan, build command "npm install", start command "npm start"
- Branch main, automatic deployment on, no health check

## Settings: live service compared with version 0.22.0

Names only. No value was read.

Used by 0.22.0 and present: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, APP_ORIGIN, NODE_ENV, PAYSTACK_SECRET_KEY, META_APP_SECRET, WHATSAPP_VERIFY_TOKEN, AI_PRIMARY_PROVIDER, DEEPSEEK_API_KEY, DEEPSEEK_MODEL, LLM7_ENABLED, LLM7_API_KEY, LLM7_BASE_URL, LLM7_MODEL, ELEVENLABS_API_KEY, TINYFISH_API_KEY

To add: WSM_PLATFORM_ADMIN_USER_IDS, the owner's user ID. Without it, /admin opens for nobody

To check: APP_ORIGIN must be https://whatsapp-sales-machine-prodashboard.onrender.com and NODE_ENV must be production

Leave out, so that these stay closed: WSM_CHECKOUT_ENABLED (payments), WSM_WHATSAPP_SENDING_ENABLED, WSM_ADS_ENABLED, WSM_SITE_INDEXING. Never set WSM_TEST_MODE on the live service

Needed later only: WSM_CHANNEL_KEY, RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO, RESEND_WEBHOOK_SECRET, GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION, WSM_ANDROID_PACKAGE, WSM_ANDROID_SHA256, WSM_APPLE_APP_ID

Used only by the old version, keep until the release is proven: WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID

Not used by either: API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID

AI drafts, voice and web search use the owner's own accounts at outside companies. Their use can cost money there. Each plan has a monthly limit

## Step 1: fresh backup, 5 minutes, on the day of the release

1. Save the two files "WSM Pro backup check.html" and "WSM Pro backup query.sql" on your computer. The check page works without the internet, so you can switch Wi-Fi off before step 5
2. In Supabase, open whatsapp-sales-machine-prodashboard, SQL Editor, a new query. Paste the whole of backup.sql and press Run. It only reads
3. If Supabase shows any warning, stop and do not confirm. This query needs none
4. Press Export, Download CSV
5. Open the check page by double-clicking it and choose the CSV file. Wait for FINISHED. It restores all 85 tables inside the browser and compares every record
6. Copy the file to a USB drive. It holds customer data. Never send it to anyone

Not in the file: passwords, sign-in tokens and WhatsApp access tokens. After a complete loss, people would choose a new password by email.

## Step 2: release

1. In Render, Environment: add WSM_PLATFORM_ADMIN_USER_IDS and check the two values above. Choose "Save only", not a deployment
2. Manual Deploy, "Deploy a specific commit", paste the commit above. This turns automatic deployment off, which is right
3. Wait for Live. /api/health must show 0.22.0-dev

**Never press "Deploy latest commit" on this service.** It builds main and brings the old version back.

Permanent solution, a separate decision: change the service's branch from main to dev/global-saas, with automatic deployment off.

## Step 3: checks straight after, about 15 minutes

- [ ] /api/health shows 0.22.0-dev
- [ ] Home, Pricing, Academy, Questions, Privacy and Terms open. robots.txt is text
- [ ] The owner signs in. All workspaces are there, with the same number of contacts, products and tasks as before
- [ ] In a new workspace called "WSM check": add one contact, one sale, one task. Finish the first Academy module
- [ ] Refresh: all is there. Sign out and in: all is there
- [ ] Render, Manual Deploy, "Restart service". Sign in: all is there
- [ ] Forgot password with the owner's address: the email arrives, the page asks for a new password, the new one works
- [ ] The plans page says that purchases are closed
- [ ] /admin opens for the owner and for nobody else. System health shows no error
- [ ] Delete the workspace "WSM check"
- [ ] The Render log shows no repeated error for 30 minutes

New registration by a stranger can be checked only after an email sender is connected.

## Way back, about 2 minutes

Go back at once if people cannot sign in, numbers differ from before, or one business sees another's records.

1. Render, Deploys, the entry 9ebf16d, Rollback
2. /api/health shows 0.9.49. The old version runs on the same database, as it does today
3. Records made in the meantime stay. Nothing is undone in the database

Restoring the backup is only for lost data, needs a separate approval, and loses everything written after it.

## Database step 19: the agreed plans. Separate approval

File: supabase/migrations/20270102100000_agreed_plans.sql. Way back: supabase/rollback/20270102100000_agreed_plans.down.sql

What it does: gives the plans their names and numbers of workspaces, makes one payment cover the buyer's own workspaces, sets the free start to one workspace, and corrects the plan names in seven Academy sentences. It changes no price, customer, workspace, contact or order.

Without it, version 0.22.0 shows the new names and prices, keeps the old rule (two workspaces, one plan for each) and refuses to open checkout, even if payments are switched on. So the step must come before the first sale, not before the release.

People who own two free workspaces today keep both.
