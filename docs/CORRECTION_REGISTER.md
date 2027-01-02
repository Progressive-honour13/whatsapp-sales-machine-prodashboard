# WSM Pro: Correction Register

Updated: 28 December 2026, after Stage 17
Totals: 83 issues
- Corrected in development, tested, NOT live: 71
- Partly corrected in development: 4
- Not applicable, with justification: 3
- Open: 5 (all wait for an owner decision or a production step)

NOTHING IS LIVE. Production still has every original fault. No item is "corrected and verified" until it is released, checked in production and independently reviewed.

Tests: 372 run, 372 passed, 1 screenshot helper skipped. They cover the server, the database rules, billing (including a separate audit that follows the money), customer isolation, every page in Chrome, all pages at four screen sizes, and the main pages in WebKit, the engine inside Safari. A final audit reads the code itself: 76 protected server addresses, every button and every menu link.
Also on a real PostgreSQL server: 29 checks with 15 to 40 connections at once, all passed; speed with 100,000 contacts; and a backup restored with all 75 tables matching.

# Limits of this evidence
- Paystack, sign-in, WhatsApp and AI were simulated. No real provider was contacted, in test mode or otherwise
- Message formats follow Paystack's published documentation. A real test-mode purchase, refund and dispute are still needed
- Test databases: PostgreSQL 17.5 (main suite) and 16.16 (parallel checks, backup rehearsal). Production: 17.12
- Browsers tested: Chrome and WebKitGTK. Not tested: Firefox, real iPhones and Android phones, screen readers
- Page layout was checked with a copy of the live stylesheet that is 9 blank characters short of the original
- Translations were written by Claude and have not been read by native speakers. They cover menus, titles, buttons, labels and statuses, not longer text
- Speed was measured on a test computer, not on Render or Supabase
- The review was done by the same assistant that wrote the code. An outside security review has not been done

---

# CRITICAL

### WSM-001: Billing tables do not exist in production
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Every plan check fails with error 503. The live database has the payment activation function but not wsm_billing_subscriptions or wsm_payment_transactions.
- Cause: Only part of the billing SQL was applied: the function without its tables.
- Correction needed: One corrected billing migration, tested first on a development database.
- Evidence: Live table list (15 tables) and function list; local test 1: activation fails, table does not exist
- Confidence: Confirmed on live system
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql; server.js
- WHAT CHANGED AND WHY: New billing tables, tested on a copy of production. The old activation function is removed.
- TEST: stage2-migrations, stage2-billing-db, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-002: Naira prices are displayed as US dollars
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: ₦7,500 shows as $7,500.00 when the display currency is USD.
- Cause: Plan prices are formatted without a currency, so the display preference is used (public/app.js lines 282, 292, 298).
- Correction needed: Format every plan price as NGN. Never relabel an amount.
- Evidence: Source lines; live Plans page
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: Every plan price now states NGN; the page says so.
- TEST: tests/dev/stage1-ui.test.js
- RESULT: Pass. Same test fails on old code
- STILL NEEDED: Release approval

### WSM-004: Checkout can take money that cannot be activated
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The checkout route needs only the Paystack and Supabase keys. It never checks that billing tables exist.
- Cause: Missing readiness check in /api/billing/initialize.
- Correction needed: Refuse checkout until the billing tables pass a health check.
- Evidence: server.js; live configuration flags; local test 1. No live payment was attempted
- Confidence: Confirmed in source
- FILES CHANGED: server.js
- WHAT CHANGED AND WHY: Checkout now also needs the new orders, periods and usage tables to be healthy.
- TEST: stage1, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release; then switch checkout on

### WSM-024: Any registered user can send from your WhatsApp number
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: One company-wide WhatsApp number serves all accounts. A user can add a contact, mark it opted-in and send. No plan check, no limit.
- Cause: The route checks sign-in and the consent label only.
- Correction needed: Turn off now; then let each workspace connect its own number, on paid plans.
- Evidence: server.js /api/integrations/whatsapp/send; live flag shows WhatsApp configured. No message was sent
- Confidence: Confirmed in source
- FILES CHANGED: server.js, public/app.js
- WHAT CHANGED AND WHY: Off by default. If switched on: approved workspace, permitted role, Growth plan, recorded consent and a rate limit are all needed.
- TEST: tests/dev/stage1.test.js; tests/dev/stage1-ui.test.js
- RESULT: Pass, 6 cases: 0 unauthorised messages. Fails on old code
- STILL NEEDED: Workspace-owned numbers (Stage 6)

### WSM-027: Production has no backups
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Supabase states: Free Plan does not include project backups.
- Cause: Free plan.
- Correction needed: Free manual export before any change, tested by restoring it.
- Evidence: Supabase Backups page
- Confidence: Confirmed on live system
- FILES CHANGED: dev/backup.sh; dev/restore-check.sh; docs/BACKUP_AND_MIGRATION_RUNBOOK.md
- WHAT CHANGED AND WHY: Step-by-step backup and restore procedure that keeps your password out of chat.
- TEST: Rehearsed on PostgreSQL 16 with made-up data, including the new tables
- RESULT: Restore verified
- STILL NEEDED: YOU must run it on production. No production backup exists yet

### WSM-028: Billing files would break Lifetime sales if applied in filename order
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The older plan file runs last and removes Lifetime PRO. A ₦1,000,000 payment would then fail to activate. An earlier file also changes a table before it exists.
- Cause: Filenames sort in the wrong order and several share one version number.
- Correction needed: Replace with one correctly ordered migration.
- Evidence: Local tests 7 and 9: "Unsupported billing product"
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations; supabase/rollback; dev/db.mjs
- WHAT CHANGED AND WHY: Old billing files removed from the branch. Three new files with unique versions, a fixed order and tested rollbacks.
- TEST: stage2-migrations
- RESULT: Pass. Rollback returns exactly the production structure
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-029: Plan changes give the wrong access
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: (a) A Lifetime customer who buys Basic Monthly loses Lifetime and keeps 31 days. (b) Basic Annual plus one Enterprise Monthly gives 13 months of Enterprise for ₦135,000. (c) Enterprise Annual plus Basic Monthly drops the customer to Basic for 13 months.
- Cause: Each purchase overwrites the plan and extends the old expiry date.
- Correction needed: Block pointless purchases, protect Lifetime, and credit unused value on upgrades.
- Evidence: Local tests 3, 4 and 5
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql
- WHAT CHANGED AND WHY: Access is now a list of paid periods. Better plans are never replaced. Unused time is credited on an upgrade. Downgrades wait.
- TEST: stage2-billing-db, stage2-server, stage2-ui
- RESULT: Pass, including both original examples and 60 random purchases
- STILL NEEDED: Your approval to back up and migrate production, then release

---

# HIGH

### WSM-003: Old backend file is publicly downloadable
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: /server.js serves a v0.8.2 backend copy to anyone.
- Cause: The file was uploaded to public/.
- Correction needed: Delete public/server.js and return 404 for unknown files.
- Evidence: Full file read. It contains NO key values, only variable names, so this file alone does not require key rotation
- Confidence: Confirmed in source
- FILES CHANGED: server.js; delete public/server.js
- WHAT CHANGED AND WHY: Server and project files are refused even if copied into public. Missing files return 404.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass, 9 addresses. Fails on old code
- STILL NEEDED: public/server.js must be deleted when the branch is pushed

### WSM-005: A failed plan check is treated as "not paid"
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Any error sends the user to Plans with "Purchase the plan". The server also treats a database error as the Free plan.
- Cause: currentPaidTier() returns 0 on error (browser); activePlanFor() ignores errors (server).
- Correction needed: Separate "unknown" from "Free" in both places, with a retry.
- Evidence: app.js line 340; server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js; public/app.js
- WHAT CHANGED AND WHY: Now applies to workspace plans. The database, not the server, refuses records over the limit.
- TEST: stage1, stage1-ui, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-006: Owner administration needs the Enterprise plan
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Owners are asked to buy Enterprise.
- Cause: "admin" is in the paid-page list at tier 4.
- Correction needed: Control it by role, checked on the server.
- Evidence: app.js line 340
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: Access is by owner or admin role.
- TEST: tests/dev/stage1-ui.test.js
- RESULT: Pass. Fails on old code
- STILL NEEDED: The page itself is still a placeholder (WSM-008)

