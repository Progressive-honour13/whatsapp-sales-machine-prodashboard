# Release and way back

**Prepared, not carried out.** Nothing here may start before you approve the seven points in WSM-PRO-PRODUCTION-READINESS-REPORT.md in writing.

The full commands are in docs/BACKUP_AND_MIGRATION_RUNBOOK.md. This is the order.

## Before the day
1. Test site made, your own test passed, Paystack test passed there
2. Mail service connected and proved with an outside address
3. Backup made and **restored on another computer**. Without the restore, stop
4. The live database still matches the known structure (dev/fingerprint.sql, reading only)

## On the day, at a quiet hour
5. Tell customers about 30 minutes of possible interruption
6. Make a second backup. Write down the time
7. Run the 13 database files in order. Stop at the first error: each file does everything or nothing
8. Today's live server keeps working on the new database, so there is no hurry between 7 and 9
9. Set the new settings in Render from docs/PRODUCTION_CONFIGURATION.md. Leave checkout, adverts, WhatsApp and search engines off
10. Release the approved commit
11. Open /api/health. It must show the approved version

## Straight after
12. Sign in, open the dashboard, contacts and one order. Compare the numbers with before
13. Add one test contact and delete it
14. Look at System health in /admin, and at the Render log, for 30 minutes
15. Look again after one hour and the next morning

## Way back
- **First step, always: put the previous version back in Render** (Deploys, Rollback). The old server works on the new database: all 16 everyday actions worked with today's live program
- Database: only if really needed, run the undo files in reverse, starting with 20261231110000. They refuse when people have already used the new features, so that nothing is erased. Then correct forward instead
- Last way: restore the backup. Everything written after it is lost. Only with your separate yes

**Go back when** people cannot sign in for more than 10 minutes, numbers differ from before, or one company sees another's records. In the last case, close the site first.
