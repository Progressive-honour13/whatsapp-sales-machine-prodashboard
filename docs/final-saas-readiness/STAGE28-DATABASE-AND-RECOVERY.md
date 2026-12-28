# Stage 28: database, backup and recovery

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **complete in development**, on PostgreSQL 16 on my test computer. **There is still no backup of the live database.**

## The most important finding: a restore opened closed doors (WSM-101, High)

A new Supabase project gives everyone full rights on every new table. A restore creates all tables anew. With the earlier procedure, the restored copy had **all 81 tables with rights for strangers**. The row rules still hid the records, but the first lock was gone, and people could have written again where only the server may write.

The earlier check did not see it, because it compared the records only.

**Now** the restore switches those default rights off first, and the check compares 418 lines of rights, rules and triggers as well. I added one wrong right on purpose, and the check found it.

## Structure

| | |
|---|---|
| Tables | 81, all with row rules and a primary key |
| Functions | 175. Strangers can call none; signed-in people 15 known helpers |
| Links between tables | 148 |
| Rights of strangers on tables | None |
| Database files | 16, in one order, each with an undo file |

Three files are new:

| No. | File | What |
|---|---|---|
| 14 | 20261231120000_payments_quotations_reports | Payments, quotations, due dates, reports, faster duplicate check |
| 15 | 20261231130000_mail | Email queue |
| 16 | 20261231140000_true_history | Only the server writes messages; true dates and authors; missing indexes |

- Undoing all 16 gives back exactly today's production structure
- The undo files refuse when people have already used the new features, so nothing is erased
- **Today's live program works on the new database:** 16 of 16 everyday actions

## Backup and restore, tested

1. Backup of a test database after the race tests
2. Restore into an empty database
3. **81 of 81 tables** the same, and all rights the same
4. A changed backup file is refused
5. A database that is not empty is refused

Commands: FINAL-DEPLOYMENT-AND-ROLLBACK-PLAN.md.

## Many people at once: 32 of 32

New: 30 people record the same payment, it counts once. 20 refunds at once, the money goes back once.

## Records after a restart

A forced stop in the middle of use, then a start: every record and figure was there.

## What is kept, and for how long

| | |
|---|---|
| Customer records | Until the workspace or account is deleted |
| Platform payments | Kept after deletion, without the person |
| Email queue | Text until sent, the rest 90 days |
| Activity record | Kept. No automatic limit yet: your decision |

## Not proven

- Backup and restore of **production**
- The same on a real Supabase project