### WSM-007: Pages show the previous screen while loading
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The page title changes, but the old page stays until a slow check ends.
- Cause: Page content is built only after server calls finish, with no guard against late responses.
- Correction needed: Show a loading state at once and ignore out-of-date responses.
- Evidence: Live walk-through; app.js line 337
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: A page shows "Loading" at once under its own title, and a slow answer can no longer replace a newer page.
- TEST: stage3-9-ui, stage10-journey
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-008: Nine pages are placeholders
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: UI ONLY: BACKEND NOT IMPLEMENTED
- Existing: Getting started, Customer support, Task notifications, Orders, Inventory, E-commerce, Documents, Multiple workspaces, Security.
- Cause: Generic template page with no data behind it.
- Correction needed: Build in priority order; hide the rest until working.
- Evidence: Live app; no matching server routes
- Confidence: Confirmed in source
- FILES CHANGED: public/workspace.js, lib/features.js, supabase/migrations/20261228110000_operations.sql
- WHAT CHANGED AND WHY: Orders, inventory, documents, shop, support, notifications, automation, security, onboarding, workspaces, admin and insights are working pages with their own storage and rules.
- TEST: stage3-9-ui, stage4-7-db, stage4-9-server
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-009: Paid features are open to everyone
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: AI drafting, web search and WhatsApp sending have no plan check, although the status page reports them as paid.
- Cause: requirePlan() is used only for voice generation.
- Correction needed: Apply the owner decisions of 26 December (see plan).
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js
- WHAT CHANGED AND WHY: Web search, voice and WhatsApp sending check the plan of the workspace being used.
- TEST: stage1, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-010: Security pull request #2 is not merged
- Correction status: NOT APPLICABLE, WITH JUSTIFICATION
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: 30 files, 73 commits, still a draft, with a conflict in public/app.js.
- Cause: Never completed.
- Correction needed: None. Its purpose is now covered by the development branch. Do NOT merge it (see WSM-046 and WSM-047). Close it when you are ready.
- Evidence: Pull request page and its role SQL. The other 29 files were not read line by line
- Confidence: Confirmed in source

### WSM-011: Wallet is reachable in the live app
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: REQUIRES OWNER APPROVAL
- Existing: No menu link, but the page opens by address and all six wallet routes are active for signed-in users.
- Cause: Added as a foundation without an off switch.
- Correction needed: Remove the page and make every wallet route refuse. Owner approved on 26 December.
- Evidence: app.js; server.js. Wallet tables are absent from the live database, so transfers should currently fail
- Confidence: Confirmed in source
- FILES CHANGED: server.js, public/app.js
- WHAT CHANGED AND WHY: All wallet routes refuse, the page is gone and no setting reopens it. A stray payment is logged for refund, never credited.
- TEST: tests/dev/stage1.test.js; tests/dev/stage1-ui.test.js
- RESULT: Pass, 6 routes. Fails on old code
- STILL NEEDED: Legal clearance before any return

### WSM-025: Unlimited use of your AI, search and test keys
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Any account can call AI drafting, AI test and web search without limit.
- Cause: No usage counting.
- Correction needed: Monthly allowances per plan, counted in the database.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227110000_plan_limits_and_ai_usage.sql; server.js; public/app.js
- WHAT CHANGED AND WHY: Monthly AI drafts per workspace: 10, 100, 500, 2,000, 10,000. Counted before the AI is called; failed drafts are given back.
- TEST: stage2-access, stage2-server, stage2-ui, dev/concurrency.sh
- RESULT: Pass, including 40 requests at once
- STILL NEEDED: Your approval to back up and migrate production, then release. Web search has a per-minute limit but no monthly allowance

### WSM-026: No rate limiting anywhere
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Unlimited requests to every route, including invitation codes and payment checks.
- Cause: Never added.
- Correction needed: Limits per user and per address.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js, lib/rate-limit.js
- WHAT CHANGED AND WHY: Limits by user and by address on general, AI, search, WhatsApp, billing, invitation and workspace requests.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass. Fails on old code
- STILL NEEDED: Counters are in memory: right for one server, reset on restart

### WSM-031: Team roles are not enforced
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: An Auditor can delete every contact.
- Cause: Database rules check membership only.
- Correction needed: Role rules in both the server and database.
- Evidence: Repeated on the exact production structure
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql; server.js
- WHAT CHANGED AND WHY: The database enforces read, add, change and delete for all 10 roles on 9 record types, plus team notes.
- TEST: stage2-access, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release. Please confirm the role list suits you

### WSM-032: Owners cannot see their team or assign tasks
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The member list returns only yourself, so assigning to a colleague is refused.
- Cause: The database rule shows each person only their own membership.
- Correction needed: Let members see colleagues in the same workspace.
- Evidence: Repeated on the exact production structure
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql; server.js; public/app.js
- WHAT CHANGED AND WHY: Members see their own team. Emails are shown to owners and administrators only.
- TEST: stage2-access, stage2-server, stage2-ui
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-034: Team notes can be moved into another customer's workspace
- Correction status: NOT APPLICABLE, WITH JUSTIFICATION
- Original finding: NOT APPLICABLE
- Existing: Not possible in production: a database guard blocks it.
- Cause: The guard existed only in production, not in the repository.
- Correction needed: None in production. The guard is now in the captured baseline.
- Evidence: Live function definitions; test on the exact production structure
- Confidence: Confirmed by local test

### WSM-035: Production database and repository do not match
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Production has 4 functions and 1 recorded migration that main does not contain, and lacks 7 tables that it does.
- Cause: SQL was run by hand.
- Correction needed: Export the live schema and make it the baseline.
- Evidence: Live table, function and migration lists
- Confidence: Confirmed on live system
- FILES CHANGED: supabase/baseline; supabase/migrations
- WHAT CHANGED AND WHY: The repository now starts from the real production structure.
- TEST: production-parity
- RESULT: Pass, 8 of 8
- STILL NEEDED: Older SQL files elsewhere in the repository still need tidying

### WSM-036: Password reset cannot be completed
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: PARTIALLY IMPLEMENTED
- Existing: The reset email is sent, but the app has no screen for setting a new password.
- Cause: No recovery handling exists in the code.
- Correction needed: Add the new-password screen.
- Evidence: Search of the full live app.js: 1 reset request, 0 recovery handlers
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The emailed link opens a "choose a new password" step before anything else, then signs out other devices. Expired links are explained.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval; the redirect address must be allowed in Supabase and one real email tested

### WSM-041: Incoming WhatsApp messages are discarded
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: PARTIALLY IMPLEMENTED
- Existing: Replies, opt-outs and delivery reports are received, counted and dropped.
- Cause: Storage not built.
- Correction needed: Save to conversations and act on opt-outs.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js, lib/features.js, 20261228120000_whatsapp_inbox.sql
- WHAT CHANGED AND WHY: Messages are saved to the right workspace, shown in an Inbox, answered within WhatsApp rules, and tracked. STOP is respected. Each workspace connects its own number.
- TEST: stage3-9-ui, stage4-9-server, dev/concurrency.sh
- RESULT: Pass
- STILL NEEDED: Release approval; Meta approval, a real number and one real conversation

### WSM-045: Only the newest 300 records are used
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Lists, search and totals stop at 300, while Basic sells 1,000 contacts.
- Cause: Fixed limit, no paging.
- Correction needed: Paging, server search and database totals.
- Evidence: app.js line 158
- Confidence: Confirmed in source
- FILES CHANGED: 20261228100000_crm_core.sql, public/workspace.js, lib/features.js
- WHAT CHANGED AND WHY: Lists are paged, searched, filtered and counted by the database. Every record can be reached.
- TEST: stage3-9-ui (1,250 contacts), dev/performance.sh (100,000)
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-046: Pull request #2 would silently overwrite customer data
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Changing one field would reset stage, value, currency and consent to defaults.
- Cause: It upgrades the validation library to a version that fills in defaults on partial edits.
- Correction needed: Fix the edit rules before any upgrade.
- Evidence: Local test: editing only a name returned stage new_lead, value 0, NGN, consent unknown
- Confidence: Confirmed by local test
- FILES CHANGED: server.js, package.json
- WHAT CHANGED AND WHY: Only the fields sent are changed, so the library upgrade is safe.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass: 4 other fields unchanged
- STILL NEEDED: Pull request #2 itself still has the fault

