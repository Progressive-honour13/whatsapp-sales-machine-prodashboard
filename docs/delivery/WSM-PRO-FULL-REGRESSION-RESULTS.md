# Complete test results

28 December 2026, version 0.17.0-dev. **All of this was run again today, on the final code.** Two complete runs: the first before, the second after the last corrections. No test was deleted or weakened. Where a rule changed (the affiliate window, the tour after set-up, the invitation), the test was changed to demand the new rule.

**409 passed, 0 failed, 1 skipped.** The skipped one is a helper that needs a file I do not have.

| Test file | Passed | Failed |
|---|---|---|
| known-defects | 7 | 0 |
| mandate-gaps | 11 | 0 |
| production-parity | 1 | 0 |
| public-site | 36 | 0 |
| stage1-ui | 8 | 0 |
| stage1 | 28 | 0 |
| stage10-journey | 10 | 0 |
| stage10-screens | 7 | 0 |
| stage10-webkit | 1 | 0 |
| stage11-audit | 7 | 0 |
| stage13-commerce | 28 | 0 |
| stage14-dashboards | 23 | 0 |
| stage15-commercial | 7 | 0 |
| stage16-security | 8 | 0 |
| stage18-crm | 7 | 0 |
| stage2-access | 35 | 0 |
| stage2-billing-db | 35 | 0 |
| stage2-migrations | 4 | 0 |
| stage2-server | 20 | 0 |
| stage2-ui | 8 | 0 |
| stage21-journeys | 21 | 0 |
| stage3-9-ui | 23 | 0 |
| stage4-7-db | 27 | 0 |
| stage4-9-server | 24 | 0 |
| stage8-billing-audit | 7 | 0 |
| tenant-isolation | 16 | 0 |

## Other checks

| Check | Result |
|---|---|
| Many people at once, PostgreSQL 16 | 30 of 30 |
| Backup and restore | 78 of 78 tables match |
| Today's live program on the upgraded database | 16 of 16 actions |
| Node.js 26.15.1 (your version) | 87 server tests and the Paystack practice run passed |
| WebKit, the engine inside Safari | Passed, desktop window |
| Known weaknesses in outside packages | 0 |

## New in this stage

stage18-crm (7), stage21-journeys (the 20 journeys), public pages with axe, and the widths 320 and 375 px for the app and all ten widths for the public site.

## What these tests cannot show

They run on my computer with stand-ins for Paystack, Meta, AI, Supabase sign-in and email. They do not prove that the real services answer in the same way.

## Run them yourself

`npm ci`, then `node --test tests/dev/` with a computer of more than 8 GB, or one file after another.
