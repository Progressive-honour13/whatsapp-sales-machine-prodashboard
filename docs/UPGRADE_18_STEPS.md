# The 18 database steps, one by one

Generated on 29 December 2026 by comparing the database before and after each file. NOT APPLIED to the live project.

## Step 1: Subscriptions, orders, refunds and disputes for WSM Pro plans, checked on the server.

- **File:** `supabase/migrations/20261227100000_workspace_billing.sql` (SHA-256 starts `1629978d96bc83ef`)
- **Why it is needed:** The Pricing and Billing pages have nowhere to store a purchase today.
- **Must come after:** Nothing before it.
- **New tables (5):** `wsm_billing_events`, `wsm_billing_orders`, `wsm_plan_prices`, `wsm_plans`, `wsm_subscription_periods`
- **Also adds:** 14 functions, 9 indexes
- **Live objects replaced or removed:** functions `activate_wsm_paystack_payment`, `set_workspace_id_from_membership`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** A live Paystack payment arriving through the old function, which this step removes. The live project has no subscriptions, so none is expected.
- **Undo:** `supabase/rollback/20261227100000_workspace_billing.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_billing_events') is not null;` must say true. Today it says false

## Step 2: Plan limits and monthly AI allowances, enforced by the database.

- **File:** `supabase/migrations/20261227110000_plan_limits_and_ai_usage.sql` (SHA-256 starts `a71395a48fd282a6`)
- **Why it is needed:** Without it, limits exist only on screen.
- **Must come after:** Step 1.
- **New tables (2):** `wsm_ai_drafts`, `wsm_plan_limits`
- **Also adds:** 5 functions, 5 indexes, 5 triggers
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. A workspace over a limit keeps everything but cannot add more.
- **Undo:** `supabase/rollback/20261227110000_plan_limits_and_ai_usage.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_ai_drafts') is not null;` must say true. Today it says false

## Step 3: What each team role may do, enforced by the database; safer invitations.

- **File:** `supabase/migrations/20261227120000_roles_and_team.sql` (SHA-256 starts `1dcd602a69f56a45`)
- **Why it is needed:** Today any member can delete any record.
- **Must come after:** Step 2.
- **New tables (1):** `wsm_role_permissions`
- **Also adds:** 8 functions, 1 index, 32 access rules, 9 triggers
- **Live objects replaced or removed:** 32 access rules on `audit_events`, `contacts`, `conversations`, `message_templates`, `messages`, `opportunities`, `orders`, `products`, `subscriptions`, `tasks`, `workspace_members`, `wsm_team_collaboration`; who may use tables `audit_events`, `contacts`, `conversations`, `message_templates`, `messages`, `opportunities`, `orders`, `products`, `subscriptions`, `tasks`, `workspace_members`, `workspaces`, `wsm_team_collaboration`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** PEOPLE WILL NOTICE: sales, support and other roles can no longer delete records, and auditors become read-only.
- **Undo:** `supabase/rollback/20261227120000_roles_and_team.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_role_permissions') is not null;` must say true. Today it says false

## Step 4: Clean phone numbers, duplicate finding, notes, search, currencies, country and time zone.

- **File:** `supabase/migrations/20261228100000_crm_core.sql` (SHA-256 starts `6443b96720f4b7ea`)
- **Why it is needed:** Needed by Contacts, Pipeline, Forecast and Search.
- **Must come after:** Step 3.
- **New tables (3):** `record_notes`, `user_preferences`, `wsm_currencies`
- **Also adds:** 17 functions, 8 indexes, 5 access rules, 17 triggers
- **New columns on live tables:** `contacts.phone_key`, `opportunities.closed_at`, `opportunities.currency`, `opportunities.lost_reason`, `tasks.remind_at`, `workspaces.address`, `workspaces.country`, `workspaces.phone`, `workspaces.store_enabled`, `workspaces.store_intro`, `workspaces.store_slug`, `workspaces.timezone`
- **Live objects replaced or removed:** functions `create_workspace_for_current_user`, `set_workspace_id_from_membership`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** It fills the new phone and currency columns for your 10 contacts and 2 opportunities. Existing columns are not touched. Workspaces start with country NG and time zone Africa/Lagos.
- **Undo:** `supabase/rollback/20261228100000_crm_core.down.sql`
- **Check afterwards:** `select to_regclass('public.record_notes') is not null;` must say true. Today it says false