### WSM-047: Pull request #2 would lock staff out of the team space
- Correction status: NOT APPLICABLE, WITH JUSTIFICATION
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Sales, support, finance, educators and department heads could not read team posts.
- Cause: The rule compares a table name with a role name.
- Correction needed: Correct the rule.
- Evidence: Local test of the copied rule for sales: denied
- Confidence: Confirmed by local test
- Justification: Pull request #2 will not be merged. The development branch keeps the team space open to staff.

### WSM-051: The server cannot save incoming messages or audit records
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The database refuses writes that are not made by a signed-in user, so the server itself is refused.
- Cause: The workspace trigger demands a signed-in user on 10 tables, including messages and audit_events.
- Correction needed: Allow the trusted server role, with its own checks.
- Evidence: Test on the exact production structure
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql
- WHAT CHANGED AND WHY: The server may now save messages and activity records. Billing and team changes are recorded.
- TEST: stage2-access
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-054: Known security flaw in the validation library
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: zod below 4.6.6 can exhaust memory on oversized input (GHSA-mrhx-c7xc-m3w5).
- Cause: Out-of-date dependency.
- Correction needed: Upgrade, with protection for partial edits.
- Evidence: npm audit
- Confidence: Confirmed in source
- FILES CHANGED: package.json, server.js
- WHAT CHANGED AND WHY: Library upgraded to a safe version.
- TEST: npm audit; tests/dev/stage1.test.js
- RESULT: Pass: 0 known vulnerabilities
- STILL NEEDED: Release approval

---

# MEDIUM

### WSM-012: Duplicate contacts are accepted
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: NOT IMPLEMENTED
- Existing: Two contacts share one number.
- Cause: No check, and phone numbers are stored in any format.
- Correction needed: Convert to international format, warn, and offer a merge.
- Evidence: Live app; server.js; schema.sql
- Confidence: Confirmed in source
- FILES CHANGED: public/workspace.js, lib/features.js, 20261228100000_crm_core.sql
- WHAT CHANGED AND WHY: Numbers are compared in international form. A match is shown before saving, imports skip matches, and existing duplicates can be merged with their history.
- TEST: stage3-9-ui, stage4-7-db
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-013: Demo products were added three times
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: 12 demo rows: 4 products x 3, all created within 9 seconds on 31 October.
- Cause: The button checks for existing samples, but likely against a list that had not refreshed yet, so quick repeated presses each added a set.
- Correction needed: Add samples once only; removal plan is in the implementation plan.
- Evidence: Live products table
- Confidence: Confirmed on live system

### WSM-014: Totals mix currencies
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The dashboard adds all opportunity values and labels the sum NGN. Reports labels it with the display currency.
- Cause: No currency on opportunities; amounts are summed directly.
- Correction needed: Add a currency to opportunities and total each currency separately.
- Evidence: app.js lines 166, 187, 244
- Confidence: Confirmed in source
- FILES CHANGED: 20261228100000_crm_core.sql, public/workspace.js
- WHAT CHANGED AND WHY: Opportunities now have their own currency. Every total is per currency.
- TEST: stage1-ui, stage4-7-db
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-015: Academy has no lessons
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: PARTIALLY IMPLEMENTED
- Existing: 12 outlines only.
- Cause: Content never written.
- Correction needed: Write 12 lessons, exercises and progress tracking.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed
- FILES CHANGED: lib/academy.js, public/workspace.js
- WHAT CHANGED AND WHY: Twelve written lessons with an exercise and a quiz marked by the server. Later lessons follow the plan. There are no videos, and the page no longer says so.
- TEST: stage3-9-ui, stage4-9-server
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-016: Free plan limits disagree
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The server enforces 50/50/50/10/15; README says 100/100/25/20/25.
- Cause: README is out of date.
- Correction needed: Use one shared plan file for server, page and documentation.
- Evidence: server.js; README
- Confidence: Confirmed in source
- FILES CHANGED: README.md
- WHAT CHANGED AND WHY: One limits table drives the database, server and usage page. The README now repeats the same numbers.
- TEST: stage2-access
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-017: System setup details are public
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: /api/config-status answers without sign-in.
- Cause: No access check.
- Correction needed: Owner only. No secret values were returned.
- Evidence: server.js; live request
- Confidence: Confirmed in source
- FILES CHANGED: server.js, public/app.js
- WHAT CHANGED AND WHY: Sign-in required. Users see availability only; set-up detail is for the platform administrator.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass. Fails on old code
- STILL NEEDED: Set WSM_PLATFORM_ADMIN_USER_IDS at release

### WSM-018: No account deletion or full data export
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: NOT IMPLEMENTED
- Existing: No server route exists. Only contacts can be exported.
- Cause: Never built.
- Correction needed: Self-service export and deletion that keeps lawful payment records.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: lib/features.js, 20261228130000_account_and_academy.sql
- WHAT CHANGED AND WHY: Download account data or the whole workspace; delete a workspace or account after a fresh password check. Payment records are kept.
- TEST: stage3-9-ui, stage4-9-server, stage10-journey
- RESULT: Pass
- STILL NEEDED: Release approval; owner to decide retention periods

### WSM-019: No saved time zone
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: NOT IMPLEMENTED
- Existing: Dates use the browser time zone. The user_preferences table exists in SQL files but not in production.
- Cause: Migration not applied; no screen.
- Correction needed: Saved time zone per user, used for due dates and reminders.
- Evidence: app.js line 25; live table list
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js, 20261228100000_crm_core.sql
- WHAT CHANGED AND WHY: Time zone, language, format and currency are saved to the account and followed on every device. Due dates are read and shown in the chosen zone.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-020: Slow data loading
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: 1.6 to 4.3 seconds a request.
- Cause: Likely: every record request makes two extra remote checks (user, then membership), and five lists load separately.
- Correction needed: Verify sign-in tokens locally and load lists together.
- Evidence: server.js; live timings
- Confidence: Seen in live app; source cause not confirmed
- FILES CHANGED: public/app.js, lib/features.js, 20261228140000_read_speed.sql
- WHAT CHANGED AND WHY: Pages ask only for what they show. With 100,000 contacts on a test computer: first page 24 ms, dashboard totals about 0.6 s, search everything about 1.2 s in the database.
- TEST: dev/performance.sh
- RESULT: Pass
- STILL NEEDED: Release approval; production speed is not measured, and the free Render plan still sleeps

### WSM-030: Deleting a user erases payment records
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Payment history disappears with the account.
- Cause: Cascade delete on the payments table.
- Correction needed: Keep anonymised financial records.
- Evidence: Local test 8
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql
- WHAT CHANGED AND WHY: Orders survive when the user or workspace is deleted.
- TEST: stage2-billing-db
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-033: Records can point to another customer's contact
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: An opportunity in one workspace can reference a contact ID in another. The contact details stay hidden.
- Cause: Ownership of linked IDs is not checked.
- Correction needed: Database rule requiring the same workspace.
- Evidence: Repeated on the exact production structure
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql
- WHAT CHANGED AND WHY: Links to records or people in another workspace are refused. Records cannot be moved between workspaces.
- TEST: stage2-access, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release. Existing production records were not checked for bad links

