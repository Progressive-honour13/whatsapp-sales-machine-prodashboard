# Test results

28 December 2026, version 0.18.0-dev, branch dev/global-saas. One complete run on the final code, file after file.

**434 passed, 0 failed, 1 skipped.** The skipped one only takes pictures and checks nothing.

| File | Passed | Failed | What |
|---|---|---|---|
| known-defects | 7 | 0 | Old faults of the live structure, as a comparison |
| mandate-gaps | 11 | 0 | Small rules from your earlier assignments |
| production-parity | 1 | 0 | The test database equals production’s recorded structure |
| public-site | 36 | 0 | Public website |
| stage1-ui | 8 | 0 | Sign-in, pages, currencies |
| stage1 | 28 | 0 | Server basics |
| stage10-journey | 10 | 0 | From registration to closing an account |
| stage10-screens | 7 | 0 | Every page on computer, tablet and phone |
| stage10-webkit | 1 | 0 | A second browser engine, where installed |
| stage11-audit | 7 | 0 | Rules found in the first audit |
| stage13-commerce | 28 | 0 | Website sales, affiliates, adverts |
| stage14-dashboards | 23 | 0 | Dashboards, menus, accessibility, ten widths |
| stage15-commercial | 7 | 0 | Commercial switches |
| stage16-security | 10 | 0 | Attacks and limits |
| stage18-crm | 7 | 0 | Tags, fields, groups, stages, forecast |
| stage2-access | 35 | 0 | Ten roles on every kind of record |
| stage2-billing-db | 35 | 0 | Plans, payments, refunds |
| stage2-migrations | 4 | 0 | All 16 database files, forward and back |
| stage2-server | 20 | 0 | Billing through the server |
| stage2-ui | 8 | 0 | Billing pages |
| stage21-journeys | 21 | 0 | Twenty user journeys |
| stage24-data-integrity | 12 | 0 | **New:** true figures, money, three companies |
| stage27-mail | 7 | 0 | **New:** email |
| stage29-true-history | 4 | 0 | **New:** direct database access, every address |
| stage3-9-ui | 23 | 0 | Customer pages |
| stage4-7-db | 27 | 0 | Records, orders, WhatsApp rules |
| stage4-9-server | 24 | 0 | The same through the server |
| stage8-billing-audit | 7 | 0 | Checks of money records |
| tenant-isolation | 16 | 0 | Two companies in the database |

## Other checks

| Check | Result |
|---|---|
| Races on PostgreSQL 16 | 32 of 32 |
| Backup and restore: records | 81 of 81 tables |
| Backup and restore: rights and rules | 418 of 418 lines |
| Today's live program on the new database | 16 of 16 actions |
| Your 20 acceptance steps on the packed test site | 20 of 20, step 19 after a forced stop |
| New test site over the data of the 0.17.1 package | Records and income the same |
| Speed with 100,000 contacts | STAGE30 |
| Known weaknesses in outside packages | 0 |

## Failures on the way

Every failure was looked into. These changed the program or a test:

| What failed | Cause | Done |
|---|---|---|
| 12 new tests, first run | Two real faults: dates on the documents page; stock shortage answered as a fault | Program corrected |
| Rights of roles, separation of companies | The old tests expected that people may write messages directly | Tests made **stricter**: all ten roles are refused |
| Three journeys | They chose "Paid" in a list, which is gone | They now record and confirm money |
| Empty dashboard | New wording | Test text changed |
| Notification number missing, only on a busy computer | A real fault: drawing the menu again wiped it | Program corrected, six of six under load |
| Screens on a computer | My rule for table cells pushed long names away | Program corrected |

## Not tested

Real Supabase, Render, Paystack, Meta, Resend and AI. Windows, real phones, iPhone Safari, Firefox, screen readers, slow networks. Your own acceptance.
