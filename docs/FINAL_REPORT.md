# WSM Pro: final development report

27 December 2026. Version 0.12.0-dev, branch dev/global-saas.

**Verdict: the development work is finished and tested. It is NOT ready to go live until the steps in section 14 are done by you.**

Stages 0 to 2 are on GitHub. Stages 3 to 11 are committed in Claude's workspace only and still have to be copied to GitHub.

## 1. What was built
- Contacts, opportunities, tasks, products and templates: paged lists, search, filters, edit, delete, duplicate check, merge, notes and history
- Orders with stock, quotations, invoices, receipts and a public shop page
- Support tickets, automatic follow-up tasks, notifications, reports and business insights
- WhatsApp inbox where each business connects its own number
- Academy: 12 written lessons with exercises and quizzes. No videos
- Five translated languages, saved time zones and currencies
- Password recovery, sign-out of other devices, exports, workspace and account deletion

## 2. Stage by stage
- Stage 0, baseline and safety: complete
- Stage 1, urgent risks: complete
- Stage 2, billing, limits, roles: complete
- Stage 3, team and security: complete. Buttons now follow each role, as the database already did
- Stage 4, CRM and sales: complete. The 300-record limit is gone
- Stage 5, international: complete, with one limit: longer help text, lessons and the plans page stay in English
- Stage 6, WhatsApp and AI: complete against simulated providers. No real message was sent
- Stage 7, remaining pages: complete. No placeholder pages remain
- Stage 8, billing check: complete. 40 simulated customers made random purchases, waits and refunds. None received more than they paid for
- Stage 9, account and privacy: complete. The policy texts are drafts for you to finish
- Stage 10, full testing: complete, within the limits in section 5
- Stage 11, release review: complete. Done by the same assistant that wrote the code, not by an outsider

## 3 and 4. Defects
The full list is docs/CORRECTION_REGISTER.md: 71 issues.
- Corrected in development and tested, not live: 59
- Partly corrected: 4
- Not applicable: 3
- Open: 5

Ten were found during these stages. The most serious: products added to an order at price 0, STOP messages missed when followed by a full stop, and a password box that could not be reached when deleting a workspace. All ten are fixed.

## 5. What remains, and what is not proven
Waiting for you:
- No production backup exists yet (WSM-027)
- Demo products still await your approval to archive (WSM-013)
- Two older Render apps are still public (WSM-052)
- Unused keys are still stored in Render (WSM-055)
- 13 old test files, billing-pricing.js and the root app.js are unused and need your agreement to delete (WSM-053, 057, 061)
- AI provider terms are not confirmed (WSM-049)
- Older database files in the repository still need tidying (WSM-035)

Not proven, because the real service was never used:
- A real Paystack test purchase, refund and dispute
- A real WhatsApp number and Meta's approval
- A real password-reset email
- Real AI answers from the new screens

Not tested: Firefox, real phones, screen readers, and speed on Render and Supabase. Translations have not been read by native speakers. There is no email or phone notification, and no automatic backup.

## 6. Test results
- 261 automated checks run, 261 passed, 1 screenshot helper skipped
- 15 checks with 20 to 40 connections at once on real PostgreSQL, all passed. Example: 40 orders for the last 10 items gave exactly 10 orders
- One unbroken customer journey from workspace set-up to closing the account, including a database outage
- Today's live server was run on the upgraded database: the 16 everyday actions tried all worked
- Known security flaws in installed packages: 0

## 7. Database files, in order
1. 20261227100000_workspace_billing
2. 20261227110000_plan_limits_and_ai_usage
3. 20261227120000_roles_and_team
4. 20261228100000_crm_core
5. 20261228110000_operations
6. 20261228120000_whatsapp_inbox
7. 20261228130000_account_and_academy
8. 20261228140000_read_speed

Each has an undo file. Undoing all eight was tested and returns exactly today's structure.

