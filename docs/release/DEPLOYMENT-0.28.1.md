# Release package: version 0.28.1

Prepared on 2 January 2027. **Not carried out.** It needs the owner's separate, written approval.

- Commit: 1068ddd1e89486c9dc96527f3f27918dbacf5a70
- Replaces the package for 0.26.3 (commit 5e1c149). New since 0.27.3: the schedule and countdown of Lifetime PRO, an email for an address that is already registered, corrections of the contact form, and short films that no longer count as lessons. New since 0.26.3: 69 short overview films for the Academy, the AI sales assistant with eight jobs on a free service, reading aloud, shorter emails. Also: Lifetime PRO priced by payment history, emails in the WSM PRO design. See docs/PRICING.md and docs/release/email-templates
- Destination: the existing Render service whatsapp-sales-machine-prodashboard. No new service
- Database: no step is needed for the release. Step 19 (plans), step 20 (devices and security records), step 21 (approved prices), step 22 (Lifetime PRO by payment history), step 23 (its schedule) and step 24 (email for a known address) are separate, see below. Payments: closed. GitHub main: not touched
- Staging keeps running until the live service has passed every check below

## What the live service looks like now (read on 31 December)

- Version 0.9.49, commit 9ebf16d from main. The owner deployed it again at 14:46
- Region Singapore, free plan, build command "npm install", start command "npm start"
- Branch main, automatic deployment on, no health check

## Settings: live service compared with version 0.28.1

Names only. No value was read.

Used by 0.28.1 and present: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, APP_ORIGIN, NODE_ENV, PAYSTACK_SECRET_KEY, META_APP_SECRET, WHATSAPP_VERIFY_TOKEN, AI_PRIMARY_PROVIDER, DEEPSEEK_API_KEY, DEEPSEEK_MODEL, LLM7_ENABLED, LLM7_API_KEY, LLM7_BASE_URL, LLM7_MODEL, ELEVENLABS_API_KEY, TINYFISH_API_KEY

AI drafts on the live service stop until CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN are there: LLM7 does not start by itself any more, and it asks for a paid balance anyway

Academy films: after the release, press Add the prepared films once under Administration, Courses

To add: WSM_PLATFORM_ADMIN_USER_IDS, the owner's user ID. Without it, /admin opens for nobody

To check: APP_ORIGIN must be https://whatsapp-sales-machine-prodashboard.onrender.com and NODE_ENV must be production

Leave out, so that these stay closed: WSM_CHECKOUT_ENABLED (payments), WSM_WHATSAPP_SENDING_ENABLED, WSM_ADS_ENABLED, WSM_SITE_INDEXING. Never set WSM_TEST_MODE on the live service

Optional, only with the owner's approval: MAIL_RELAY_URL and WSM_HMAC_SECRET send invitations and plan notices through the owner's Gmail account, see docs/EMAIL-RELAY.md. The address of the live website must first be added to SITES in the script. Registration emails do not use them on the live service: those come from Supabase

Needed later only: WSM_CHANNEL_KEY, RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO, RESEND_WEBHOOK_SECRET, GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION, WSM_ANDROID_PACKAGE, WSM_ANDROID_SHA256, WSM_APPLE_APP_ID

Used only by the old version, keep until the release is proven: WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID

Not used by either: API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID

AI drafts, voice and web search use the owner's own accounts at outside companies. Their use can cost money there. Each plan has a monthly limit

## Nothing from the test site is needed

Checked on 1 January 2027 with a copy of the program without the folders dev, tests and docs, installed the way the live service does it (npm install in production mode, 80 packages, then server.js):

- The whole test suite and all 126 public addresses ran against that copy
- The program contains no address of the test site and no test account. The test desk, the simulated payment page and the owner's code live in the folder dev, which "npm start" never opens
- Addresses saved from the old version (/signin, /dashboard, /signup, /privacy and others) lead to the right page

## Sign-in settings in Supabase (read on 1 January 2027, not changed)

- Site address: the live service. Allowed return addresses: the live service, with and without /app. These are the only two that 0.26.3 uses
- New sign-ups: on. Confirm email: on. Sign-in without an account: off
- Own email sender (SMTP): **off**. Until it is on, new customers cannot be sent a confirmation link. The page then says that the email could not be sent

## Step 1: fresh backup, 5 minutes, on the day of the release

1. Save the two files "WSM Pro backup check.html" and "WSM Pro backup query.sql" on your computer. The check page works without the internet, so you can switch Wi-Fi off before step 5
2. In Supabase, open whatsapp-sales-machine-prodashboard, SQL Editor, a new query. Paste the whole of "WSM Pro backup query.sql" and press Run. It only reads
3. If Supabase shows any warning, stop and do not confirm. This query needs none
4. Press Export, Download CSV
5. Open the check page by double-clicking it and choose the CSV file. Wait for FINISHED. It restores all 85 tables inside the browser and compares every record
6. Copy the file to a USB drive. It holds customer data. Never send it to anyone

Not in the file: passwords, sign-in tokens and WhatsApp access tokens. After a complete loss, people would choose a new password by email.

## Step 2: release

1. In Render, Environment: add WSM_PLATFORM_ADMIN_USER_IDS and check the two values above. Choose "Save only", not a deployment
2. Manual Deploy, "Deploy a specific commit", paste the commit above. This turns automatic deployment off, which is right
3. Wait for Live. /api/health must show 0.26.3-dev

**Never press "Deploy latest commit" on this service.** It builds main and brings the old version back.

Permanent solution, a separate decision: change the service's branch from main to dev/global-saas, with automatic deployment off.

