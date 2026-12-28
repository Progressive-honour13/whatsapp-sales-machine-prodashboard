# Updated Database Migration Register

28 December 2026. **No migration has been applied to the live database. I did not connect to it.** They were run only on throw-away databases.

| No. | File in supabase/migrations | What it adds | Live |
|---|---|---|---|
| 1 | 20261227100000_workspace_billing | Plans, prices, orders, paid periods for each workspace | Not applied |
| 2 | 20261227110000_plan_limits_and_ai_usage | Plan limits and AI allowance | Not applied |
| 3 | 20261227120000_roles_and_team | Role rules, team, invitations | Not applied |
| 4 | 20261228100000_crm_core | Notes, stock, orders, documents, search | Not applied |
| 5 | 20261228110000_operations | Tickets, automations, notifications | Not applied |
| 6 | 20261228120000_whatsapp_inbox | WhatsApp numbers and messages | Not applied |
| 7 | 20261228130000_account_and_academy | Export, closing accounts, lessons | Not applied |
| 8 | 20261228140000_read_speed | Faster lists and access checks | Not applied |
| 9 | 20261228150000_bulk_capture_assignment | Bulk changes, shop enquiries, assignment | Not applied |
| 10 | 20261229100000_public_site | Public website, community, directory, referrals | Not applied |
| 11 | 20261230100000_commerce | Website sales, money book, affiliates, adverts | Not applied |
| 12 | **20261231100000_dashboards_and_reservations (new)** | Dashboard and administrator totals, advert places held during payment, partner applications, affiliate terms, five indexes | Not applied |
| 13 | **20261231110000_crm_customisation (new)** | Tags, extra fields, saved groups, own pipeline stages, forecast, purchase history, date of the affiliate click | Not applied |

Each has an undo file with the same name in supabase/rollback.

## Checked for number 12

- Runs after the eleven others on the exact structure of the live database, and on PostgreSQL 16
- Undo returns exactly the structure from before (compared line by line)
- Undo refuses to run once people have used it, so no application or paid place can be erased
- It deletes no table, no column and no record
- Two new tables: com_ad_reservations and com_partner_applications. Row security is on, and only the server can read them
- One new rule: the same advert, with the same link and first day, cannot be sent twice
- Backup and restore of the full database: all 75 tables match, with the same rules, triggers, indexes and functions
- Today's live server program was run on the upgraded database: all 16 everyday actions worked

## Checked for number 13

- Runs after the twelve others on the exact structure of the live database, and on PostgreSQL 16
- Undo returns exactly the structure from before, and refuses once a tag, field, group or own stage is in use
- It deletes no table and no record. One rule is replaced: the fixed list of stages becomes a check against the list of the workspace. Without an own list, the seven stages of today apply
- Three new tables: contact_fields, contact_segments and pipeline_stages. Row security is on
- Backup and restore: all 78 tables match. Today's live server: all 16 everyday actions worked on it

## Order and safety

Follow docs/BACKUP_AND_MIGRATION_RUNBOOK.md. First a backup and a tested restore, then files 1 to 13 in order, each only if the one before succeeded, then the new server. If something is wrong, put the old server back first. That alone is usually enough.