## Step 5: Orders with items, stock, documents, support tickets, automations and notifications.

- **File:** `supabase/migrations/20261228110000_operations.sql` (SHA-256 starts `bad4b4daa6379e23`)
- **Why it is needed:** Needed by eight modules, from Orders to Notifications.
- **Must come after:** Step 4.
- **New tables (9):** `automation_rules`, `automation_runs`, `order_items`, `stock_movements`, `support_tickets`, `ticket_replies`, `wsm_counters`, `wsm_documents`, `wsm_notifications`
- **Also adds:** 13 functions, 17 indexes, 18 access rules, 15 triggers
- **New columns on live tables:** `orders.created_by`, `orders.discount`, `orders.fulfilment`, `orders.notes`, `orders.order_number`, `orders.tax`, `orders.updated_at`, `products.reorder_level`, `products.show_in_store`, `products.stock_quantity`, `products.track_stock`
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. The live project has no orders.
- **Undo:** `supabase/rollback/20261228110000_operations.down.sql`
- **Check afterwards:** `select to_regclass('public.automation_rules') is not null;` must say true. Today it says false

## Step 6: One WhatsApp number per workspace, saved conversations, delivery status, opt-outs.

- **File:** `supabase/migrations/20261228120000_whatsapp_inbox.sql` (SHA-256 starts `6ec01f32a6f56079`)
- **Why it is needed:** Needed by the WhatsApp Inbox.
- **Must come after:** Step 5.
- **New tables (1):** `wsm_whatsapp_channels`
- **Also adds:** 5 functions, 6 indexes
- **New columns on live tables:** `conversations.last_inbound_at`, `conversations.last_preview`, `conversations.unread_count`, `messages.client_key`, `messages.error_detail`, `messages.status_at`
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. It sends nothing.
- **Undo:** `supabase/rollback/20261228120000_whatsapp_inbox.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_whatsapp_channels') is not null;` must say true. Today it says false

## Step 7: Academy progress and safe closing of accounts and workspaces.

- **File:** `supabase/migrations/20261228130000_account_and_academy.sql` (SHA-256 starts `6e33f4a1c3b30aa2`)
- **Why it is needed:** The app stores require account deletion.
- **Must come after:** Step 6.
- **New tables (1):** `academy_progress`
- **Also adds:** 4 functions, 1 index, 1 access rule
- **Live objects replaced or removed:** functions `wsm_guard_team_collaboration_write`; rules on values `wsm_team_collaboration: wsm_team_collaboration_created_by_fkey`; column settings `wsm_team_collaboration.created_by` (may now be empty)
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** Your 1 team post stays, and its author link may become empty if that person later closes the account.
- **Undo:** `supabase/rollback/20261228130000_account_and_academy.down.sql`
- **Check afterwards:** `select to_regclass('public.academy_progress') is not null;` must say true. Today it says false

## Step 8: Speed for larger workspaces.

- **File:** `supabase/migrations/20261228140000_read_speed.sql` (SHA-256 starts `ebc3863d9c40925b`)
- **Why it is needed:** Large lists read whole tables today.
- **Must come after:** Step 7.
- **Also adds:** 1 function, 19 indexes
- **Live objects replaced or removed:** 9 access rules on `contacts`, `conversations`, `message_templates`, `messages`, `opportunities`, `orders`, `products`, `subscriptions`, `tasks`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. Who can read what stays the same.
- **Undo:** `supabase/rollback/20261228140000_read_speed.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_contact_name_idx') is not null;` must say true. Today it says false

