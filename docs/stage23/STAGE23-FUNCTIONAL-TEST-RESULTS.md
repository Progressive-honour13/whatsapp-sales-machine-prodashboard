# Functional test results

28 December 2026, version 0.17.1-dev. Run today on exactly the code in commit 11e1d61.

## 1. Automated tests

**411 passed, 0 failed, 1 skipped, in 26 files.** Each test is counted once, from one run. Two of the 411 are wrappers: they group the 20 journeys and the 9 steps of an older journey, so there are 409 separate checks. The skipped one only makes pictures.

| File | Passed | Failed | Skipped |
|---|---|---|---|
| known-defects | 7 | 0 | 0 |
| mandate-gaps | 11 | 0 | 0 |
| production-parity | 1 | 0 | 0 |
| public-site | 36 | 0 | 0 |
| stage1-ui | 8 | 0 | 0 |
| stage1 | 28 | 0 | 0 |
| stage10-journey | 10 | 0 | 0 |
| stage10-screens | 7 | 0 | 0 |
| stage10-webkit | 1 | 0 | 0 |
| stage11-audit | 7 | 0 | 0 |
| stage13-commerce | 28 | 0 | 0 |
| stage14-dashboards | 23 | 0 | 0 |
| stage15-commercial | 7 | 0 | 0 |
| stage16-security | 10 | 0 | 0 |
| stage18-crm | 7 | 0 | 0 |
| stage2-access | 35 | 0 | 0 |
| stage2-billing-db | 35 | 0 | 0 |
| stage2-migrations | 4 | 0 | 0 |
| stage2-server | 20 | 0 | 0 |
| stage2-ui | 8 | 0 | 1 |
| stage21-journeys | 21 | 0 | 0 |
| stage3-9-ui | 23 | 0 | 0 |
| stage4-7-db | 27 | 0 | 0 |
| stage4-9-server | 24 | 0 | 0 |
| stage8-billing-audit | 7 | 0 | 0 |
| tenant-isolation | 16 | 0 | 0 |

Changed since the last run: two checks added. The browser tests no longer use stand-ins for the sign-in settings and the sign-in program, and no longer switch off the page's content rules. No check was removed or weakened.

## 2. Other checks run today

| Check | Result |
|---|---|
| Browser complaints on 202 pages: customer, administrator, public | None: no script error, no missing file |
| Many people at once, PostgreSQL 16 | 30 of 30 |
| Backup and restore on a test database | 78 of 78 tables match |
| Today's live program on the upgraded test database | 16 of 16 actions |
| Undo of all 13 database files | Exactly the structure from before |
| Files on GitHub against my copy | 207 of 207 identical before this stage, then the changed files again |

## 3. By subject

| Subject | Tested by | Result |
|---|---|---|
| Registration, sign-in, password recovery | journeys 2 and 3, stage4-9-server | Passed. Real email: not performed |
| Workspaces, switching, invitations | journeys 4 and 15, stage2-access | Passed |
| Role permissions | stage2-access, stage14-dashboards | Passed |
| Contacts, leads, pipeline | journeys 6 to 8, stage18-crm, stage4-7-db | Passed |
| Tasks and reminders | journeys 9 and 11 | Passed, inside the app only |
| WhatsApp inbox | journey 10, stage4-9-server | Passed with a stand-in |
| AI assistant | stage4-9-server, stage14-dashboards | Passed with a stand-in |
| Products, orders, checkout | journeys 12, 13 and 17, stage2-billing-db | Passed. Payment with a stand-in |
| Academy | journey 16, stage13-commerce | Passed |
| Affiliates | stage15-commercial, stage18-crm | Passed |
| Advertising, directory, memberships | stage13-commerce, stage15-commercial | Passed |
| Customer dashboard, administration | stage14-dashboards, journeys 19 and 20 | Passed |
| Website and its editing desk | public-site | Passed |
| Privacy, export, deletion | stage4-9-server, stage16-security | Passed |
| Security | stage16-security, tenant-isolation | Passed |
| Ten screen widths, keyboard, accessibility check | stage14-dashboards, public-site | Passed |
| Links, search, titles, site map, robots | public-site | Passed |

## 4. Done by eye

I looked at 37 pictures. This found four defects that no automatic test had found (WSM-093 to WSM-096).

## 5. Simulated

Paystack, WhatsApp, AI, lead search, and Supabase sign-in. Stand-ins answered in the published format.

## 6. Real outside services tested

None.

## 7. Not performed

Real email, real payment, real WhatsApp and AI; Render; a real Supabase project; real phones; Safari on an iPhone (only its engine, on a desktop); Firefox; slow networks; a screen reader; an independent security test; your acceptance test.