### WSM-037: Records cannot be deleted and members cannot be removed
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: BACKEND IMPLEMENTED: UI NOT COMPLETED
- Existing: No delete button exists. No route removes a member or changes a role.
- Cause: Never built.
- Correction needed: Add both, with confirmation.
- Evidence: app.js; server.js
- Confidence: Confirmed in source
- FILES CHANGED: public/workspace.js, lib/features.js
- WHAT CHANGED AND WHY: Records can be deleted by roles that are allowed to, after a confirmation. Members can be removed or can leave.
- TEST: stage3-9-ui, stage2-ui, stage2-access
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-038: Invitation faults
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The "member" role always fails to join. Admins can create more admins. Two people using a code at once could both join.
- Cause: Role list mismatch; the use count is updated after joining.
- Correction needed: Reuse the atomic invitation work in pull request #2 after testing.
- Evidence: Local test 17; server.js
- Confidence: Confirmed by local test
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql; server.js; public/app.js
- WHAT CHANGED AND WHY: One code admits one person. Only owners invite administrators. "member" is gone. Invitations can be listed and cancelled.
- TEST: stage2-access, stage2-server, dev/concurrency.sh
- RESULT: Pass, including 40 people using one code at once
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-039: Four offered currencies are rejected
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: NZD, CHF, INR and ZAR can be picked for a workspace but the server refuses them.
- Cause: Different lists in page, server and database.
- Correction needed: One shared list.
- Evidence: Live form; server.js; SQL
- Confidence: Confirmed in source
- FILES CHANGED: lib/currencies.js, 20261228100000_crm_core.sql
- WHAT CHANGED AND WHY: One currency list is enforced by the database and used by the pages.
- TEST: stage4-9-server, stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-040: Most production errors are not logged
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Most failures leave no trace in Render logs.
- Cause: Logging is switched off when in production mode.
- Correction needed: Structured logs without personal data.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js, lib/log.js
- WHAT CHANGED AND WHY: Failures are logged as structured lines with a request ID; private data is removed.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass. Fails on old code
- STILL NEEDED: Release approval

### WSM-042: Refunds and disputes are ignored
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: NOT IMPLEMENTED
- Existing: A refunded customer keeps access.
- Cause: Only successful charges are handled.
- Correction needed: Handle refund and dispute events.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql; server.js
- WHAT CHANGED AND WHY: Refunds shorten or end access. Disputes pause it, then restore or end it. Repeated notices count once.
- TEST: stage2-billing-db, stage2-server
- RESULT: Pass, simulated Paystack messages
- STILL NEEDED: A real Paystack test-mode refund and dispute

### WSM-043: A paid plan covers the person, not the workspace
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: A colleague invited to a paid workspace is held to Free limits.
- Cause: The plan is looked up by the user making the request.
- Correction needed: Use the workspace owner's plan.
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227100000_workspace_billing.sql; server.js; public/app.js
- WHAT CHANGED AND WHY: Plans belong to the workspace and cover everyone in it. The extra-workspaces add-on stays with the person.
- TEST: stage2-billing-db, stage2-server
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-044: Wallet limits are 100 times too high
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The message says ₦50,000 but ₦5,000,000 is accepted; transfers say ₦10,000 but accept ₦1,000,000.
- Cause: Naira compared with a kobo limit.
- Correction needed: Covered by disabling the wallet (WSM-011).
- Evidence: server.js
- Confidence: Confirmed in source
- FILES CHANGED: server.js
- WHAT CHANGED AND WHY: The faulty limits were removed with the wallet.
- TEST: tests/dev/stage1.test.js
- RESULT: Pass
- STILL NEEDED: None

### WSM-048: Plan limits can be bypassed
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Limits exist only in the server. A user can write to the database directly with the public key.
- Cause: No database limit.
- Correction needed: Enforce limits in the database.
- Evidence: server.js; insert rules
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227110000_plan_limits_and_ai_usage.sql; server.js
- WHAT CHANGED AND WHY: The database refuses records over the limit, even when called directly. Existing records are never removed.
- TEST: stage2-access, dev/concurrency.sh
- RESULT: Pass, including 40 inserts at once
- STILL NEEDED: Your approval to back up and migrate production, then release

### WSM-049: Customer text goes to an outside AI service without notice
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: INSUFFICIENT INFORMATION
- Existing: Text goes to LLM7, which by default can be used without an account key.
- Cause: Default settings.
- Correction needed: Confirm terms, use a keyed account, show a notice.
- Evidence: server.js. The live key setting was not checked
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The drafting screens now say text goes to an outside AI service.
- TEST: Read-through only
- RESULT: No automated test
- STILL NEEDED: Provider terms to be confirmed. Production does have an LLM7 key setting

### WSM-052: Two older copies of the app are still public
- Correction status: OPEN
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Render also runs "WhatsApp Sales Machine Pro" and "Pro1" from a different, older repository.
- Cause: Earlier versions were never switched off.
- Correction needed: Owner to confirm they are unused, then suspend them. Their code was not inspected.
- Evidence: Render dashboard
- Confidence: Confirmed on live system

### WSM-053: The project's own tests do not run the app
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: PARTIALLY IMPLEMENTED
- Existing: The ones read only search the source for phrases, so broken behaviour can pass.
- Cause: Test design.
- Correction needed: Replace with tests that run the server, database and browser. 59 added so far.
- Evidence: 6 test files read
- Confidence: Confirmed in source
- FILES CHANGED: tests/dev; package.json
- WHAT CHANGED AND WHY: 162 tests run the real server, database rules and pages. npm test now runs these.
- TEST: Full run
- RESULT: 162 of 162 pass
- STILL NEEDED: Your decision: 13 older test files, billing-pricing.js and the root app.js are unused. They are kept until you agree to delete them

### WSM-056: Signed-out visitors hold full table permissions
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Row-level security is the only barrier on 12 tables. It works today, but one mistaken rule would expose data.
- Cause: Supabase default grants.
- Correction needed: Remove visitor permissions that are not needed.
- Evidence: Live grants; tests confirm visitors read nothing
- Confidence: Confirmed on live system
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql
- WHAT CHANGED AND WHY: Signed-out visitors hold no table permissions. Users hold only those the app uses.
- TEST: stage2-access
- RESULT: Pass
- STILL NEEDED: Your approval to back up and migrate production, then release

---

# LOW

### WSM-021: Internal wording is shown to customers
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: "online_buyer", "Feature group B", public Implementation register.
- Cause: Raw values printed.
- Correction needed: Plain labels; register for owner only.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed
- FILES CHANGED: public/app.js, public/workspace.js, public/index.html
- WHAT CHANGED AND WHY: Plain labels everywhere. The internal implementation register page is removed from the app; this document replaces it.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-022: Search & filtering is listed twice in the in-app register
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Duplicate row.
- Cause: Duplicate entry.
- Correction needed: Remove it.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: That in-app register page is removed.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-023: Getting started is marked Implemented but is a placeholder
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Wrong label.
- Cause: Status typed by hand.
- Correction needed: Build the page (WSM-008) and correct the label.
- Evidence: app.js line 37
- Confidence: Confirmed in source
- FILES CHANGED: public/workspace.js
- WHAT CHANGED AND WHY: Getting started ticks steps from real records.
- TEST: stage3-9-ui, stage10-journey
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-050: Dependency versions are not locked
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: Each deployment may install different versions.
- Cause: No lock file is referenced; a commit in pull request #2 also says it is absent.
- Correction needed: Add a lock file.
- Evidence: package.json; pull request #2
- Confidence: Confirmed in source
- FILES CHANGED: package-lock.json
- WHAT CHANGED AND WHY: Versions are locked.
- TEST: npm install
- RESULT: Pass
- STILL NEEDED: Commit with the branch

### WSM-055: Unused keys are stored in production
- Correction status: OPEN
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: 7 settings are never read by the server: API_KEY, COHERE_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, PAYSTACK_PUBLIC_KEY, WHATSAPP_BUSINESS_ACCOUNT_ID.
- Cause: Left over from earlier versions.
- Correction needed: Remove with the release; cancel keys not used elsewhere.
- Evidence: Setting names only were viewed, never values; server.js search
- Confidence: Confirmed on live system

### WSM-057: Two copies of the frontend file
- Correction status: OPEN
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: app.js exists in the root and in public; only the public one is served.
- Cause: Manual uploads.
- Correction needed: Keep one copy.
- Evidence: Repository list and package.json
- Confidence: Confirmed in source

# FOUND DURING STAGE 2

