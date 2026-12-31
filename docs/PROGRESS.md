# Progress record

Updated 31 December 2026. Read this first when work resumes.

- Current stage: 29 December 2026, version 0.20.0-dev: business teaching in all 69 lessons and the pilot video plan. Before it, 0.19.2-dev (live inbox, a clearer message after a refused card, and an exact total on upgrades, all found on the hosted staging site). Before it, 0.19.0-dev: WSM Service Fee, proof of email ownership, and the 12-course Academy, on staging only. Stages 24 to 32 are in docs/final-saas-readiness. The production launch was not done and is not approved
- Completed: Stages 0 to 32, as far as possible without the owner's accounts
- 29 December 2026: all work is on GitHub dev/global-saas. The tests also run on a fresh copy from GitHub. Older branches were compared: nothing in them is needed. feature/wsm-owned-api-contract holds a written API description of the old version, not carried over because it no longer fits
- 29 December 2026, 0.20.2-dev: sign-out without a password, a way back to signing in, and a notice on the test site that no real email is sent (WSM-208 to WSM-210)
- 29 December 2026, 0.20.1-dev: four registration faults corrected (WSM-204 to WSM-207). Real email delivery is still unproven
- 31 December 2026, 0.21.0-dev: Academy catalogue with course pages, search and filters; See it at work; Questions and answers; installable app; packages for Google Play, Apple and search engines in docs/store; TRANSFER-MANIFEST.md and SUPABASE-INTEGRATION.md (WSM-217 to WSM-222). No database step
- 31 December 2026, 0.20.3-dev: phone numbers of all 16 countries, password step after a refresh, student report, account deletion page, Paystack test key on staging (WSM-211 to WSM-216). Full run: 505 passed, 1 failed because it counted ten legal pages and there are now eleven; the test was corrected. The run on the uploaded commit is in the release report, not here
- 29 December 2026: the owner approved the 18 database steps and they are on the live database. This program version is not live
- Earlier full test run: 29 December 2026, 0.20.2-dev: 499 passed, 0 failed, 1 skipped. Before: 0.20.1-dev: 495 passed, 0 failed, 1 skipped. Before: 29 December 2026, 0.20.0-dev: 490 passed, 0 failed, 1 skipped; 0.19.2-dev: 490 passed, 0 failed, 1 skipped; 0.19.1-dev: 489 passed; 0.19.0-dev: 486 passed, 0 failed, 1 skipped (docs/final-saas-readiness/FINAL-TEST-RESULTS.md has the earlier run)
- Failed tests: none
- Known open points: docs/final-saas-readiness/FINAL-DEFECT-REGISTER.md
- Blocked: real Supabase, Render, Paystack, WhatsApp, AI and email; production backup; Windows, Firefox and real phones
- Staging website: live on the free Render service wsm-pro-staging since 28 December 2026. See docs/STAGING_ON_RENDER.md
- Academy videos: 0 of 69. docs/academy/VIDEO-PRODUCTION-REGISTER.md and VIDEO-SCRIPTS.md
- Change prices or orders only through the program: the database refuses to change the price or fee of an order
- Next action: the owner does the 20 steps in docs/final-saas-readiness/STAGE31-OWNER-ACCEPTANCE-TESTING.md. Then the decisions in FINAL-OWNER-APPROVAL-REGISTER.md, in their order

Practical notes:
- Always restore with dev/restore-check.sh. A plain restore gives strangers rights on the tables (WSM-101)
- Look at what the database allows a signed-in person, not only at what the server allows. Three High faults were found that way
- The owner's test package: bash dev/test-site/build.sh <empty folder>. The 20 steps: dev/test-site/acceptance.mjs
- All 17 delivery documents and the pictures are in docs/delivery
- GitHub commits are made through the owner's browser, because the direct GitHub connection is not linked
- Run test files one at a time on a computer with 8 GB of memory or less
- dev/styles.local.css is a private copy of the live stylesheet for screen tests. It is never committed
- Website sales: docs/COMMERCE_REPORT.md and docs/PROPOSED_PRICING.md. Nothing is for sale and no price or rate is set. Next owner step: approve prices and allow a test site with a Paystack test key
