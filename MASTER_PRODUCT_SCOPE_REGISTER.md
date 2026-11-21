# WSM Pro — Master Product Scope Register

This register preserves all 33 modules in the approved 12-group product specification. A navigation entry, descriptive card, SQL table or migration alone does not count as a completed feature. A module is complete only after its required interface, backend, data model, authorization, subscription rules (where relevant), and end-to-end tests are working.

Status terms:
- **Foundation present** — some supporting UI, schema or backend exists; this is not a production-complete module.
- **Partial** — basic workflows exist but material functionality or controls remain.
- **Not complete / unverified** — implementation or production evidence is insufficient.

## Group A — Core features required for launch
1. User registration, authentication and accounts — **Partial**. Supabase Auth flow exists; full account lifecycle, confirmation/reset configuration, MFA and recovery testing remain.
2. Dashboard — **Partial**. Displays currently loaded record summaries; verified revenue, team performance, activity completeness and source-event metrics remain.
3. Lead management — **Partial**. Contact records and lead stages exist; assignment, scoring, segmentation and complete lead lifecycle remain.
4. Contact management — **Partial**. Create/edit, contact fields and CSV/VCF import/export foundations exist; duplicate handling, consent audit and full data lifecycle require further verification.
5. Task and reminder management — **Partial**. Task records and due dates exist; reliable scheduled notifications, recurrence and delivery tracking remain.
6. Product management — **Partial**. Product/service catalogue records exist; full stock, variants, pricing rules and lifecycle remain.
7. Message templates — **Partial**. Reusable template records, search and copy UI exist; approval, channel sync, versioning and delivery analytics remain.
8. Sales opportunity and pipeline management — **Partial**. Opportunity records and stage movement exist; forecasting, team ownership, audit trail and payment reconciliation remain.
9. General application functionality — **Partial**. Responsive web shell, navigation, forms and loaders exist; full accessibility, browser/device and operational testing remain.

## Group B — Important business improvements
10. WhatsApp communication tools — **Partial / integration-dependent**. Server-side send foundation and opt-in checks exist; inbound webhooks, signatures, templates, delivery receipts, retries and Meta production verification remain.
11. AI-powered sales assistant — **Partial / provider-dependent**. Seven-provider gateway and independent diagnostics exist; valid provider credentials, model compatibility, real generation, fallback and production load testing remain unverified.
12. Sales reporting and analytics — **Partial**. Basic record summaries and pipeline counts exist; verified revenue, conversion, cohort, campaign and team analytics remain.

## Group C — Advanced business management
13. Customer service and support — **Not complete**. A complete ticket lifecycle, SLA timers, assignment, escalation and customer history are required.
14. Orders and payments — **Partial**. Paystack verification/entitlement foundations and recovery migration exist; complete order lifecycle, refunds, reconciliation and live payment-to-entitlement verification remain.
15. Inventory and stock management — **Not complete**. Stock ledger, adjustments, reservations, low-stock alerts and audit history required.
16. Team and employee management — **Partial**. Membership/role foundations and invitation migration exist; invitation acceptance, role enforcement, removal, last-owner protection and multi-user RLS testing remain.
17. Multiple business workspaces — **Partial**. Workspace selection and membership foundations exist; complete isolation, switching, ownership and lifecycle tests remain.

## Group D — Automation and productivity
18. Sales automation — **Not complete**. Rule builder, triggers, conditions, actions, audit and failure recovery required.
19. Notifications centre — **Not complete**. In-app notification store, read state, preferences and delivery integrations required.
20. Calendar and scheduling — **Not complete**. Calendar views, event records, recurrence, reminders and timezone handling required.

## Group E — Importing, exporting and data management
21. Data import and export — **Partial**. Contact CSV/VCF import and contacts CSV export exist; full workspace import/export, validation reports and restore workflows remain.
22. Document generation — **Not complete**. Templates and secure generation/storage for quotations, invoices, receipts and reports required.

## Group F — Security and data protection
23. Application security — **Foundation present, incomplete**. Server-side secrets, authentication and RLS foundations exist; full role-level authorization, threat modelling, rate limiting, audit logging, penetration and cross-workspace tests remain.
24. Privacy and legal compliance — **Foundation present, incomplete**. Consent/privacy foundations exist; retention/deletion workflows, data-subject requests, incident response and jurisdiction-specific legal review remain.

## Group G — Mobile application and Google Play
25. Android application experience — **Not complete**. A production Android application, device testing, offline/error states and accessibility required. Responsive web styling is not equivalent to a native Android app.
26. Google Play Store preparation — **Not complete**. Billing-policy assessment, privacy disclosures, data safety, signing, testing tracks, store listing and release review required.

## Group H — Administration and subscription management
27. Application owner admin panel — **Not complete**. Separate owner-level controls, support tools, system health, account management and audited actions required.
28. Subscription and monetisation — **Partial**. Paystack integration and entitlement foundations exist; full renewals, expiry, cancellation, refunds, proration, retries and end-to-end entitlement enforcement remain.

## Group I — Integrations
29. External services — **Partial**. Supabase, Paystack and AI/WhatsApp integration foundations exist; each connection requires independent live verification, webhook security, retries and monitoring.

## Group J — Education and industry-specific features
30. School management features — **Not complete**. Current Education Workspace is an initial workflow overview only. Admissions, student records, guardian access, fees, safeguarding, departments and school-specific permissions are not complete.
31. Online business and e-commerce features — **Not complete**. Product catalogue foundations exist; storefront, orders, fulfilment, inventory, returns and channel integrations remain.

## Group K — Advanced AI and intelligence
32. AI business intelligence — **Not complete**. Requires trusted business event data, grounded analytics, forecasting, explainability, access controls and evaluation.

## Group L — Quality assurance and long-term reliability
33. Testing and maintenance — **Partial**. Automated smoke tests and syntax checks exist; production browser tests, multi-tenant security tests, payment/WhatsApp/AI integration tests, backup-restore drills, monitoring and incident procedures remain.

## Agreed implementation order
1. Groups A and F: core functionality and security.
2. Groups B and D: WhatsApp tools, AI, analytics and automation.
3. Groups C and E: customer service, orders, inventory and data management.
4. Groups H and I: administration, monetisation and integrations.
5. Group J: schools and e-commerce.
6. Group K: advanced AI.
7. Groups L and G: full testing and Play Store release preparation.

## Release 0.9.13 Academy presentation correction
The earlier three preview videos have been removed. The Academy now shows a static desktop/laptop workspace illustration and the agreed 12-lesson curriculum. It does not show phone UI or pretend that unfinished videos exist. Final narrated desktop lessons, server-side plan gating and persistent completion tracking remain outstanding.
