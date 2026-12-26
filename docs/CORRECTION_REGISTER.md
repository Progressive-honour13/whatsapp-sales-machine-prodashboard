# WSM Pro: Correction Register

Updated: 26 December 2026, after Stage 2
Totals: 61 issues (7 critical, 21 high, 24 medium, 9 low)
- Corrected in development, tested, NOT live: 29
- Partly corrected in development: 8
- Not applicable, with justification: 1
- Open: 23

NOTHING IS LIVE. Production still has every original fault. No item is "corrected and verified" until it is released, checked in production and independently reviewed.

Tests: 162 run, 162 passed (48 server, 16 browser, 35 billing rules, 35 roles and limits, 16 customer isolation, 4 migrations, 1 production match, 7 records of today's production faults).
Also 6 parallel-connection checks on a real PostgreSQL server, all passed.
The 20 Stage 2 server tests were also run on the Stage 1 server: 19 failed there, as they should.

# Limits of this evidence
- Paystack, sign-in, WhatsApp and AI were simulated. No real provider was contacted, in test mode or otherwise
- Message formats follow Paystack's published documentation. A real test-mode purchase, refund and dispute are still needed
- Test databases: PostgreSQL 17.5 (main suite) and 16.16 (parallel checks, backup rehearsal). Production: 17.12
- Page layout was checked with part of the real stylesheet, for the plans and team pages only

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
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The page title changes, but the old page stays until a slow check ends.
- Cause: Page content is built only after server calls finish, with no guard against late responses.
- Correction needed: Show a loading state at once and ignore out-of-date responses.
- Evidence: Live walk-through; app.js line 337
- Confidence: Confirmed in source

### WSM-008: Nine pages are placeholders
- Correction status: OPEN
- Original finding: UI ONLY: BACKEND NOT IMPLEMENTED
- Existing: Getting started, Customer support, Task notifications, Orders, Inventory, E-commerce, Documents, Multiple workspaces, Security.
- Cause: Generic template page with no data behind it.
- Correction needed: Build in priority order; hide the rest until working.
- Evidence: Live app; no matching server routes
- Confidence: Confirmed in source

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
- Correction status: OPEN
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: 30 files, 73 commits, still a draft, with a conflict in public/app.js.
- Cause: Never completed.
- Correction needed: Reuse its sound parts. Do NOT merge as it stands (see WSM-046 and WSM-047).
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
- Correction status: OPEN
- Original finding: PARTIALLY IMPLEMENTED
- Existing: The reset email is sent, but the app has no screen for setting a new password.
- Cause: No recovery handling exists in the code.
- Correction needed: Add the new-password screen.
- Evidence: Search of the full live app.js: 1 reset request, 0 recovery handlers
- Confidence: Confirmed in source

### WSM-041: Incoming WhatsApp messages are discarded
- Correction status: OPEN
- Original finding: PARTIALLY IMPLEMENTED
- Existing: Replies, opt-outs and delivery reports are received, counted and dropped.
- Cause: Storage not built.
- Correction needed: Save to conversations and act on opt-outs.
- Evidence: server.js
- Confidence: Confirmed in source

### WSM-045: Only the newest 300 records are used
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Lists, search and totals stop at 300, while Basic sells 1,000 contacts.
- Cause: Fixed limit, no paging.
- Correction needed: Paging, server search and database totals.
- Evidence: app.js line 158
- Confidence: Confirmed in source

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
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Sales, support, finance, educators and department heads could not read team posts.
- Cause: The rule compares a table name with a role name.
- Correction needed: Correct the rule.
- Evidence: Local test of the copied rule for sales: denied
- Confidence: Confirmed by local test

### WSM-051: The server cannot save incoming messages or audit records
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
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
- STILL NEEDED: Saving incoming WhatsApp messages is WSM-041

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
- Correction status: OPEN
- Original finding: NOT IMPLEMENTED
- Existing: Two contacts share one number.
- Cause: No check, and phone numbers are stored in any format.
- Correction needed: Convert to international format, warn, and offer a merge.
- Evidence: Live app; server.js; schema.sql
- Confidence: Confirmed in source

### WSM-013: Demo products were added three times
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: 12 demo rows: 4 products x 3, all created within 9 seconds on 31 October.
- Cause: The button checks for existing samples, but likely against a list that had not refreshed yet, so quick repeated presses each added a set.
- Correction needed: Add samples once only; removal plan is in the implementation plan.
- Evidence: Live products table
- Confidence: Confirmed on live system

### WSM-014: Totals mix currencies
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The dashboard adds all opportunity values and labels the sum NGN. Reports labels it with the display currency.
- Cause: No currency on opportunities; amounts are summed directly.
- Correction needed: Add a currency to opportunities and total each currency separately.
- Evidence: app.js lines 166, 187, 244
- Confidence: Confirmed in source
- FILES CHANGED: public/app.js
- WHAT CHANGED AND WHY: Each currency is totalled separately.
- TEST: tests/dev/stage1-ui.test.js
- RESULT: Pass. Fails on old code
- STILL NEEDED: Opportunities still need their own currency column (Stage 4)

### WSM-015: Academy has no lessons
- Correction status: OPEN
- Original finding: PARTIALLY IMPLEMENTED
- Existing: 12 outlines only.
- Cause: Content never written.
- Correction needed: Write 12 lessons, exercises and progress tracking.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed

### WSM-016: Free plan limits disagree
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: The server enforces 50/50/50/10/15; README says 100/100/25/20/25.
- Cause: README is out of date.
- Correction needed: Use one shared plan file for server, page and documentation.
- Evidence: server.js; README
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227110000_plan_limits_and_ai_usage.sql
- WHAT CHANGED AND WHY: One limits table drives the database, server and usage page. The README still shows old numbers.
- TEST: stage2-access (every plan, every record type)
- RESULT: Pass
- STILL NEEDED: README update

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
- Correction status: OPEN
- Original finding: NOT IMPLEMENTED
- Existing: No server route exists. Only contacts can be exported.
- Cause: Never built.
- Correction needed: Self-service export and deletion that keeps lawful payment records.
- Evidence: server.js
- Confidence: Confirmed in source

### WSM-019: No saved time zone
- Correction status: OPEN
- Original finding: NOT IMPLEMENTED
- Existing: Dates use the browser time zone. The user_preferences table exists in SQL files but not in production.
- Cause: Migration not applied; no screen.
- Correction needed: Saved time zone per user, used for due dates and reminders.
- Evidence: app.js line 25; live table list
- Confidence: Confirmed in source

### WSM-020: Slow data loading
- Correction status: OPEN
- Original finding: SECURITY OR PERFORMANCE RISK
- Existing: 1.6 to 4.3 seconds a request.
- Cause: Likely: every record request makes two extra remote checks (user, then membership), and five lists load separately.
- Correction needed: Verify sign-in tokens locally and load lists together.
- Evidence: server.js; live timings
- Confidence: Seen in live app; source cause not confirmed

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
- Correction status: PARTLY CORRECTED IN DEVELOPMENT
- Original finding: BACKEND IMPLEMENTED: UI NOT COMPLETED
- Existing: No delete button exists. No route removes a member or changes a role.
- Cause: Never built.
- Correction needed: Add both, with confirmation.
- Evidence: app.js; server.js
- Confidence: Confirmed in source
- FILES CHANGED: supabase/migrations/20261227120000_roles_and_team.sql; server.js; public/app.js
- WHAT CHANGED AND WHY: Change a role, remove a person, leave a workspace. The last owner is protected.
- TEST: stage2-access, stage2-server, stage2-ui
- RESULT: Pass
- STILL NEEDED: Delete buttons for records are still missing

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
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: NZD, CHF, INR and ZAR can be picked for a workspace but the server refuses them.
- Cause: Different lists in page, server and database.
- Correction needed: One shared list.
- Evidence: Live form; server.js; SQL
- Confidence: Confirmed in source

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
- STILL NEEDED: 13 older test files only search the source for phrases, and many contradict the app. Retire them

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
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: "online_buyer", "Feature group B", public Implementation register.
- Cause: Raw values printed.
- Correction needed: Plain labels; register for owner only.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed

### WSM-022: Search & filtering is listed twice in the in-app register
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Duplicate row.
- Cause: Duplicate entry.
- Correction needed: Remove it.
- Evidence: Live app
- Confidence: Seen in live app; source cause not confirmed

### WSM-023: Getting started is marked Implemented but is a placeholder
- Correction status: OPEN
- Original finding: IMPLEMENTED BUT DEFECTIVE
- Existing: Wrong label.
- Cause: Status typed by hand.
- Correction needed: Build the page (WSM-008) and correct the label.
- Evidence: app.js line 37
- Confidence: Confirmed in source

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
- Correction status: OPEN
- Existing: A salesperson sees Add product, for example. The database refuses it with a clear message and nothing changes.
- Correction needed: Hide buttons by role.

### WSM-060: Plan checks are slow to fail during a database outage
- Severity: LOW
- Correction status: OPEN
- Existing: The database library retries for about 7 seconds before the user sees "please try again".
- Correction needed: Shorter retry.

### WSM-061: An unused second price list remains in the code
- Severity: LOW
- Correction status: OPEN
- Existing: billing-pricing.js is no longer used by the server; only an old test reads it.
- Correction needed: Remove it together with the old tests.