### WSM-058: Error logs could blank out payment references
- Severity: MEDIUM. Introduced by my Stage 1 change; never live
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Existing: The privacy filter sometimes took part of a reference for a phone number.
- FILES CHANGED: lib/log.js
- WHAT CHANGED AND WHY: IDs and references are kept whole, so a stuck payment can be traced. Phone numbers are still hidden.
- TEST: stage1 (3,000 random references)
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-059: Some buttons are shown to roles that cannot use them
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Existing: A salesperson sees Add product, for example. The database refuses it with a clear message and nothing changes.
- Correction needed: Hide buttons by role.
- FILES CHANGED: public/workspace.js
- WHAT CHANGED AND WHY: Add, edit, delete and manage buttons follow the same permission table the database uses.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-060: Plan checks are slow to fail during a database outage
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- Existing: The database library retries for about 7 seconds before the user sees "please try again".
- Correction needed: Shorter retry.
- FILES CHANGED: server.js
- WHAT CHANGED AND WHY: One quick retry replaces the 7-second wait.
- TEST: stage1-ui, stage10-journey
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-061: An unused second price list remains in the code
- Severity: LOW
- Correction status: OPEN
- Existing: billing-pricing.js is no longer used by the server; only an old test reads it.
- Correction needed: Remove it together with the old tests.

# FOUND AND CORRECTED DURING STAGES 3 TO 10
WSM-064 to WSM-067 and WSM-070 were faults in the new work, found by its own tests before any commit.

### WSM-062: STOP with a full stop or space was not recognised as an opt-out
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261228120000_whatsapp_inbox.sql
- WHAT CHANGED AND WHY: Punctuation is ignored.
- TEST: stage4-7-db
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-063: People who had posted in a team space could not close their account
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261228130000_account_and_academy.sql
- WHAT CHANGED AND WHY: Their posts stay, without a name.
- TEST: stage4-7-db
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-064: Searching "Person 0007" returned almost everyone
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261228100000_crm_core.sql
- WHAT CHANGED AND WHY: Digits count as a phone number only when the whole search looks like one.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-065: Choosing a product in an order left its price at 0
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/workspace.js
- WHAT CHANGED AND WHY: The price is filled in.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-066: A contact file was imported twice at the same time
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js, public/workspace.js
- WHAT CHANGED AND WHY: One listener instead of two.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-067: The password box opened behind the delete form and could not be used
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: It opens inside the form that asked for it.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-068: Buttons never stop moving, which makes them hard to press
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/workspace.css
- WHAT CHANGED AND WHY: Buttons in forms, tables and dialogs stay still. The rest keep the moving style.
- TEST: stage3-9-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-069: The dashboard could not be read in the dark look, and grey text was too faint
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/workspace.css
- WHAT CHANGED AND WHY: Dark colours added; grey text darkened to at least 3 to 1.
- TEST: stage10-screens
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-070: Automations used "order 1" instead of the customer name, and failed on older orders
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261228110000_operations.sql
- WHAT CHANGED AND WHY: {name} is the customer.
- TEST: stage10-journey
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-071: Search and totals were very slow in the largest workspaces
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261228140000_read_speed.sql
- WHAT CHANGED AND WHY: Access is checked once per query, and links have indexes. Search everything went from 7.8 s to 1.2 s.
- TEST: dev/performance.sh, tenant-isolation, stage2-access
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-072: When a session ended, the page stayed open with an error and no way to sign in
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The sign-in screen opens with an explanation, and signing in returns to the same page.
- TEST: mandate-gaps
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-073: Many visitors on one public page at once overloaded the server
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site.js, 20261229100000_public_site.sql
- WHAT CHANGED AND WHY: Simultaneous visitors share one database request, an older copy is shown while a new one loads, and word counts are stored. Found by a load test before any commit.
- TEST: public-site, dev/site-load.mjs (home page: 27 pages a second before, 970 after)
- RESULT: Pass
- STILL NEEDED: Release approval; speed on Render is not measured

### WSM-074: The terms and privacy text was an unfinished draft
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site-legal.js, public/app.js
- WHAT CHANGED AND WHY: Ten public legal pages with the confirmed business details. The app links to them, so there is one copy.
- TEST: public-site
- RESULT: Pass
- STILL NEEDED: A Nigerian lawyer should read them before launch

### WSM-075: Orders did not record whether the money was real or a test
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261230100000_commerce.sql, server.js
- WHAT CHANGED AND WHY: Paystack says for each payment whether it was live or a test. This is now stored, and every payment and refund goes into one book that cannot be edited. Test money never counts as collected.
- TEST: stage13-commerce
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-076: A buyer without a workspace saw no confirmation after paying
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The payment is confirmed before the workspace check, and the person lands on what they bought.
- TEST: stage13-commerce (browser)
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-077: Text beside some checkboxes broke apart around its link
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site.js, public/commerce.js
- WHAT CHANGED AND WHY: The sentence and its link stay together.
- TEST: Screens reviewed at four sizes
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-078: Two buyers could pay for the last advert place
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261231100000_dashboards_and_reservations.sql, lib/commerce.js
- WHAT CHANGED AND WHY: A place is held for 30 minutes at checkout and freed without payment. A payment that comes too late waits for a refund.
- TEST: stage15-commercial, dev/concurrency.sh (25 buyers, 3 places, real PostgreSQL)
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-079: The new dashboard totals took 2.4 seconds in the largest workspaces
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: 20261231100000_dashboards_and_reservations.sql
- WHAT CHANGED AND WHY: Weekly counts now read short ranges from an index. 2,413 ms became 56 ms with 100,000 leads. Found by measuring, before any commit.
- TEST: dev/performance.sh
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-080: The website icon was a 1.6 MB file, and the logo in the app was blank
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/index.html, lib/site.js
- WHAT CHANGED AND WHY: favicon.svg holds a large picture, and wsm-logo.svg points to a second file that browsers do not load from inside a picture. The app now uses the existing small round logo (about 60 KB).
- TEST: Files read from the repository. The logo itself is not in the test copy, so its place on the page is checked without it
- RESULT: Pass
- STILL NEEDED: Look at the logo once on a test site; release approval

### WSM-081: The owner's desks were mixed into the customer menu and needed a workspace
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/admin.js, lib/admin.js, public/growth.js, public/commerce.js
- WHAT CHANGED AND WHY: Platform administration has its own address, menu and pages at /admin.
- TEST: stage14-dashboards
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-082: Amounts in two currencies were joined with a plus sign
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/workspace.js, public/app.js
- WHAT CHANGED AND WHY: They were never added, but "₦5,000 + $20" looked like a sum. They now stand side by side.
- TEST: stage1-ui
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-083: The phone menu and wide tables could not be fully used with a keyboard or screen reader
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/shell.js, public/ui.css, public/index.html
- WHAT CHANGED AND WHY: The phone menu now takes and keeps the focus, wide tables can be scrolled with the keyboard, and button names match their text.
- TEST: stage14-dashboards (axe on every page, light and dark)
- RESULT: Pass
- STILL NEEDED: A check by a person who uses a screen reader; release approval

### WSM-204: An old or used confirmation link gave the wrong advice
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: It sent people to “Forgot password?”, which does not confirm an address. The page now names the right step and shows the button for a new email.
- TEST: stage38-registration
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-205: Registering a known address said “Account created”
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: No email came, so the person waited for nothing. The words now fit both cases and still do not reveal whether an account exists.
- TEST: stage38-registration
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-206: A failed email showed the provider’s own technical text
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: People now read that the email could not be sent. A failing email connection is included.
- TEST: stage38-registration
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-207: Pressing Create account several times sent several emails
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: Three presses made three requests and three emails, and each new email made the earlier link useless. One press now makes one request.
- TEST: stage38-registration
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-208: Signing out asked for the password
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: A person who forgot the password could not leave a shared computer. Signing out now works at once and still ends the session on the server.
- TEST: stage38-registration, hosted-staging
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-209: The test site told people to open an email that it never sends
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js, dev/test-site/hosted.mjs
- WHAT CHANGED AND WHY: People stayed “not confirmed” and could not sign in. The sign-in page of the test site now says that nothing goes to real inboxes, links to the test mailbox, and says that new accounts end when the site restarts. The live site does not show this.
- TEST: stage38-registration, hosted-staging
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-210: After registering, no link said “Sign in”
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: On the registration page the link back was also called “Create an account”, and the password page had no way back. Each page now names the way to the others.
- TEST: stage38-registration
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-211: Phone numbers typed the local way in Malawi got no country code
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/phones.js, server.js, lib/features.js
- WHAT CHANGED AND WHY: The live database rule does not know the code 265. The server now adds it before saving, for new and edited customers, imports, the duplicate check, the shop question form and the business phone. The same list covers other African countries missing from the rule. The database was not changed.
- TEST: stage39-release (all 16 countries)
- RESULT: Pass
- STILL NEEDED: Release approval. Numbers already saved wrongly are not touched

