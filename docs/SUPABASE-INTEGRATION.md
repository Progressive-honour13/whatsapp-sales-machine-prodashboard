# Supabase integration

31 December 2026. Project whatsapp-sales-machine-prodashboard. The live database was read, not changed.

Result: program and live database fit together. All 106 database functions and all 52 tables that the program calls exist there. The new program has not yet run against the live database: that is the first check after a release.

"Tested" means a private copy with the same structure and access rules.

| No. | Subject | State |
|---|---|---|
| 1 | Address | From SUPABASE_URL on the server. The browser gets it from /config.js. Staging refuses to start if a real Supabase is set |
| 2 | Sign-in | Tested. On the live project, the owner's sign-in and a reset email worked |
| 3 | Database connection | Tested, also when the database is down |
| 4 | Profile | Kept in the sign-in record and user_preferences. Tested |
| 5, 6 | Workspace and members | Tested, with invitations and handover |
| 7 | Roles | Ten roles, checked by server and database. Tested |
| 8 | Access rules | On for every table. 67 rules, identical on live |
| 9, 10, 11 | Functions, triggers, indexes | 187, 90 and 212, identical on live. No invalid index |
| 12, 13 | Storage and files | Not used. Import files are read in the browser. Exports are made on request |
| 14, 15 | Subscriptions and payments | Tested with a simulated Paystack. 0 orders on live |
| 16 | Academy | 12 courses, 69 modules, own progress for each student. Tested |
| 17 | Separation of customers | Tested through the server and with direct database access |
| 18 | API | Each route checks sign-in, workspace, role and input |
| 19 | Errors | Clear messages. Details go only to the server log |
| 20 | Backup and recovery | One backup of 29 December, restored as a test. No automatic backup: open |

## Modules

| Module | Main tables | Tested |
|---|---|---|
| Dashboard | Counts from all tables through functions | Yes |
| Leads and contacts | contacts, contact_fields, contact_segments, record_notes | Yes |
| Sales pipeline | opportunities, pipeline_stages | Yes |
| Tasks and follow-ups | tasks | Yes |
| Message templates | message_templates | Yes |
| Customer support | support_tickets, ticket_replies | Yes |
| Products and operations | products, stock_movements, orders, order_items, wsm_documents, wsm_payments | Yes |
| AI sales assistant | AI usage by month | With a simulated AI service |
| Team and permissions | workspace_members, wsm_workspace_invites, audit_events | Yes |
| WhatsApp inbox | conversations, messages | With a simulated Meta. Sending is closed |
| Academy | academy_categories, academy_courses, academy_lessons, academy_lesson_progress, academy_progress | Yes |
| Billing | wsm_billing_orders and entitlements | With a simulated Paystack |

The program holds no invented records. Stand-ins for outside companies exist only under dev/ and are loaded only by staging and tests.

## Database changes waiting

None. The new version 0.21.0 needs no database step.