## Step 3: checks straight after, about 15 minutes

- [ ] /api/health shows 0.26.3-dev
- [ ] Home, Pricing, Academy, Questions, Privacy and Terms open. robots.txt is text
- [ ] The owner signs in. All workspaces are there, with the same number of contacts, products and tasks as before
- [ ] In a new workspace called "WSM check": add one contact, one sale, one task. Finish the first Academy module
- [ ] Refresh: all is there. Sign out and in: all is there
- [ ] Render, Manual Deploy, "Restart service". Sign in: all is there
- [ ] Forgot password with the owner's address: the email arrives, the page asks for a new password, the new one works
- [ ] /register shows "Already have an account? Sign in". No page asks for a code
- [ ] Sign in with email and password only: no box to tick. A wrong password gives a red sentence under the button
- [ ] /pricing: Monthly and Annual show different prices and workspaces
- [ ] The plans page says that purchases are closed
- [ ] /admin opens for the owner and for nobody else. System health shows no error
- [ ] After signing out, the sign-in form holds no address and no password
- [ ] Delete the workspace "WSM check"
- [ ] The Render log shows no repeated error for 30 minutes

- [ ] /signin, /dashboard and /privacy lead to the right page. No page mentions a test site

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

Without it, version 0.28.1 shows the new names and prices, keeps the old rule (two workspaces, one plan for each) and refuses to open checkout, even if payments are switched on. So the step must come before the first sale, not before the release.

People who own two free workspaces today keep both.

## Database step 20: devices and security records. Separate approval

File: supabase/migrations/20270103100000_sessions_and_security.sql. Way back: supabase/rollback/20270103100000_sessions_and_security.down.sql

What it does: adds three new, empty tables and seven functions that only the server may use. It keeps who is online, devices, network addresses, sign-ins and failed tries for 90 days. It changes no existing table or record.

Without it, version 0.28.1 works. The list of devices and the two security pages for the administrator stay empty and say so.

Going back removes the collected security records and nothing else.

## Database step 21: the approved prices. Separate approval

File: supabase/migrations/20270104100000_approved_prices.sql. Way back: supabase/rollback/20270104100000_approved_prices.down.sql. It comes after step 19.

What it does: sets Lifetime PRO to 1,000,000 naira without an end date. Deletes the change to 1,500,000 that is planned in the live database for 7 January 2027, 18:19 Nigerian time. Sets the WSM Service Fee on plans and Lifetime PRO to 0. It changes no customer, order or subscription.

Without it, Lifetime PRO is not on sale, and from 7 January the live database holds the regular price. Payments are closed, so nobody is charged wrongly. The step must come before the first sale.

## Database step 22: Lifetime PRO by payment history. Separate approval

File: supabase/migrations/20270105100000_lifetime_price_by_payment_history.sql. Way back: supabase/rollback/20270105100000_lifetime_price_by_payment_history.down.sql. It comes after step 21.

What it does: 1,000,000 naira for customers without a verified payment for a monthly or annual plan, 1,500,000 after one. Ends the credit of unused days towards Lifetime PRO. Adds two empty columns and three functions that only the server may use. It changes no customer, order or subscription.

Without it, Lifetime PRO is not on sale.

## Database step 23: the schedule of Lifetime PRO. Separate approval

File: supabase/migrations/20270106100000_lifetime_introductory_offers.sql. Way back: supabase/rollback/20270106100000_lifetime_introductory_offers.down.sql. It comes after step 22.

What it does: 1,000,000 naira until 7 January 2027, 18:19 Nigerian time. 1,200,000 until 7 March 2027, 18:19. Then 1,500,000 with no end. Customers with a verified payment for a plan pay 1,500,000 at all times. An old checkout paid at the end of an offer or later opens nothing and waits for a refund. It changes no customer, order or subscription.

Without it, Lifetime PRO is not on sale in this version.

## Database step 24: an email for an address that is already registered. Separate approval

File: supabase/migrations/20270107100000_account_known_mail.sql. Way back: supabase/rollback/20270107100000_account_known_mail.down.sql. It can run at any time after step 18.

What it does: adds one kind of email and one function for the server. Without it, everything works as before, and such a person gets no email. It also needs an email service on the live server.

## Steps 19, 21, 22, 23 and 24: the exact approval that is needed

Rehearsed on 2 January 2027 on a private copy that stands like the live database (18 steps, customers, plans and payments), tests stage57 and stage58. No order, subscription, workspace, member, contact or payment changed. The way back gives the earlier state. A step that fails leaves nothing behind, and no step can run twice.

1. Make a fresh backup and check it, docs/BACKUP_AND_MIGRATION_RUNBOOK.md
2. Run 19, 21, 22, 23 and 24 in this order, each as one file in the SQL editor of the project vndfyhnhkntyvnnyarpp
3. Check: select amount_kobo, subscriber_kobo, valid_from, valid_until from wsm_plan_prices where code='lifetime_pro' order by valid_from. Right are three rows: 100000000, 120000000 and 150000000, with the ends 2027-01-07 17:19 and 2027-03-07 17:19 UTC and the last one without an end
4. Way back: the files with the same names in supabase/rollback, 24 first, then 23, 22, 21, 19

If nothing is done, the live database raises the price to 1,500,000 naira for everybody on 7 January 2027 at 18:19, and not to 1,200,000. Payments are closed there, so nobody is charged. The steps can also run after that day. The old program 0.9.49 does not know the new prices: the program must be released together with the steps.

The words that are needed: "I approve database steps 19, 21, 22, 23 and 24 and the release of version 0.28.1 on the live site." Without them nothing is done.
