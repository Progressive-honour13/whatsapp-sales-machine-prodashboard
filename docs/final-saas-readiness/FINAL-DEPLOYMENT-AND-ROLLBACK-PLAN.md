# Release and way back

28 December 2026, version 0.18.0-dev, branch dev/global-saas. **Prepared, not carried out.** Nothing starts before your written yes for one exact version.

## Before the day

1. Your acceptance test and the test site have passed
2. Email reaches an address outside your team
3. **Backup and restore are proven** (below)
4. The live structure still matches: `dev/fingerprint.sql`, reading only

## Backup and restore

Needs PostgreSQL 17 tools. The address of the database goes into your terminal only, never into a file or the chat.

```
DATABASE_URL=... bash dev/backup.sh backup-folder
bash dev/restore-check.sh backup-folder "address of a NEW, EMPTY project"
```

It must end with **RECORDS VERIFIED**, **RIGHTS VERIFIED** and **RESTORE VERIFIED**. If one is missing, stop. **Never restore without this script:** a plain restore gives strangers rights on the tables (WSM-101).

The folder holds customer data. Keep it private. Never put it on GitHub.

## On the day, at a quiet hour

5. Tell customers: about 30 minutes
6. Second backup. Write down the time
7. Run the 16 files of `supabase/migrations` in order of their names. Stop at the first error. Each file does everything or nothing
8. The live program keeps working on the new database: 16 of 16 everyday actions
9. New settings in Render: docs/PRODUCTION_CONFIGURATION.md. **Leave off:** checkout, adverts, WhatsApp, search engines, email until proven
10. Release the approved version
11. /api/health shows the approved version

## Straight after

12. Sign in. Compare contacts, orders and **income figures** with the notes from before
13. Add one test contact, and delete it
14. System health and the Render log, for 30 minutes, after one hour, and the next morning

## Way back

1. **First, always:** Render, Deploys, Rollback to the previous version
2. Database: only if really needed. Run the undo files in `supabase/rollback` in reverse, starting with 20261231140000. They refuse when new features have been used. Then correct forward
3. Last way: the backup. Everything written since is lost. Only with your separate yes

**Go back when** people cannot sign in for 10 minutes, figures differ, or one company sees another's records. In the last case, close the site first.
