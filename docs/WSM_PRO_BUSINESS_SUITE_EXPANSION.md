# WSM Pro Business Suite Expansion Roadmap

Status: **PLANNED — NOT IMPLEMENTED OR VERIFIED BY THIS DOCUMENT**

This roadmap expands WSM Pro into a modular business operating workspace. It does not represent shipped functionality. Each feature must be inspected against the current app, implemented without placeholders, and tested before it is marked complete.

## Core business engines

1. Customer Engine — CRM, leads, contacts, customer segmentation, support, customer history, loyalty and retention.
2. Sales Engine — products/services, quotations, orders, checkout, payments, fulfilment, POS and returns.
3. Operations Engine — inventory, suppliers, procurement, tasks, appointments, projects, assets and service operations.
4. Growth Engine — marketing campaigns, content planning, AI assistance, automation, sales channels and customer retention.
5. Management Engine — finance, invoices, expenses, reports, analytics, team/HR, workspace settings and audit trail.

## Module backlog

### E-commerce & Product Management
- Product records with images, descriptions, categories/tags, SKU, barcode, variants, cost, retail/wholesale pricing, discounts, status, bundles and digital/service product types.
- Stock/inventory: quantities, adjustments, stock-in/out, reservations, low/out-of-stock alerts, movement history, stock valuation, multiple locations, transfers, damaged/expired items and reorder points.
- Order management: manual, online and channel-originated orders; order numbering; line items; status and fulfillment lifecycle; cancellation, returns and partial fulfillment.
- Cart/checkout (only when a hosted storefront is intentionally implemented): cart, customer/address, shipping, discounts, taxes, payment choice and order confirmation.
- Delivery: method, fee, address, dispatch, courier/tracking, pickup, delivery status and proof/confirmation.
- Returns/exchanges/refunds: request, reason, approval, item condition, refund state and inventory adjustment.
- Promotions: coupon codes, percentage/fixed discounts, product/category rules, first-order offers, bulk pricing, expiry and usage limits.
- Sales channels and analytics: channel attribution, revenue/orders, average order value, best/slow products, conversion, repeat purchase, returns and cart abandonment.

### Procurement & Supplier Management
- Supplier directory, contacts, products, price comparison, purchase orders, approval, supplier invoices/balances, payment records, delivery dates, receiving, supplier performance, reorder recommendations and purchase history.
- Workflow: stock alert → purchase request/order → supplier → goods receipt → stock update.

### Financial Management
- Income and expense records/categories, receipt attachments, recurring expenses, cash-flow records/forecast, gross/net profit calculations, cost of goods sold, accounts receivable, customer balances, payment due dates, partial payments, overdue reminders, accounts payable and finance reports.
- Keep financial calculations auditable. Do not present estimates as accounting/tax advice. No payment actions without explicit authorization and verified integrations.

### Invoices & Documents
- Invoices, proforma invoices, quotations/estimates, receipts, purchase orders, credit/debit notes, delivery notes and payment/expense vouchers.
- Numbering, business branding, line items, tax/discount, totals, due dates, statuses, PDF/print/export, email/WhatsApp share and conversion workflow (quote → invoice → payment → receipt).

### Customer Support
- Ticket/complaint/request records, ticket number, category, priority, assignment, statuses, response/resolution tracking, notes, escalation, FAQ/knowledge base, satisfaction feedback and support reports.
- Status lifecycle: New → Assigned → In Progress → Waiting → Resolved → Closed.

### Marketing & Campaigns
- Campaign goals, audiences, budgets, dates, channels, statuses, message/content drafts, templates, segments, offers, scheduling, campaign result tracking, lead/sales attribution and ROI (where cost/revenue data is available).
- Channels may include WhatsApp, email, Facebook, Instagram, TikTok, website and referrals. Platform publishing must only be added through authorized APIs and free access where available.

### Loyalty & Retention
- Customer points, tiers, rewards, redemption, referrals, VIP flags, birthdays, purchase frequency, last purchase, lifetime value calculations, inactive-customer detection and re-engagement workflow.

### Appointments & Bookings
- Service catalogue, duration, staff/provider, availability, calendar, booking confirmation, rescheduling/cancellation, reminders, fees, no-show tracking, customer history and booking analytics.

### Service Business Operations
- Service requests, catalogue, price/packages, assigned staff, quote, booking, work order, progress, completion, invoice, payment and service history.

### Human Resources & Staff
- Staff profiles, roles/departments, employment information, documents, attendance, check-in/out, leave requests/approval, schedules/shifts, assignments, performance records and payroll preparation. Payroll calculations must be validated for jurisdiction and not claim compliance without review.

### Project & Work Management
- Projects, owners/team, milestones, start/deadline, budget, status, tasks/subtasks, dependencies, comments, attachments, progress and project reports.

### Point of Sale (POS)
- Quick sale, product search, barcode input, cart, quantity, discount, customer, payment method, cashier, receipt, cash-close and sales history.
- A completed POS sale should transactionally record order/payment, update stock, customer history and analytics.

### Asset Management
- Asset register, category, serial number, purchase date/cost, location, assignee, condition, warranty, maintenance schedule/history and disposal.

