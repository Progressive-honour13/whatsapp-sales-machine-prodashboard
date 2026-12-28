# Database file audit

28 December 2026. Done on PostgreSQL 16.16 and 17.5, on my computer. **I did not connect to production Supabase.**

## Register

| No. | Migration | Purpose | Rollback available | Production applied? |
|---|---|---|---|---|
| 1 | 20261227100000_workspace_billing | Plans, prices, orders, activation | Yes, tested | Not applied, see below |
| 2 | 20261227110000_plan_limits_and_ai_usage | Limits, AI allowance | Yes, tested | Not applied, see below |
| 3 | 20261227120000_roles_and_team | Roles, invitations | Yes, tested | Not applied, see below |
| 4 | 20261228100000_crm_core | Contacts, pipeline, notes, merging | Yes, tested | Not applied, see below |
| 5 | 20261228110000_operations | Orders, stock, documents, support | Yes, tested | Not applied, see below |
| 6 | 20261228120000_whatsapp_inbox | WhatsApp numbers and messages | Yes, tested | Not applied, see below |
| 7 | 20261228130000_account_and_academy | Account deletion, lesson progress | Yes, tested | Not applied, see below |
| 8 | 20261228140000_read_speed | Faster access checks | Yes, tested | Not applied, see below |
| 9 | 20261228150000_bulk_capture_assignment | Bulk changes, shop questions | Yes, tested | Not applied, see below |
| 10 | 20261229100000_public_site | Website, community, directory | Yes, tested | Not applied, see below |
| 11 | 20261230100000_commerce | Sales, memberships, affiliates, adverts | Yes, tested | Not applied, see below |
| 12 | 20261231100000_dashboards_and_reservations | Dashboards, held advert places | Yes, tested | Not applied, see below |
| 13 | 20261231110000_crm_customisation | Tags, fields, stages, forecast | Yes, tested | Not applied, see below |

**About production. Verified:** on 26 December the live structure was read, without changes, and held none of these 13. **Reported, not checked today:** I have applied none since, and the live program is still 0.9.49. Somebody else could have changed it. Before a release, compare again with dev/fingerprint.sql, which only reads.

## Checked by running

| Check | Result |
|---|---|
| Order and dependencies | All 13 run in name order on the exact live structure of 26 December. Each stops at its first error |
| Each file does all or nothing | Yes, each is one transaction |
| Undo of all 13, last to first | The structure is again exactly the one from before file 1 |
| Undo after use | Refused where people's work would be lost |
| Test database against the PostgreSQL 16 result | Same columns, rules, indexes, functions and triggers. Two differences only in how versions print: a time zone, and one extra right that version 17 lists |
| Tables | 78, row security on for 78 |
| Row policies | 73. One lets every signed-in person read: the list of currencies |
| Tables without a policy | 50. On purpose: only the server can reach them |
| Foreign keys | 142, all valid |
| Indexes | 184, all valid |
| Functions | 158. All 140 with raised rights have a fixed search path |
| Reachable by a visitor who is not signed in | No table and no function |
| Raised-rights functions a signed-in person can call | 6: five access checks and “create my workspace” |
| Works with today's live program | 16 of 16 everyday actions, in Stage 22. The files have not changed since |

## Could anything be destroyed?

No file drops a table or a column, or deletes records while it runs. The deletions I found are inside functions that run later, when a person asks (delete, merge, close account) or when old enquiries reach six months.

One rule is replaced in file 13: the fixed list of pipeline stages becomes the workspace's own list. The seven stages of today stay valid.

## Note, low importance

About 45 links to a person or record (for example, who created a task) have no index of their own. It costs time only when an account is deleted. I changed nothing.
