# Defect register

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Earlier defects, WSM-001 to WSM-096, stay in their own registers and are not repeated.

## Found and corrected in Stages 24 to 32

| No. | Severity | Defect | Proof |
|---|---|---|---|
| WSM-097 | High | "Paid" was only a choice, open to salespeople. No payment was recorded | stage24, tests 2 and 5 |
| WSM-098 | High | Orders could be marked paid, or repriced, directly in the database | stage24, test 5 |
| WSM-099 | High | Customer messages could be invented directly, passing the 24-hour and consent rules | stage29, test 1 |
| WSM-101 | High | A restored database gave strangers rights on all tables, and the check did not notice | dev/restore-check.sh |
| WSM-100 | Medium | Dates and authors could be changed directly | stage29, test 2 |
| WSM-102 | Medium | A quotation created an order, took stock and counted as unpaid | stage24, test 6 |
| WSM-103 | Medium | No outstanding invoices, due dates or received payments | stage24, test 2 |
| WSM-104 | Medium | Reports for one fixed period only, export only for contacts | stage24, tests 7 and 9 |
| WSM-105 | Medium | Slow duplicate check, and a slow dashboard with the new figures | STAGE30 |
| WSM-106 | Medium | No email from WSM Pro: invitations and plan notices | stage27, 7 tests |
| WSM-107 | Low | The activity record had no index | Database file 16 |
| WSM-108 | Low | The number of new notifications could vanish on a slow device | mandate-gaps, test 7, repeated under load |

I also made and corrected faults of my own while building: a date that stopped the documents page, a shortage of stock answered as a server fault, an accepted quotation labelled "Accepted by WhatsApp", and report tables cut off on a computer. Tests or pictures found them before delivery.

Corrected on 31 December 2026: WSM-211 to WSM-216, see docs/CORRECTION_REGISTER.md.

## Open

| Severity | Subject | Blocks |
|---|---|---|
| High | No live backup | Release |
| High | Real email not proven | Customers |
| Medium | WSM-097 to WSM-100 are in the live version | Solved by the release |
| Medium | Not tried on real Supabase, Render, Paystack, Meta | Release |
| Medium | Everyone in a workspace reads all its records | Your decision |
| Medium | No independent security test | Large sums |
| Medium | Real phones, iPhone, Firefox, screen readers, Windows | |
| Corrected | Signing out asked for the password: no longer, from 0.20.2-dev (WSM-208) | |
| Low | Platform activity list: some entries do not name the administrator | |
| Low | Attempt limits for each server | Second server |
| Low | Search across everything takes 1 second with 100,000 contacts | |
| Low | About 200 old unused files on GitHub | Your yes |

No known test fails.