### WSM-212: Phone numbers in Côte d’Ivoire lost their first 0
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/phones.js, server.js, lib/features.js
- WHAT CHANGED AND WHY: Since 2021 the first 0 is part of the number there. The server now keeps it. The Republic of the Congo is treated the same way.
- TEST: stage39-release
- RESULT: Pass
- STILL NEEDED: Release approval. Numbers already saved wrongly are not touched

### WSM-213: The student report did not show the last lesson
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/academy.js
- WHAT CHANGED AND WHY: A change of wording from lesson to module on 30 December also renamed a data field. The field name is back; the new wording stays. Three tests failed because of that change: two expected the old wording, one found this fault.
- TEST: stage36-academy-screens
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-214: Refreshing the page after opening a password link skipped the new password
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The person was let in with the old password unchanged. The step now returns after a refresh until the new password is saved. “Sign out instead” leaves it safely.
- TEST: stage39-release (whole journey in a real browser)
- RESULT: Pass
- STILL NEEDED: Release approval

### WSM-215: No public page explained how to delete an account
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site-legal.js
- WHAT CHANGED AND WHY: App stores and privacy rules expect one. New page: /legal/account-deletion.
- TEST: stage39-release
- RESULT: Pass
- STILL NEEDED: Legal review, release approval

### WSM-216: The staging site could not be tested with Paystack’s own test system
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: dev/test-site/hosted.mjs, dev/test-site/start.mjs
- WHAT CHANGED AND WHY: It now accepts PAYSTACK_TEST_KEY. A live key stops the site. Only signed Paystack notices may pass the door without the access code.
- TEST: stage39-release, hosted-staging. The real test system was NOT contacted
- RESULT: Pass
- STILL NEEDED: The owner’s test key, typed by the owner in Render, and approval to update staging

### WSM-217: The public Academy page gave five courses a wrong number
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site.js, public/site.css
- WHAT CHANGED AND WHY: The website counted courses in the order of their category. Course 8 was shown as 4. The page now shows the real numbers, with pictures, and each course has its own page.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

### WSM-218: The website described the Academy wrongly
- Severity: LOW
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site.js
- WHAT CHANGED AND WHY: The Features page said “Twelve lessons”. It is 12 courses with 69 modules.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

### WSM-219: The student could not search or filter courses
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/academy.js, public/ui.css
- WHAT CHANGED AND WHY: Search in courses and modules, a filter by state and by category. One list without gaps.
- TEST: stage40-academy-site-app, computer and phone
- STILL NEEDED: Release approval

### WSM-220: No page showed the product, and there were no questions and answers
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: lib/site.js, public/pictures
- WHAT CHANGED AND WHY: New pages: See it at work, with seven real pages, and Questions and answers. The home page shows the program and the first three steps.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

### WSM-221: The app could not be installed properly
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/manifest.webmanifest, public/sw.js, public/offline.html, server.js
- WHAT CHANGED AND WHY: Old start address, no icon shape for Android, no page without internet. Now complete. No customer data is kept on the phone.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

### WSM-222: An app from a store would have led people to a forbidden payment
- Severity: MEDIUM
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js, public/site.js
- WHAT CHANGED AND WHY: Inside a store app nothing can be bought. The website does not change.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

### WSM-223: After signing out in one tab, another tab still showed the workspace
- Severity: HIGH
- Correction status: CORRECTED IN DEVELOPMENT, NOT LIVE
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: On a shared computer, the next person could read what was on the other tab. Found on the staging site on 31 December. Every tab now returns to the sign-in page.
- TEST: stage40-academy-site-app
- STILL NEEDED: Release approval

## WSM-224: The plans were not the owner's agreed plans
- FILES CHANGED: public/plan-names.js, public/app.js, public/shell.js, public/academy.js, public/admin.js, public/workspace.js, lib/site.js, lib/features.js, lib/academy.js, server.js, supabase/migrations/20270102100000_agreed_plans.sql
- WHAT CHANGED AND WHY: The program sold Basic, Growth, Business and Enterprise for one workspace each. The owner's plans are Starter, Pro, Max and Ultra with 2, 7, 10 and 20 workspaces by the month and 10, 20, 30 and 40 by the year, and Lifetime PRO without a limit. One payment now covers the buyer's own workspaces up to that number.
- TEST: stage42-agreed-plans
- STILL NEEDED: Release approval, and a separate approval for database step 19

## WSM-225: A page called one plan "Most popular" although nothing has been sold
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: The words were not true. The card now says "A good first choice".
- TEST: none needed, words only
- STILL NEEDED: Release approval

## WSM-226: The backup check stopped at function_grants although the live database was right
- FILES CHANGED: supabase/baseline/production-2026-12-26.sql, dev/browser-check/restore-files.js
- WHAT CHANGED AND WHY: On the live database three inner functions (wsm_book_refund, wsm_order_fee, wsm_true_history) may also be called by the server's own key. Supabase gives that right to every new function by itself. The private copy in the check page did not, so it expected 168 such functions and the live database has 171. The live rights did not change and nothing was opened to visitors. The private copy now behaves like Supabase, and the restore file closes what a new project opens by itself.
- TEST: stage44-rights
- STILL NEEDED: The owner runs the new check page on the backup

## WSM-227: Visitors met an access code
- FILES CHANGED: dev/test-site/hosted.mjs, dev/test-site/start.mjs
- WHAT CHANGED AND WHY: The code was a door that this project had put before the whole staging site. The website, registration, sign-in and the simulated payment page are now open. Only the owner's test desk under /test/ asks for the code, because it shows test passwords and the links in test emails. Attempts are limited for each address.
- TEST: hosted-staging
- STILL NEEDED: Nothing on staging. The live site never had this code

## WSM-228: Registering and signing in were hard to tell apart, and the emailed link signed people in by itself
- FILES CHANGED: public/index.html, public/app.js, public/ui.css
- WHAT CHANGED AND WHY: Each page now offers the other one above its form. After registering, a page explains the email, sends it again and leads to sign in. The link confirms the address and leads to sign in; it no longer opens the account alone.
- TEST: stage45-open-door-and-email
- STILL NEEDED: Release approval, and an email sender

## WSM-229: No stop when the connection breaks, no list of signed-in devices
- FILES CHANGED: public/connection.js, public/app.js, public/workspace.js, public/admin.js, lib/sessions.js, lib/site-legal.js, server.js, supabase/migrations/20270103100000_sessions_and_security.sql
- WHAT CHANGED AND WHY: The app asks the server itself, stops all work when it does not answer, and checks the sign-in, plan and rights again before work goes on. People see their own devices and can end them. The administrator sees who is online and what happened at the door, and no business record. Kept for 90 days.
- TEST: stage46-sessions-and-connection
- STILL NEEDED: Release approval, and a separate approval for database step 20

## WSM-230: Customers on the test site read about a test mailbox

- Found: 1 January 2027, by the owner. The registration page named the test site, its test desk and its mailbox
- Cause: the note was written for the owner, but every visitor saw it
- Correction: the note and its link are gone. A site without an email sender now says in plain words that confirmation emails are switched off, and the page after registering no longer says that a link was sent
- On the live site: the note could never appear there. It needs a setting that only the test site has
- Tests: stage38, hosted-staging

## WSM-231: Saved addresses such as /signin would have opened "not found"

- Found: 1 January 2027, while following every address of the test site. The live version 0.9.49 shows the app at any address, so customers may have saved such links
- Correction: /signin, /sign-in, /log-in, /dashboard, /signup, /sign-up, /create-account, /privacy, /terms and /refunds lead to the right page. env.example now lists the settings of the present version
- Tests: stage47

## WSM-232: Sign in did nothing