## Step 9: Bulk changes, shop enquiries and assigning conversations.

- **File:** `supabase/migrations/20261228150000_bulk_capture_assignment.sql` (SHA-256 starts `46386bc9fb5cf51d`)
- **Why it is needed:** Needed by Contacts, Shop page and Inbox.
- **Must come after:** Step 8.
- **New tables (1):** `wsm_enquiries`
- **Also adds:** 4 functions, 3 indexes, 1 trigger
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found.
- **Undo:** `supabase/rollback/20261228150000_bulk_capture_assignment.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_enquiries') is not null;` must say true. Today it says false

## Step 10: The public website: articles, newsletter, directory, community, enquiries.

- **File:** `supabase/migrations/20261229100000_public_site.sql` (SHA-256 starts `5d59836b05ba177e`)
- **Why it is needed:** The public pages have no storage today.
- **Must come after:** Step 9.
- **New tables (14):** `site_article_versions`, `site_articles`, `site_bans`, `site_blocks`, `site_businesses`, `site_campaigns`, `site_counts`, `site_enquiries`, `site_posts`, `site_referrers`, `site_replies`, `site_reports`, `site_signups`, `site_subscribers`
- **Also adds:** 10 functions, 28 indexes, 1 trigger
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. Customer accounts cannot read these tables.
- **Undo:** `supabase/rollback/20261229100000_public_site.down.sql`
- **Check afterwards:** `select to_regclass('public.site_article_versions') is not null;` must say true. Today it says false

## Step 11: Website sales: memberships, adverts, courses, digital products, affiliates.

- **File:** `supabase/migrations/20261230100000_commerce.sql` (SHA-256 starts `23bc23645127bc09`)
- **Why it is needed:** Needed by the owner's sales pages.
- **Must come after:** Step 10.
- **New tables (21):** `com_advertisers`, `com_changes`, `com_commission_entries`, `com_commissions`, `com_counters`, `com_courses`, `com_downloads`, `com_files`, `com_grants`, `com_ledger`, `com_lessons`, `com_materials`, `com_offer_items`, `com_offers`, `com_payouts`, `com_products`, `com_profiles`, `com_progress`, `com_rates`, `com_settings`, `com_tiers`
- **Also adds:** 50 functions, 43 indexes, 12 triggers
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. Nothing is put on sale by it.
- **Undo:** `supabase/rollback/20261230100000_commerce.down.sql`
- **Check afterwards:** `select to_regclass('public.com_advertisers') is not null;` must say true. Today it says false

## Step 12: Dashboard figures, advert places that cannot be sold twice, partner applications.

- **File:** `supabase/migrations/20261231100000_dashboards_and_reservations.sql` (SHA-256 starts `2a105fca90bd1b77`)
- **Why it is needed:** Needed by the Dashboard and owner pages.
- **Must come after:** Step 11.
- **New tables (2):** `com_ad_reservations`, `com_partner_applications`
- **Also adds:** 12 functions, 11 indexes, 1 trigger
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found.
- **Undo:** `supabase/rollback/20261231100000_dashboards_and_reservations.down.sql`
- **Check afterwards:** `select to_regclass('public.com_ad_reservations') is not null;` must say true. Today it says false

## Step 13: Tags, extra contact fields, saved groups and own pipeline stages.

- **File:** `supabase/migrations/20261231110000_crm_customisation.sql` (SHA-256 starts `b767ac62d3c8aab3`)
- **Why it is needed:** Needed by Fields and Stages.
- **Must come after:** Step 12.
- **New tables (3):** `contact_fields`, `contact_segments`, `pipeline_stages`
- **Also adds:** 13 functions, 9 indexes, 6 access rules, 4 triggers
- **New columns on live tables:** `contacts.custom`, `contacts.tags`
- **Live objects replaced or removed:** rules on values `opportunities: opportunities_stage_check`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** It replaces the fixed list of sales stages with a rule that also accepts your own stages. Your 2 opportunities already fit.
- **Undo:** `supabase/rollback/20261231110000_crm_customisation.down.sql`
- **Check afterwards:** `select to_regclass('public.contact_fields') is not null;` must say true. Today it says false

