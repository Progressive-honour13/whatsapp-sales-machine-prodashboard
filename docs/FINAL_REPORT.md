# WSM Pro: final development report

27 December 2026. Version 0.13.0-dev on dev/global-saas.

UPDATE: version 0.14.0-dev adds the public website and a tenth database file. See docs/PUBLIC_SITE_REPORT.md. Where the two differ, that report is newer.

## 1. Summary
The development work is finished and tested. **It is not ready to go live yet.** What is left needs you or a real outside service: a production backup, a trial on a test site, finished legal text, and real tests with Paystack, WhatsApp and email. See sections 25 and 26.

## 2. Repository
Progressive-honour13/whatsapp-sales-machine-prodashboard, branch dev/global-saas. Every file was read back from GitHub after committing and matched.

## 3. Stage by stage
- Stage 0, baseline and safety: implemented, tested
- Stage 1, urgent risks: implemented, tested
- Stage 2, billing, limits and roles: implemented, tested, payments simulated
- Stage 3, team and security: implemented, tested
- Stage 4, CRM and sales: implemented, tested
- Stage 5, international: implemented, tested. Longer text stays in English
- Stage 6, WhatsApp and AI: implemented, SIMULATED only
- Stage 7, dashboard, Academy and other pages: implemented, tested
- Stage 8, billing check: tested, payments simulated
- Stage 9, privacy and accounts: implemented, tested. The emailed reset link was simulated
- Stage 10, full testing: done, within the limits in section 8
- Stage 11, final audit: done by the same assistant that wrote the code, so not by an outsider

## 4. Features
- Contacts, opportunities, tasks, products, templates: paging, search, sorting, filters, bulk changes, duplicates and merging, notes, history, import and export
- Orders, stock, quotations, invoices, receipts, a public shop page with an enquiry form that captures leads
- Support tickets, automatic follow-up tasks, notifications, reports, forecast
- WhatsApp inbox per business: assignment, delivery status, opt-out, connection check
- AI drafts: replies, ticket answers, next sales step, written summary
- Academy: 12 written lessons with quizzes and saved progress. No videos
- Team roles, invitations, ownership handover, activity record
- Profile, saved language, time zone and currency, help page, password recovery, exports, deletion

## 5. Corrected defects
60 of 72 are corrected and tested in development, and none are live. Details: docs/CORRECTION_REGISTER.md.

## 6. Outstanding defects
Partly corrected, 4:
- WSM-027: no production backup exists. The procedure is ready
- WSM-035: older database files in the repository need tidying
- WSM-049: AI provider terms are not confirmed
- WSM-053: 13 older test files only search the source and contradict the app

Open, 5, all waiting for your decision or a production step:
- WSM-013: 12 demo products in production
- WSM-052: two older Render apps are still public
- WSM-055: 7 unused keys in Render
- WSM-057 and WSM-061: unused root app.js and billing-pricing.js

Not applicable, 3: WSM-010, WSM-034, WSM-047.

## 7. Automated tests
279 passed, 0 failed, 1 screenshot helper skipped. A further 15 checks with 20 to 40 connections at once passed on real PostgreSQL.

## 8. Evidence and limits
Run `npm test` to repeat the tests. Limits:
- Paystack, WhatsApp, AI and email were simulated. No real provider was contacted
- Browsers: Chrome in full, WebKit (the engine inside Safari) for the main pages. Not tested: Firefox, real phones, screen readers
- Speed was measured on a test computer, not on Render or Supabase
- The screen-size tests need a local copy of the live stylesheet and are skipped without it
- An earlier report said 15 connection checks when there were 14. There are now 15

## 9. Database files, in order
1. 20261227100000_workspace_billing
2. 20261227110000_plan_limits_and_ai_usage
3. 20261227120000_roles_and_team
4. 20261228100000_crm_core
5. 20261228110000_operations
6. 20261228120000_whatsapp_inbox
7. 20261228130000_account_and_academy
8. 20261228140000_read_speed
9. 20261228150000_bulk_capture_assignment

Undoing all nine returns exactly today's production structure (tested). Today's live server ran on the upgraded database: 16 everyday actions, all worked.