- Reported: 1 January 2027, by the owner. Email and password filled in, Sign in pressed, nothing happened
- Reproduced: in a fresh browser, with a confirmed customer. No request left the page and no message appeared
- Cause: the sign-in form demanded a tick for the Terms every time. Without it the browser itself refused the form, before any of our program ran. The earlier tests always ticked the box, so they never met it. The live version 0.9.49 has the same rule
- Correction: customers agree once, when they register. The page now checks the form itself and answers every press in words under the button, shows "Signing in…", refuses a second press, gives up after 25 seconds, and never leaves an empty page when the account cannot be opened. Browsers that refuse saved data can sign in too
- Files: public/index.html, public/app.js, public/storage-guard.js, public/ui.css
- Tests: stage48

## WSM-233: Plans by the month and by the year stood below each other

- Correction: one switch, Monthly or Yearly, on the website and in the app. Each shows only its own prices and workspaces. The plan chosen on the website is still open after registering. Nothing is bought by choosing
- Files: lib/site.js, public/app.js, public/backdrop.css
- Tests: stage49

## WSM-234: Plain page backgrounds

- Correction: one shared full-screen background for the website, sign-in, workspace, administration and shop pages (public/backdrop.css, public/backgrounds). Text contrast is measured on every page against its lightest colour, in light and dark
- Tests: stage49, and the accessibility checks in stage14, stage40 and public-site

## WSM-235: AI could not answer without a key

- Found: 1 January 2027, by asking the real service. The preset model needs a key (401). The free models of the same service do not
- Correction: without a key the app asks for the free service's own model. When that service has reached its limit, the page says so, and no draft is used up
- Tests: stage50

## WSM-236: Lifetime PRO was offered at a price that is not approved

- Correction: until the owner approves a price and sets WSM_LIFETIME_ON_SALE=true, the website and the app show "Price to be announced", and the server refuses the purchase. Who owns it keeps it. The live version 0.9.49 still shows the earlier price
- Tests: stage50

## WSM-237: The test site imitated services

- Correction: AI drafts there come from the real free service. Web search and WhatsApp sending are shown as not connected, as on the live site. Payments stay simulated and say so on the payment page
- Real email: the owner's test desk now gives a finished script. No secret has to be typed anywhere

## WSM-238: An incomplete form relied on the browser's small bubble

- Correction: the missing field is named in words beside the field, in every form of the app
- Tests: stage50

## WSM-239: Privacy was proven for chosen addresses only

- Now every address of the server is tried: 130 addresses, about 1,800 attempts by the owner of another company, an account that no longer exists, the platform administrator and a visitor, with the first company's own record numbers. The first version of this test was stopped by the speed limit and proved little; each attempt now has its own network address and the replies are counted
- Result: no marked record came back and nothing changed. No program change was needed
- Tests: stage51

## WSM-240: A failed AI draft looked as if nothing had happened

- Found: 1 January 2027, on the test site with the real AI service. The message appeared in a corner for a few seconds and was gone
- Correction: the answer now stands beside the button and stays: writing, ready, or why not. Every other error message stays at least 12 seconds
- Also: a model that no longer exists is replaced by the free service's own model. The test site can use a free account key of the owner (LLM7_API_KEY)
- Tests: stage50

## WSM-241: After signing out, the password was still in the sign-in form

- Found: 1 January 2027, on the test site. Email and password stayed in the page after sign-in, so after signing out the next person at the same computer could press Sign in, or show the password
- Correction: the password leaves the page as soon as the sign-in succeeds. Signing out also clears the address
- Files: public/app.js
- Tests: stage48

## WSM-242: The Gmail script refused every email

- Found: 1 January 2027. The deployed script had no secret, because it was saved in another Google project, and it used `new URL`, which Google's script service does not have
- Correction: one script in docs/EMAIL-RELAY.md that checks signature, time, number, recipient, kind and links. WSM Pro names the kind of each email and reads WSM_HMAC_SECRET (MAIL_RELAY_SECRET still works). The test desk shows whether the last email was accepted
- Files: lib/relay.js, lib/mail.js, dev/test-site, docs/EMAIL-RELAY.md
- Tests: stage45, run without a URL command, as at Google

## WSM-243: Page reading accepted some addresses inside networks

- Found: 1 January 2027, by reading the program. 169.254.x.x, IPv6 inside addresses, bare machine names and addresses holding a password were passed on to the outside service. The feature is switched off, so nothing was ever sent
- Correction: only public website addresses are passed on
- Files: server.js
- Tests: stage52

## WSM-244: Web search showed raw program data

- Found: 1 January 2027. Results came as a block of code, and a customer's phone number or email address in a search would have gone to the outside service
- Correction: results are a list with title, link and summary, a page is shown as plain text, and nothing from outside can act as program code. Searches holding an email address or a phone number are refused. Limits are explained. The staging site passes TINYFISH_API_KEY on if the owner sets it
- Files: server.js, public/app.js, public/ui.css, dev/test-site/start.mjs
- Tests: stage52

## WSM-245: The WhatsApp connection used a version that Meta switches off in May 2027

- Found: 1 January 2027, in Meta's list of versions
- Correction: version 25.0 is the preset. WHATSAPP_GRAPH_VERSION can still choose another one. Not tried with Meta itself, because no business number is connected
- Files: lib/features.js, .env.example

## WSM-246: Approved prices, annual display and the Lifetime PRO offer

- Asked for: 1 January 2027
- Plans cost exactly the price shown. The 20 percent WSM Service Fee is no longer added to plans and Lifetime PRO. It stays on other purchases and on extra workspaces. The owner can set a fee on plans again in Commercial settings
- Annual: the price for each month is shown to compare (6,250, 12,500, 25,000, 50,000 naira), with the whole amount beside it (75,000, 150,000, 300,000, 600,000). Checkout names and charges the whole amount
- Lifetime PRO: regular price 1,500,000, introductory offer 1,000,000, save 500,000. One payment, no end, unlimited workspaces
- Found and removed: a countdown, the words "limited time", and a price change to 1,500,000 that was planned in the database for 7 January 2027, 18:19
- Files: database step 21 (20270104100000_approved_prices), server.js, lib/site.js, lib/site-legal.js, lib/commerce.js, public/app.js, public/commerce.js, public/plan-names.js, styles
- Tests: stage53, stage33, stage49, stage50, stage2-billing-db

## WSM-247: Test emails to invented people would have bounced into the owner's mailbox

- Correction: on the test site, emails to addresses ending in .example stay on the test desk. All others are really sent

## WSM-248 (High): Accounts disappeared whenever the staging site slept

- Found on 2 January 2027. Seen by the owner as "other Gmail addresses cannot register"
- Steps: register, let the site sleep for 15 minutes, press the link in the email
- Cause: the free Render service empties its disk at each start. The account and the link no longer existed, so the link was refused and nobody could sign in
- Correction: accounts of the last 30 days and the fingerprints of open links are kept, encrypted, in the owner's Google script. They are read before the site opens (dev/test-site/keep.mjs). If they cannot be read, they are never written over
- Workspaces, records and payments on staging are still erased. The live service uses Supabase and was never affected
- Test: stage55

## WSM-249 (Medium): Six emails an hour for everybody behind one connection

- Steps: register several addresses from one place. The seventh email was refused
- Correction: 20 an hour for one connection and 6 for one address, the same for known and unknown addresses
- Test: stage55, hosted-staging

## WSM-250 (Medium): A short breakdown at Google lost the email, and link codes were stored readable

- Correction: three tries with the same number, so nobody gets the email twice. The database keeps only a fingerprint of a code
- Test: stage55

## WSM-251: Emails did not look like WSM PRO

- Correction: one design for confirmation, password, invitation and plan notices: official logo inside the email, sender name WSM PRO, brand colours, one button, security note, support address, plain version (lib/mail-design.js)
- The round picture beside the sender in Gmail is the profile picture of the sending Google account. A program cannot change it
- Test: stage55

## WSM-252: Lifetime PRO by payment history

