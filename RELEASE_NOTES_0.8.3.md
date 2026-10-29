# WSM Pro Release 0.8.3 — Currencies, Retail & Leadash Agreement

## Included
- Currency dropdowns with 181 ISO 4217 currency codes for contact value currency and product/service price currency.
- Contact potential values and product prices formatted with their recorded currency.
- Expanded retail and commerce product/service categories, while retaining digital products, courses, services, subscriptions, school programmes and consulting.
- `docs/LEADASH_PRODUCT_AGREEMENT_AND_CURRENCY_RETAIL_SCOPE.md` records the agreed Leadash-inspired product direction, proposed implementation sequence, and limitations.
- Removed an accidentally duplicated root-level smoke-test file with stale relative paths and removed a backend source copy from the publicly served directory.

## Important limitations
- The dropdown does not guarantee that Paystack supports every currency.
- Retail category options are classifications, not a full inventory/POS system.
- Leadash-inspired discovery and AI opportunity features are documented as roadmap work; this release does not claim all of them are implemented.
- This ZIP still requires deployment testing against the configured Render environment and Supabase database.