### Education Workspace
- Student and guardian records, classes, enrolment/admission enquiries, fee items/balances, payments, receipts, reminders, school announcements and admission pipeline.
- This should be an optional industry-specific workspace with access controls for sensitive student information.

### Multi-business / Multi-workspace
- Workspace creation/switching, business profiles, separate records, team memberships, roles, workspace invitations, ownership transfer and workspace-level billing/limits.
- Strict tenant isolation: no cross-workspace data leakage. Verify RLS and server-side authorization before enabling.

### Knowledge Base & Document Centre
- Policies, SOPs, training manuals, product/service guides, FAQs, sales scripts, internal notes, documents, permissions and search.
- AI may answer from a workspace's permitted documents only, with source attribution and safeguards against invented policy.

### Team Collaboration
- Comments, mentions, shared notes, activity feed, announcements, notifications, attachments and collaboration history. Evaluate whether internal chat should be a separate product-sized scope.

### Business Intelligence
- Revenue/profit trends, sales/customer/lead growth, conversion, average order value, repeat purchase, acquisition-cost and lifetime-value metrics only when underlying data supports them.
- Forecasts and AI insights must disclose assumptions and uncertainty.

### Social Content Management
- Content calendar, ideas, drafts, captions, hashtags, campaigns, media library, approvals, scheduled reminders and manually recorded results. Automated publishing is gated by supported platform permissions and free API availability.

### Workflow Automation
- Trigger/action builder, conditions, schedules, task/lead assignment, reminders, low-stock alert, overdue invoice reminder, paid-order actions and lead/customer conversion workflows.
- Include permissions, run history, failure logs, limits and safe retries; no unapproved external sends or charges.

### Settings & Configuration
- Business profile, logo/contact details, industry, country, currency, language, locale/date/number formatting, timezone, tax settings, sales/order/invoice/inventory preferences, team roles, notifications and integration settings.

### API Integration Centre
- Categorized providers (AI, email, payments, messaging, storage, analytics, security, automation, calendar, search, maps).
- For each: status, purpose, free-cost classification, configuration, connection test, usage/quota where available, enable/disable, docs, error state and approved fallback.
- Policy: **FREE API FIRST; FREE TIER ONLY; NO AUTOMATIC PAID UPGRADE; NO UNEXPECTED BILLING.** Providers with unclear free status are disabled until verified.

### Import / Export / Migration
- CSV/Excel import and export for contacts, leads, products, inventory, orders, tasks and reports; PDF report exports.
- Import preview, column mapping, validation, duplicate detection, errors, cancel/rollback where feasible, import history and export permission controls.

### Audit Trail
- Actor, timestamp, action, entity, record ID, metadata and relevant before/after values for sensitive changes (prices, payment, permissions, deletion, workspace settings).
- Protect audit records against unauthorized alteration and apply retention/privacy controls.

### Onboarding & Help
- Welcome, business-type selection, workspace setup, checklist, sample-data opt-in, guided walkthrough, help centre, FAQs, tutorials, support requests and troubleshooting.
- Onboarding should tailor recommended modules to business type without silently creating data.

### Industry Packs (future)
- Retail/e-commerce, education, real estate, hospitality, healthcare administration, logistics, agriculture, manufacturing, professional services, beauty/wellness and automotive.
- Packs should be opt-in and must not clutter every user's navigation.

## Delivery order

### Phase 0 — Audit & architecture
- Inspect current modules, schemas, routes, UI, access rules, plans/limits, existing migrations and deployed version.
- Identify existing implementation; do not duplicate it.
- Create module acceptance criteria and data ownership/security plan.

### Phase 1 — Sales commerce foundation
- Product variants/SKUs, stock ledger, supplier records, purchase orders/receiving, order lifecycle, invoice/quotation/receipt and return/refund foundations.
- Use additive migrations and preserve existing data. Verify transactional stock/payment/order consistency.

### Phase 2 — Business finance & reporting
- Income/expenses, receivables/payables, cash-flow records, profit calculations and exportable reports, with audit trail.

### Phase 3 — Customer support, retention & marketing
- Support tickets, customer segments, loyalty, campaigns, content calendar and measurable attribution.

### Phase 4 — Operations
- Appointments, service work orders, projects, POS, assets and staff workflows.

### Phase 5 — Workspace & integrations
- Multi-workspace support, roles, collaboration, integration centre, free-only API controls, internationalization and import/export.

### Phase 6 — Intelligence & automation
- Knowledge base, source-grounded AI insights, workflow automation, forecasting and optional industry packs.

## Release acceptance gate

For every feature: **Inspect → Implement → Fix → Test → Retest → Verify → Approve**.

Acceptance checks:
- UI exists and works; no dead buttons or placeholder functionality.
- Server-side authorization and workspace isolation are enforced.
- Data saves, edits, reads and deletes correctly with safe validation.
- Failure, empty, loading and success states are handled.
- Mobile/responsive behavior is checked.
- Tests cover critical behavior and regression risks.
- Free-only APIs are enforced; quota exhaustion cannot trigger paid fallback.
- Documentation and migrations are reviewed.
- Only then mark **APPROVED & VERIFIED**.

Tagline: **BUILT PROPERLY. TESTED. VERIFIED.**
