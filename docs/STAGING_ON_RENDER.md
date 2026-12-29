# Staging website on Render

Updated 28 December 2026. This is a private copy of WSM Pro for trying in a browser. It is separate from the live website and the live database.

## What it is

- One new free Render web service, named wsm-pro-staging. The settings are in render.yaml
- The complete program: the public website, the customer dashboard, the administration, every style, font and logo
- Its own PostgreSQL database inside the service, made while Render builds it, with invented people and records
- Simulated Paystack, WhatsApp, AI and email. No money moves and nothing is sent. This does not prove that the real services work
- Closed to the public by an access code, and hidden from search engines

It refuses to start if a real Supabase, Paystack, Meta or mail key is added to its settings. This is on purpose.

## Settings

| Setting | Value |
|---|---|
| Repository | Progressive-honour13/whatsapp-sales-machine-prodashboard |
| Branch | dev/global-saas |
| Root directory | empty, the program is at the top of the repository |
| Runtime | Node |
| Build command | npm ci --include=dev && npm run staging:prepare |
| Start command | npm run staging:start |
| Health check | /api/health |
| Plan | Free |
| Automatic deploys | Off |
| NODE_VERSION | 22.24.0 |
| STAGING_ACCESS_CODE | a random text of 16 characters or more, made by Render |

Render supplies PORT and RENDER_EXTERNAL_URL. The service listens on 0.0.0.0 at that port.

## What is new in 0.20.0-dev

- Each of the 69 Academy lessons teaches a business idea, gives an invented example, shows key messages and names its sources. Owners can edit all of it
- The filming brief follows the new standard: Daniel full screen, or the real program with Daniel in a round window

## What is new in 0.19.2-dev

- An upgrade charges exactly the total on the customer's screen. Before, the credit for unused time kept shrinking while they read it, and a difference of up to 100 naira was accepted (WSM-203)

## What is new in 0.19.1-dev

- An open inbox looks for new messages every 8 seconds. Before, a new customer message appeared only after the page was opened again (WSM-201)
- A refused card is explained: nothing has changed, try again, or contact support if money left the account (WSM-202)

## What is new in 0.19.0-dev

- WSM Service Fee of 20 percent on every plan and purchase paid online. The administrator can change it under Commercial settings
- Every account must confirm its own email address. Links have a time limit and work once. The test mailbox has a button that makes a link too old
- The Academy has 12 courses and 69 written lessons. No video exists yet, and the pages say so
- Student progress is saved in the staging database, so it is lost whenever the free service sleeps or restarts

## Opening it

1. In Render, open wsm-pro-staging, then Environment. Show STAGING_ACCESS_CODE and copy it
2. Open the service address and enter the code
3. The start page lists the test accounts, their passwords and the test mailbox

To shut everybody out, change the code in Render. The test passwords change with it.

## Limits of the free plan

- The site sleeps after 15 minutes without visitors. The next visit takes about a minute or more
- New records are erased at every sleep, restart or deployment. The site then returns to its first state
- All free services in one Render workspace share 750 hours a month
- 512 MB of memory and a tenth of a processor. Pages are slower than on a paid server. Speed measured there says nothing about the final site

## Later: staging with a real Supabase project

This is the closer rehearsal. It needs a separate, empty Supabase project. The free plan allows two active projects, and both places are used today.

1. Make the project. Never use the live one
2. Put in the baseline and then the 18 migrations in the order of dev/db.mjs
3. Make another Render service with the build command npm ci and the start command npm start
4. Add SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and APP_ORIGIN in Render, never in GitHub. The other settings are in PRODUCTION_CONFIGURATION.md
