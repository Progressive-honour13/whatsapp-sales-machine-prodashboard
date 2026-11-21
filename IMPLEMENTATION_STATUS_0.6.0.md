# Implementation status — Release 0.6.0

This file distinguishes delivered source artifacts from features that require more code, credentials, migrations, and end-to-end testing.

## Added in this release
- A JSON industry catalog covering all 17 requested market segments, each with suggested workflow tags.
- An additive Supabase migration for organisation profiles, departments, user preferences, data-subject requests, consent event history, payment verification event records, and webhook event idempotency.
- RLS enabled for each new table. The included policies are a conservative starting point, not a complete role/department authorization design.
- Migration does not drop, truncate, or rewrite existing tables.
- Version metadata updated to 0.6.0.

## Existing functions observed by user tests
- Create/edit contact and persist after refresh.
- Create/persist task.
- Create/persist message template.
- Create/persist opportunity.
- Create/persist product.
- Dashboard and reports pages display summaries.
These observations are user-reported live tests and are not a substitute for automated end-to-end tests.

## Still not production-complete
- Industry catalog is data, not fully tailored workflows for each market.
- Registration/login/reset use Supabase Auth UI flow; email deliverability, confirmation requirements, password policy and reset redirects need configuration/testing. Optional MFA is not wired into a complete UI.
- Full onboarding form and organisation profile CRUD UI/API are not yet connected to the new migration.
- Department CRUD, invitations, invitation acceptance, member removal, role changes, last-owner protection and role-based RLS are not implemented as a complete secure membership system.
- All eight settings categories are displayed, but several are guidance/status cards rather than functioning settings.
- Dashboard is based on the currently loaded record collections; response time, unanswered conversations, verified payments, invoice balances, repeat customers and team performance need complete source events and verified calculations.
- WhatsApp inbound/outbound is not operational. Requires Meta Business setup, access token, phone-number ID, webhook verification, signature validation, message persistence, delivery status, template approval and retries.
- Paystack payment verification/subscription activation is not operational. Must verify transactions server-side and verify webhook signatures; never trust browser redirect alone.
- Subscription entitlements and billing lifecycle are not fully implemented.
- Data export is currently limited (contacts CSV in UI). A full workspace export and verified backup/restore are not yet delivered.
- Healthcare privacy controls are not certification/compliance. Do not store clinical/special-category data until threat modelling, access control, retention, encryption, incident response and legal review are completed.
- Scheduled notifications, provider retries, monitoring and disaster recovery need deployment infrastructure.

## Safe next steps
1. Back up the existing database using the provider's supported backup/export process and verify the backup can be read.
2. Review the additive SQL migration in a staging copy first. Never run it blindly against production.
3. Apply only after reviewing policies with a Supabase administrator; no secrets should be added to frontend files.
4. Deploy to a separate preview service or use a rollback-ready Render deploy before production.
5. Complete missing backend/UI features and test with at least two users in different workspaces to verify isolation.

## No false completion claims
A catalog, migration, settings card, or passing syntax test does not prove a full integration or production readiness. The release does not alter the live GitHub repository, Render service, or Supabase project by itself.
