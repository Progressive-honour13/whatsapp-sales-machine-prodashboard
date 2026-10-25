## Release 0.6.3 — Benefits and Pay Click

Every main section now includes a concise user benefit. Payment buttons show the selected plan and clearly state that checkout is not yet connected; no payment is collected by this release. Owner remains free and other role prices remain proposals.

# WhatsApp Sales Machine Pro — Release 0.6.0

This is a development foundation, not a production-complete SaaS application.

## Release 0.6.0 updates
- Adds a machine-readable catalog for all 17 target markets and suggested workflow tags.
- Adds an additive Supabase migration for organisation onboarding profiles, departments, user preferences, privacy requests, consent history, payment-verification event records, and integration webhook idempotency.
- Adds an implementation status matrix and safe migration/deployment notes.

## Prior Settings update
- Explicitly labels the requested Settings areas: Account Settings, Workspace Settings, Team Members / Membership & Roles, Notifications, Integrations, Security & Privacy, Billing & Subscription, and Data Management & Backups; also includes appearance, language/region, currency, reminders, contact data, sessions, audit log, legal documents, and help.
- Membership screen shows the authenticated user's membership returned by the existing API and describes the role model.
- UI explicitly identifies features that are informational or still need secure backend implementation.

## Important limitations
The membership UI is not an invitation or member-administration system. Secure invites, accept-invitation, role changes, member removal, audit records, and complete role-enforced RLS policies remain to be implemented and tested. Live WhatsApp sending, production Paystack subscription activation, AI calls, scheduled reminders, Selar sync, and backup/restore are not claimed as operational.

Use `SETUP.md` for environment setup. Do not expose service-role keys or payment/WhatsApp secrets in browser code. Preserve the existing Supabase project and data.


## Verification note
Local checks run for this package: `node --check server.js`, `node --check public/app.js`, and `npm test` (10 tests passed). These are source-level checks only; they do not verify the live Render deployment or production security/integrations.


## Important implementation boundary for 0.6.0
This release adds market catalog data and an additive database foundation; it does **not** mean all 17 industry workflows or all production integrations are complete. WhatsApp sending/receiving needs Meta app configuration, verified webhook endpoints, approved templates and secrets stored only in Render. Paystack processing needs server-side verification and webhook signature validation. Two-factor authentication depends on a configured identity flow. Backup/restore requires a tested operational storage destination and restore drill. Healthcare workflows require a privacy/security review before sensitive clinical data is stored. Do not advertise these as live until implementation and end-to-end tests are completed.


### Release 0.6.4 account shortcut
Click the sidebar avatar/initial, account email, or “Workspace member” label to open Settings. The Sign out button remains separate.


### Release 0.6.6 updates
The authentication form includes a Show/Hide password control. The Education workspace overview has navigation buttons to existing general modules; these do not represent fully implemented student-information workflows.


## Release 0.6.7 integration status

This release wires initial server-side provider workflows for Paystack checkout and verification, WhatsApp outbound text messaging to saved opted-in contacts, and AI drafting. It is a staged implementation, not a declaration that provider credentials are configured or that the integrations are production-ready.

See `SETUP.md` for the environment variables and limitations. Paystack subscription entitlements/webhooks and refunds are incomplete; WhatsApp inbound webhook verification, templates, delivery receipts and opt-out automation are incomplete; Selar sync and scheduled jobs are not implemented. Verify provider sandbox behaviour and complete security review before using live payment or messaging credentials.
