# Stage 17: Release readiness

28 December 2026. Branch dev/global-saas, 0.16.0-dev.

**Ready for your review. NOT ready for release.** The development work is complete and tested on my side. Six steps outside development remain.

## What stands between this and a release

| Step | Who | State |
|---|---|---|
| 1. Backup of the live database, and a tested restore | You | Not done. No backup exists |
| 2. Paystack test with your test key | You | Program ready |
| 3. A run on a test site, with real sign-in emails | You approve, I prepare | Not started |
| 4. Terms read by a lawyer; refund days chosen | You | Open |
| 5. Written approval to apply 12 database files and release | You | Not given |
| 6. Release, then check the live site | Together | Not started |

## Integration review

- **One of each thing.** The revenue and website desks existed in the customer menu and in the plan for the console. They now exist only at /admin. One payment path, one order table and one money book serve all sales
- **Links.** A test reads every menu entry, page link and button in the code. Each leads to a page or an action that exists. 52 administrator pages were opened one by one
- **Permissions.** The menus, the server and the database agree. The roles page is read from the database
- **Totals.** Orders, money book and commissions agree to the kobo. System health shows this check to the owner
- **Settings.** The proposed terms stand in one file and are copied only when you ask. No price or rate is active
- **Status words** are the same in lists, filters and badges

## Database

Twelve files, all with undo files. See UPDATED-DATABASE-MIGRATION-REGISTER.md.

## Correction register

71 corrected in development, 2 partly, 0 open without an owner, 3 not applicable. 6 wait for your approval, 2 for a production step, 4 for an outside provider. See UPDATED-CORRECTION-REGISTER.md.

## If a release goes wrong

Put the previous Render deploy back. Today's live server was tested on the upgraded database and works. The database usually needs no undo.

## Production

Not modified. I did not deploy, did not connect to the live database, did not change settings, did not open checkout and did not move money.