## 8. Security and separation between customers
- Every table has row security. Signed-out visitors have no rights on any table or function
- Only five kinds of address work without sign-in: the health check, the Paystack and WhatsApp notices, the public shop page and the web pages themselves
- Paystack and WhatsApp notices must carry a valid signature
- One business cannot read, change or link to another's records. This was tested in the database, on the server and on the pages
- WhatsApp tokens are encrypted and never shown
- Text that tries to run as code was shown as plain text on every page
- Remaining risk: no outside security review has been done

## 9. Speed and screen sizes
With 100,000 contacts, the largest plan, on a test computer:
- First page of contacts: 24 ms
- Dashboard totals: 0.6 seconds
- Search everything: 1.2 seconds, down from 7.8
- Very last page of contacts: 0.9 seconds

Every page fits at 1366, 820, 375 and 320 pixels wide in Chrome. Pages were also checked in dark look, in Arabic, and in WebKit, the engine inside Safari. On the free Render plan the site still sleeps and takes over 20 seconds to wake.

## 10. Commits
On GitHub: Stages 0 and 1 (28 commits, 08df9f7 to 4943a23) and Stage 2 (45 commits, 1b773a1 to c10191a).
Not on GitHub yet, in Claude's workspace:
- cb9ba30 Stages 3-4: CRM core, duplicates, notes, paging and search in the database (WSM-012,014,019,037,039,045)
- 86f05b6 Stage 4: orders, stock, documents, support, automation, shop and reports (WSM-008,070)
- 440e3ad Stage 6: per-workspace WhatsApp inbox, delivery status and opt-out (WSM-041,051,062)
- 30f40ba Stages 7 and 9: Academy lessons, account and workspace deletion (WSM-015,018,063)
- 6c4dc60 Stage 10: read speed for large workspaces (WSM-020,071)
- 8caf316 Stages 3-9: server routes for all new features (WSM-060)
- 2333e90 Stages 3-9: working pages, five translations, password recovery, role-aware buttons (WSM-007,008,021-023,036,059,065-069)
- d5257e2 Development database, simulated providers, browser helper, concurrency and performance scripts
- e5d6c49 Stages 3-10: tests for pages, server, database, billing audit, journey, screens and WebKit
- 70dbb8e Stage 11: defect register, runbook, production settings and README
These numbers will change when the files are copied to GitHub.

## 11 to 13. What was not touched
- Main branch: not changed by this work. Last checked at the start of these stages, at commit 9ebf16d. It could not be checked again at the end, because the browser was not connected
- Production Supabase: nothing was run on it
- Render: nothing was deployed or changed
- Pull request #2: not merged
- No payment, purchase or paid service

## 14. Is it ready for production?
Not yet. These must come first:
1. Copy Stages 3 to 11 to GitHub and check them there
2. You make a production backup and prove it restores
3. You try it on a separate test site
4. You finish the terms and privacy text with your business name, contact and country, ideally with a lawyer
5. One real Paystack test purchase and refund, before checkout opens
Checkout and WhatsApp can stay closed for the first release.

## 15. Exact release steps, each needing your approval
1. Back up production: docs/BACKUP_AND_MIGRATION_RUNBOOK.md, parts 1 and 2
2. Choose a quiet hour and tell your users
3. Confirm production still matches the baseline (runbook part 3)
4. Run the eight database files in order. Stop at the first error
5. In Render, set WSM_PLATFORM_ADMIN_USER_IDS. Leave the checkout and WhatsApp switches empty
6. In Supabase, allow your site address for password-reset links
7. Open a new pull request from dev/global-saas to main, review it and merge it. Render then deploys by itself. Do not use pull request #2
8. Check /api/health shows the new version. Sign in, add and delete a test contact, reset a password, and sign in as a non-owner
9. If anything is wrong, roll Render back to the previous deploy. The old version was tested on the new database
10. Later and separately: open checkout, then WhatsApp
