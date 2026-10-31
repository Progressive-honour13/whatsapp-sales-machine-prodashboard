# WSM Pro Release 0.9.1 — Plans & Upgrade Rebuild

## Included
- New Plans & Upgrade subscription centre.
- Current subscription status transparency (no active paid entitlement is assumed).
- Workspace allowance policy display: two free owned workspaces; third and subsequent owned workspaces are a separate paid add-on. Invited memberships do not consume owned-workspace allowance.
- Core plan comparison: Pro Monthly ₦7,500, Pro Annual ₦75,000, Pro Lifetime ₦250,000.
- Feature availability comparison, AI provider usage disclosure, WhatsApp provider/consent requirements, payment activation readiness notes.
- Responsive layout for desktop and mobile.

## Important limitations
- Plan selection is informational only. No payment is taken.
- Paystack verification is not yet connected to these core-plan or workspace-add-on entitlements.
- The displayed two-workspace policy is a product policy preview; the database function, membership-scoped record triggers, workspace RLS and backend entitlement enforcement still require a separate tested migration.
- Feature rows marked Planned or Not connected are not advertised as live functionality.

## Safety
No Supabase schema or records were changed. No Render deployment was performed.