## 10. Security
- 76 protected server addresses were each tried without sign-in, with a forged token and from another company. All held
- All tables have row security. Visitors have no rights on any table or function
- Paystack and WhatsApp notices need a valid signature. WhatsApp tokens are encrypted and never shown
- Text that tries to run as code is shown as text on every page
- Dangerous actions need the password again
- Known flaws in installed packages: 0
- Still needed: an outside security review

## 11. Separation between businesses
Tested in the database, the server and the pages with people in several workspaces: reading, changing, linking, bulk changes, search, exports and guessed record IDs. No leak was found.

## 12. Billing
Monthly and annual plans, early renewal, expiry, upgrades with credit, scheduled downgrades, full and partial refunds, disputes, repeated notices and wrong amounts are covered. A separate check followed 40 simulated customers through random purchases and refunds, and none received more than they paid for. Checkout is closed. Prices are in naira only, and the page says so.

## 13. WhatsApp
SIMULATED. Incoming messages used to be discarded and are now saved. A real number, Meta's approval and one real conversation are still needed.

## 14. AI
SIMULATED. Monthly limits per workspace are 10, 100, 500, 2,000 and 10,000, enforced in the database even when many people press at once. Ticket replies and next steps leave out the customer's name and phone. A conversation draft does send recent message text.

## 15. CRM
The 300-record limit is gone. Tested on the pages with 1,250 contacts and in the database with 100,000.

## 16. Academy and dashboard
All 34 menu pages open and work, and no placeholder page remains. Every button in the code has a handler.

## 17. International use
Languages: English, French, Spanish, German, Portuguese and Arabic for menus, titles, buttons and labels. No native speaker has checked them. Times were tested in six zones, on both sides of daylight-saving changes.

## 18. Screen sizes
Every page fits at 1366, 820, 375 and 320 pixels. Nine main pages were also checked in Arabic with the dark look.

## 19. Speed with 100,000 contacts
First page 28 ms, dashboard 0.7 s, search everything 1.0 s, last page 0.7 s. The free Render plan still sleeps and wakes slowly.

## 20. Commits
- Stages 0 and 1: 28 commits, 08df9f7 to 4943a23
- Stage 2: 45 commits, 1b773a1 to c10191a
- Stages 3 to 11: ef5deeb, 79a3def, 7697d13, 39fb5a7, a69de40, 4e0d7ea, 150b3a2, 1487905
- This mandate: af5f402, 71e26dc, aeda29f, b9b4f81, 2358830, 32b840d, cd091ce, then the commit holding this report

## 21 to 24. Confirmations
Checked on 27 December 2026:
- Main: not modified. Latest commit is still 9ebf16d, from 21 November
- Production Supabase: not modified. It still has 15 tables, 8 functions and 43 access rules, and none of the new tables
- Production migrations: none applied
- Render: not deployed. The live app reports 0.9.49
- Pull request #2 is still a draft and unmerged. Nothing was bought

## 25. Needs you or outside access
1. Production backup, and proof that it restores
2. A separate test site
3. Business name, contact, country and retention periods in the terms and privacy text
4. One real Paystack test purchase, refund and dispute
5. Meta approval and a real WhatsApp number
6. Your site address allowed in Supabase for reset links, and one real reset email
7. Confirmation of the AI provider's terms
8. Decisions on the demo products, older Render apps, unused keys and unused files

## 26. Recommendation
Do not release yet. Do items 1 to 3 and 6, then release with checkout and WhatsApp closed. Open checkout after item 4 and WhatsApp after item 5.

Release steps, each needing your approval:
1. Back up (docs/BACKUP_AND_MIGRATION_RUNBOOK.md, parts 1 and 2)
2. Confirm production still matches the baseline, then run the nine files in order. Stop at the first error
3. In Render, set WSM_PLATFORM_ADMIN_USER_IDS. Leave the checkout and WhatsApp switches empty
4. Open a new pull request from dev/global-saas to main, review and merge it. Render deploys by itself. Do not use pull request #2
5. Check /api/health, sign in, add and delete a test contact, reset a password, and sign in as a non-owner
6. If anything is wrong, roll Render back. The old version works on the new database
