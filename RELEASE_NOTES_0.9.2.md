# WSM Pro 0.9.2 — Paystack billing foundation

- Added server-side Paystack checkout initialization for Pro Monthly, Pro Annual, Pro Lifetime, and monthly/annual unlimited additional-workspace add-ons.
- Added authenticated payment verification against Paystack and atomic server-only entitlement activation.
- Added signed Paystack `charge.success` webhook handling.
- Added billing status and verified payment history endpoint.
- Updated Plans & Upgrade to show current core plan, workspace add-on, pricing, payment history and manual renewal terms.
- Updated workspace allowance to two free owned workspaces; third and subsequent owned workspaces require active workspace add-on.
- Requires Supabase billing migration and server-side `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, and `APP_ORIGIN`.

Monthly and annual purchases are prepaid terms with manual renewal in this release; automatic recurring card charging is not enabled. Feature-by-feature Pro gating, refunds/chargebacks, and subscription cancellation UI remain follow-up work.
- Included `supabase/migrations/20261031_workspace_two_free_policy.sql` to document/reproduce the two-free-owned-workspace policy and selected-workspace membership trigger.
- Included `supabase/migrations/20261031_paystack_billing_entitlements.sql` for the billing ledger, subscription records and service-role-only activation RPC.
- Added a manual transaction-reference verification fallback in Plans & Upgrade.

## Not yet production-verified

Automated source tests and syntax checks pass. No live Paystack transaction, webhook delivery, production Supabase RPC execution, or Render deployment was performed in this build session. Apply migrations and configure test-mode credentials before any real payment. Detailed Pro feature gating, refunds/chargebacks, automated recurring charges and subscription cancellation remain future work.
