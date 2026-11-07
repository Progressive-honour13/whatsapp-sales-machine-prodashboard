# WSM Pro 0.9.19 — Lifetime PRO launch pricing

- Adds Lifetime PRO as a separate one-time purchase alongside Monthly PRO and Annual PRO.
- Introductory price: NGN 1,000,000 until 2027-01-07 18:19 Africa/Lagos.
- Standard price after the cutoff: NGN 1,500,000.
- Displays a live countdown while the introductory offer is active.
- Server-side checkout calculates the current price; Paystack verification checks the price against the transaction creation time so a checkout initiated before the deadline retains its launch price.
- Keeps the legacy `pro_lifetime` product code unchanged for previously purchased customers.
- Adds a Supabase migration to activate the new `lifetime_pro` product code with no expiry.

## Deployment
1. Apply `supabase/migrations/20261107190000_lifetime_pro_launch_pricing.sql` in Supabase SQL Editor.
2. Deploy the updated backend and frontend to Render.
3. Confirm `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_ORIGIN` are configured.
4. Test with Paystack test mode before enabling live payments.

The introductory cutoff is fixed to the release date (7 November 2026) and does not reset when the app is redeployed.
