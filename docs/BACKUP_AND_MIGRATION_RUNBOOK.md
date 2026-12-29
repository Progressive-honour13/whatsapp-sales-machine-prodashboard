# Production backup and billing migration

NOTHING HERE HAS BEEN RUN ON PRODUCTION. You run it, in your own terminal, after approving it. Never paste a password into a chat, a file or GitHub.

## Part 1: Back up (read-only, safe to run now)
You need a computer with PostgreSQL 17 client tools (pg_dump --version must say 17 or higher) and this repository's `dev` folder. On Windows, use WSL or Git Bash.

1. In Supabase, open your project, press Connect, and copy the Session pooler address. It contains [YOUR-PASSWORD] as a placeholder. If you do not know the password, resetting it is safe for WSM Pro (the app uses keys, not this password), but it breaks any other tool that uses it.
2. In your terminal, type this and press Enter. Then paste the address with your real password and press Enter. Nothing is shown on screen:
   `read -rs DATABASE_URL && export DATABASE_URL`
3. Run: `bash dev/backup.sh ~/wsm-backup-1`
4. You should see "Backup written to". Expect these row counts in counts.txt, or more if customers have been active: workspaces 5, workspace_members 6, contacts 10, products 14, tasks 2, message_templates 2, opportunities 2.
5. Close the terminal, which forgets the password.
6. The folder holds customer data. Keep one encrypted copy off this computer. Never upload it to GitHub.

## Part 2: Prove the backup restores
A backup that has not been restored is not a backup. Use an empty PostgreSQL 17 on your own computer:
1. `createdb wsm_check && psql -d wsm_check -f dev/supabase-shim.sql`
2. `bash dev/restore-check.sh ~/wsm-backup-1 postgresql:///wsm_check`
3. It must say RECORDS VERIFIED, RIGHTS VERIFIED and, last, RESTORE VERIFIED. Always restore with this script: without it, a Supabase project gives strangers rights on the restored tables

If sign-in accounts fail to restore because Supabase has more columns than the test copy, stop and tell Claude the message. It contains no password.

## Part 3: Database upgrade (needs separate approval)
Order matters. Run each file only if the one before it succeeded. Each file is all-or-nothing.
1. supabase/migrations/20261227100000_workspace_billing.sql
2. supabase/migrations/20261227110000_plan_limits_and_ai_usage.sql
3. supabase/migrations/20261227120000_roles_and_team.sql
4. supabase/migrations/20261228100000_crm_core.sql
5. supabase/migrations/20261228110000_operations.sql
6. supabase/migrations/20261228120000_whatsapp_inbox.sql
7. supabase/migrations/20261228130000_account_and_academy.sql
8. supabase/migrations/20261228140000_read_speed.sql
9. supabase/migrations/20261228150000_bulk_capture_assignment.sql
10. supabase/migrations/20261229100000_public_site.sql
11. supabase/migrations/20261230100000_commerce.sql
12. supabase/migrations/20261231100000_dashboards_and_reservations.sql
13. supabase/migrations/20261231110000_crm_customisation.sql
14. supabase/migrations/20261231120000_payments_quotations_reports.sql
15. supabase/migrations/20261231130000_mail.sql
16. supabase/migrations/20261231140000_true_history.sql
17. supabase/migrations/20270101100000_service_fee.sql
18. supabase/migrations/20270101110000_academy_courses.sql
19. Release the new server straight afterwards. Today's live server was tested on the upgraded database: reading, adding, editing, team pages and new workspaces all work. From step 3, team roles already apply.

Checked on 29 December 2026: the live structure still matches the baseline in all eight parts, and no live record breaks a new rule. dev/rehearse-upgrade.mjs applies all eighteen steps to a private copy, compares every record, and undoes them.

Before step 1, confirm production still matches the baseline: run dev/fingerprint.sql (read-only) and compare it with tests/dev/production-parity.test.js. If any line differs, stop.

What people will notice: sales, support and other roles can no longer delete records; auditors become read-only; owners see their whole team. Workspaces over a limit keep everything but cannot add more. Existing workspaces start with country NG and time zone Africa/Lagos, which owners can change.

## Part 4: Undo
First roll Render back to the previous deploy. That alone is usually enough, because the old server works on the new database.
To undo the database too, run the matching files in supabase/rollback in REVERSE order, starting with 20270101110000. Two of them refuse to run once a service fee has been paid or a student has progress, so that nothing is lost. Tested: this returns exactly today's structure. The files for website sales, the public website, notes, orders, documents, tickets and team posts refuse to run once customers have used those features, so their work cannot be erased by accident. So do the files for customer payments and for returned emails. The last file refuses to run once a plan payment is recorded, so payment records cannot be erased by accident. After that point, fix forward or restore the backup.

## Part 5: Opening checkout (needs separate approval)
1. Use Paystack TEST keys on a separate test site first, and complete one test purchase and one test refund.
2. In Paystack, set the webhook address to https://YOUR-SITE/api/webhooks/paystack
3. Set WSM_CHECKOUT_ENABLED to true.