- Rule of the owner, 2 January 2027: 1,000,000 naira without a verified payment for a monthly or annual plan, 1,500,000 after one. Unused days are not taken off
- The database decides at the quote, at checkout and again when the payment arrives. A checkout opened at 1,000,000 and paid after a plan was paid for opens nothing and waits for a refund
- The class and the amount are kept with the order and in the audit log
- Files: database step 22 (20270105100000_lifetime_price_by_payment_history), server.js, public/app.js, lib/site.js
- Test: stage54, stage2-billing-db, dev/test-site/acceptance-15.js

## WSM-253 (Low): A reference typed in a second time was answered with "verified"

- Nothing was added, but the answer misled. Now it is refused: DUPLICATE_REFERENCE
- Test: stage54

## WSM-255 (Medium): An old sign-in in the browser was reported as an internet problem

- Found on 2 January 2027 with a real password link older than one hour. The link was refused, which is right, but the page said "Check your internet connection. Invalid Refresh Token"
- Steps: sign in, let the sign-in end on the server, open the page or an old link
- Correction: the old sign-in is removed. The page says that the link does not work, or that the last sign-in has ended
- Test: stage45

## WSM-254 (High, open): No AI draft can be written, because LLM7 is no longer free

- Found on 2 January 2027 with the owner's own LLM7 key. The service answers "free token allowance has been reached", and its own test page asks for a paid balance, from 5 US dollars. No money was paid
- The program behaves rightly: a clear message, and no draft is used up
- Another free service (Groq) was prepared and taken out again, because the owner does not want it
- Since 0.27.0: the free service Cloudflare Workers AI is built in (free every day, no card, no training on customer texts). LLM7 no longer starts by itself. Eight jobs for the assistant, phone numbers and email addresses are removed, a full free day is explained. Tested with a simulated service: stage56, stage50
- Needed: the owner's free Cloudflare account, two values in Render, docs/INTEGRATIONS.md. No real draft has been written yet, so this stays open. The live service uses LLM7 too

## WSM-256 (High, partly open): Gmail puts the emails into Spam for other people

- Found on 2 January 2027 with a second, independent Gmail inbox. The registration email arrived within a minute, but under Spam: "similar to messages that were identified as spam in the past"
- Test: six more emails to the same inbox. Plain text only, without the second link, without any link, without the name WSM PRO, with a person's name, and a short greeting without a link. All six went to Spam
- Cause: the reputation of the sending private Gmail account. Neither text, logo nor program changes it. The owner's own inbox hides it, because that account writes to itself
- Done: a clear notice on the page after registering and after asking for a new password
- 0.27.0: shorter links, one link instead of two, no hidden text, no second Gmail address for answers (script version 5). Result of the new test: see docs/EMAIL-RELAY.md
- Needed for customers: an own domain with a sender that signs its emails (SPF, DKIM, DMARC). A domain costs money and needs the owner's decision
- Test: stage45

## WSM-257 (Medium, closed in 0.27.0, staging only): A link in an email could name any address to go to afterwards

- Found on 2 January 2027 while shortening the links. The staging link carried an address ("home") and the server went there with the new sign-in, whatever it was. Nobody could make a valid link without the mailbox, so no account was open, but the rule was too weak
- Correction: the link carries only its code. The server always goes to its own page /app. Only a test on the same computer may name another address
- Files: dev/test-site/sign-in.mjs, dev/test-site/start.mjs. Live uses Supabase for this and was never affected
- Test: stage45, stage39

## WSM-258 (Medium, closed in 0.27.0): All 69 Academy lessons were without a video

- Correction: 69 narrated films, 107 minutes, with real screens, invented records and English subtitles. Made with free tools, a computer voice and no paid service. Each film says that the voice is made by a computer
- A film opens only through a link that the server signs for four hours, after the plan was checked. The player keeps the place, has speed and subtitles, and asks for a new link when the old one ends
- The owner adds them with one press: Administration, Courses, Add the prepared films. An own video is kept. No database step is needed
- Files: academy-films/, lib/academy-films.js, lib/academy-api.js, public/academy.js, dev/academy/films/
- Test: stage56

## WSM-259 (Low, closed in 0.27.0): Three lessons named a button or a plan by an old name

- "Mark lesson complete" is "Mark module complete", "Save record" is "Save", and "on Growth and above" is "on Pro and above"
- The same button that adds the films corrects the three sentences. The films say the new names
- Test: stage56

## WSM-260 (Medium, closed in 0.27.0): A paid voice service would have started as soon as its key was there

- ElevenLabs is now off until VOICE_PROVIDER names it. Without it nothing is sent. Reading aloud uses the free voice of the device. A text and a day have limits for an outside voice
- Files: lib/voice.js, public/voice.js
- Test: stage56

## WSM-261 (Medium, closed in 0.27.1): The Max plan promised a voice service that is not switched on

- The list of the Max plan named "Voice generation", and a notice said that it starts on Max. The service costs money and is off
- Correction: the promise is gone. The page says that reading aloud uses the free voice of the device, on every plan
- Files: public/app.js
- Test: stage56

## WSM-262 (Low, closed in 0.27.3): No explanation for a dead link while another account is signed in

- Found on 2 January 2027 in acceptance test 6 on staging 0.27.1. The link older than one hour was refused, no password form opened and nothing changed. But another account was signed in, so the dashboard opened without a word
- Correction: a window says that the link does not work, who is signed in, and offers to sign out
- Files: public/app.js
- Test: stage45, and by hand on staging 0.27.3. The first correction, 0.27.2, showed a technical error when the sign-in had ended too. Found on staging at once and corrected

## WSM-263 (Low, closed in 0.28.0): The form for a new contact opened at its end the second time

- Found on 2 January 2027 while the pilot lesson was recorded. After one contact was saved, the next form showed the last fields first, and the name was out of sight
- Correction: a form always starts at its first field
- Files: public/workspace.js
- Test: stage59

## WSM-264 (Medium, closed in 0.28.0): A new contact in a naira workspace was proposed in US dollars

- Found in the same recording. The form took the currency from the language of the browser. An estimate of ₦250,000 could be saved as 250,000 dollars without notice
- Correction: it takes the currency that the person chose in the settings, otherwise the one of the workspace
- Files: public/app.js
- Test: stage59

## WSM-265 (High, closed in 0.28.0, database step 23): An old Lifetime PRO checkout stayed valid for a day after the price rose

- The step of 27 December 2026 gave an old checkout one day of grace. The owner's rule of 2 January 2027 allows none. A checkout could also be opened at the price of up to 30 minutes ago when the page sent no total
- Correction: what counts is the moment at which Paystack took the money. At the end of an offer or later, an old checkout opens nothing, waits for a refund, and the customer is told why
- Files: supabase/migrations/20270106100000_lifetime_introductory_offers.sql, server.js
- Test: stage58, at both changes, 1 millisecond before, exactly at, and after

## WSM-266 (High, open): The 69 Academy films do not meet the standard of the owner

- They last 1:17 to 1:57, show slides with a small portrait, and were counted as videos. Required are 5 to 10 minutes with Daniel Morgan presenting on screen
- Done in 0.28.0: the program calls them short overview films, does not count them as video lessons, and says that the full lessons are being prepared. A video under 5 minutes never counts as a finished lesson
- Open: the lessons themselves. Lengths and state: docs/academy/LESSON-STATUS.md

## WSM-267 (High, closed in 0.28.0, database step 24): "Check your email", and no email came

- Found on 2 January 2027 while the reported registration problem was followed with the real pages. The browser fills in the saved address. When this address already has a confirmed account, the sign-in service makes no second account and sends nothing, and the page still said "Check your email". The person waited for an email that was never sent
- Correction: this mailbox now gets an email "You already have a WSM PRO account" with the way to sign in and to a new password. At most once an hour. The page shows everybody the same words, so strangers do not learn who has an account
- Files: lib/mail.js, lib/sessions.js, public/app.js, supabase/migrations/20270107100000_account_known_mail.sql
- Test: stage60

## WSM-268 (Medium, partly corrected in 0.28.0): The link in the email opened a black technical page

- The free server sleeps after 15 minutes without visitors. Who opens the link then sees a page of the hosting company for up to a minute, which looks like a fault
- Correction: both emails say that the page can need up to a minute and continues by itself
- Open: the page itself belongs to the hosting company. Only a paid server does not sleep. A decision of the owner
