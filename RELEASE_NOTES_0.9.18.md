# WSM Pro 0.9.18 — Tiered plans, access controls and Academy videos

## Recommended NGN subscription prices

| Tier | Monthly PRO | Annual PRO | Annual saving |
|---|---:|---:|---:|
| Basic | ₦7,500 | ₦75,000 | ₦15,000 |
| Growth | ₦15,000 | ₦150,000 | ₦30,000 |
| Business | ₦30,000 | ₦300,000 | ₦60,000 |
| Enterprise | ₦60,000 | ₦600,000 | ₦120,000 |

Annual access is prepaid for 12 months at the price of 10 monthly payments. Renewals remain manual.

## Free plan

Free includes dashboard/workspace setup, 100 contacts, 100 tasks, 25 products, 20 message templates, 25 opportunities, basic pipeline/reports, contact CSV export, Academy video library, and two owned workspaces.

## Paid feature enforcement

The backend checks active, unexpired Paystack entitlements before allowing paid integrations: Growth and above for AI drafting and WhatsApp sending; Business and above for TinyFish Search/Fetch and ElevenLabs speech. Free and paid record caps are checked server-side on record creation. The UI also routes selected premium-only navigation destinations to Plans & Upgrade when the current subscription is below the required tier.

## Navigation and Academy

Feature groups remain grouped by workflow. On desktop the sidebar remains fixed and does not scroll until the pointer is over it or keyboard focus enters it. Academy contains six inline MP4 players with direct-open fallbacks.

## Deployment requirements

1. Apply `supabase/migrations/20261107_tiered_plan_catalog.sql` in Supabase SQL Editor after the existing billing migration.
2. Keep `PAYSTACK_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` server-only in Render.
3. Set `APP_ORIGIN` to the deployed HTTPS URL.
4. Configure `TINYFISH_API_KEY` only if TinyFish endpoints are to be used.
5. Verify each Paystack plan in test mode before switching to live mode.

The test suite checks source-level contracts and asset presence. It cannot verify live Paystack, Supabase, TinyFish or Render credentials; those require deployment smoke tests.
