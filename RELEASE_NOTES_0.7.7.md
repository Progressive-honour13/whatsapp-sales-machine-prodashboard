# WhatsApp Sales Machine Pro — Release 0.7.7 (Consolidated)

This archive contains one consolidated source tree. It does not contain older release ZIPs nested inside it. The package carries forward the cumulative code from the prior 0.7.6 release and updates the release metadata consistently.

## Included in this package
- Existing frontend, backend, Supabase schema and additive migration, setup guidance, and smoke tests.
- Approved plan pricing: Monthly Pro ₦8,000/month; Annual Pro ₦76,000/year; Lifetime Pro ₦350,000 one-time.
- Displayed AI allowance policy: ₦500 per month for Monthly Pro; ₦1,000 per year for Annual Pro; no included AI credits for Lifetime Pro.
- Existing AI provider error classification and customer-facing interface cleanup.
- Version metadata updated to 0.7.7.

## Important limits — do not mistake these for completed live features
The current source and smoke tests do not establish that these workflows are fully operational in production:
- Live payment verification automatically activating plan and role entitlements.
- Enforced access control for all nine paid roles across every API and database operation.
- Automated AI credit ledger, deduction, top-up and server-side exhaustion enforcement.
- International currency conversion and gateway-supported multi-currency checkout.
- Full live create/update/delete verification for message templates against the existing production schema.
- Real provider connectivity using the deployed OpenAI key/model/account.

Before deployment, back up the current project, review the additive migration, and test in a safe environment. Do not run destructive SQL or replace production data. Never commit API keys or secrets to GitHub or frontend files.

## Tests
Run `npm test` with Node.js 20 or later. These are source-level automated tests. Passing them does not certify live payment settlement, AI provider access, database RLS, tenant isolation, WhatsApp delivery, or production deployment.
