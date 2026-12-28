# Outstanding blockers and defects

28 December 2026, version 0.17.1-dev.

## Blocks a public release

| No. | Blocker | Who |
|---|---|---|
| 1 | The new version has never run on a real server with a real Supabase project | You: allow a test site |
| 2 | No backup of the live database, and no proof that it can be restored | You |
| 3 | Confirmation emails may not reach real customers | You: mail service and domain |
| 4 | No payment tested with the real Paystack | You: test key |
| 5 | Legal pages not read by a lawyer | You |
| 6 | The database plan: a free one has no automatic backups and can pause | You |
| 7 | Your own acceptance test | You, on the test site |

Only 1 is needed for a controlled test. All seven are needed before customers.

## Corrected in this stage

| No. | Severity | Page | Defect |
|---|---|---|---|
| WSM-091 | High | Sign-in | A test site would have used the live database for sign-in |
| WSM-092 | Medium | Sign-in | Sign-in program loaded from an outside address |
| WSM-093 | Medium | Academy | A 2.8 MB picture for a small circle. Now 8 KB |
| WSM-094 | Low | Reports | Table headings broken in the middle of a word |
| WSM-095 | Medium | Commercial settings | Label described the old affiliate rule |
| WSM-096 | Low | Audit logs | Changes shown as raw code |

## Open, not blocking a test

| Severity | Subject |
|---|---|
| Medium | Everyone in a workspace reads all its records: your decision |
| Medium | Independent security test |
| Medium | Real phones, iPhone Safari, Firefox, slow networks and screen readers not tried |
| Low | Newsletter and reminders by email, one-step WhatsApp sign-up, Academy video and certificates: not built |
| Low | Administrator pages and long texts only in English; translations not checked by native speakers |
| Low | Audit logs do not show who made the change, only what and when |
| Low | About 200 old files in the repository that the new version does not use |

No known test fails.