## Step 14: Payment records, invoices with due dates, quotations, reports for any period.

- **File:** `supabase/migrations/20261231120000_payments_quotations_reports.sql` (SHA-256 starts `8fa73126580b8bcf`)
- **Why it is needed:** Needed by Payments, Documents and Reports.
- **Must come after:** Step 13.
- **New tables (1):** `wsm_payments`
- **Also adds:** 11 functions, 6 indexes, 1 access rule, 2 triggers
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. Old paid orders would get one payment record each; there are none.
- **Undo:** `supabase/rollback/20261231120000_payments_quotations_reports.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_payments') is not null;` must say true. Today it says false

## Step 15: A queue for emails WSM Pro sends itself.

- **File:** `supabase/migrations/20261231130000_mail.sql` (SHA-256 starts `c51a39e633d3f789`)
- **Why it is needed:** Needed for receipts and reminders. Sign-in emails do not use it.
- **Must come after:** Step 14.
- **New tables (2):** `wsm_mail`, `wsm_mail_blocked`
- **Also adds:** 6 functions, 6 indexes
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. It sends nothing by itself.
- **Undo:** `supabase/rollback/20261231130000_mail.down.sql`
- **Check afterwards:** `select to_regclass('public.wsm_mail') is not null;` must say true. Today it says false

## Step 16: History that people cannot invent or alter.

- **File:** `supabase/migrations/20261231140000_true_history.sql` (SHA-256 starts `a90e93b3f12604cc`)
- **Why it is needed:** Today a member can write a fake customer message directly.
- **Must come after:** Step 15.
- **Also adds:** 1 function, 6 indexes, 10 triggers
- **Live objects replaced or removed:** 8 access rules on `conversations`, `messages`, `subscriptions`; who may use tables `conversations`, `messages`, `subscriptions`
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** People can no longer write messages, conversations or old subscription rows directly. The live project has none.
- **Undo:** `supabase/rollback/20261231140000_true_history.down.sql`
- **Check afterwards:** `select to_regclass('public.audit_events_ws_idx') is not null;` must say true. Today it says false

## Step 17: The WSM Service Fee, shown before payment and stored with each order.

- **File:** `supabase/migrations/20270101100000_service_fee.sql` (SHA-256 starts `9e03c642d391a8aa`)
- **Why it is needed:** Your 28 December decision.
- **Must come after:** Step 16.
- **Also adds:** 5 functions, 1 index, 1 trigger
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found. Earlier orders carry no fee.
- **Undo:** `supabase/rollback/20270101100000_service_fee.down.sql`
- **Check afterwards:** `select exists(select 1 from information_schema.columns where table_schema='public' and table_name='wsm_billing_orders' and column_name='total_kobo');` must say true. Today it says false

## Step 18: The Academy: categories, courses, lessons and each student's progress.

- **File:** `supabase/migrations/20270101110000_academy_courses.sql` (SHA-256 starts `1366bc3670165a23`)
- **Why it is needed:** Needed by Academy and My Learning.
- **Must come after:** Step 17.
- **New tables (4):** `academy_categories`, `academy_courses`, `academy_lesson_progress`, `academy_lessons`
- **Also adds:** 8 functions, 9 indexes, 1 access rule
- **Live objects replaced or removed:** none
- **Already applied to live:** no. **Changes an existing record:** no, in every rehearsal
- **Possible problems:** None found.
- **Undo:** `supabase/rollback/20270101110000_academy_courses.down.sql`
- **Check afterwards:** `select to_regclass('public.academy_categories') is not null;` must say true. Today it says false
