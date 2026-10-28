# Release 0.7.5 — Pricing and AI allowance policy

- Monthly Pro price: ₦8,000/month; displayed AI usage allowance: ₦500/month.
- Annual Pro price: ₦76,000/year; displayed AI usage allowance: ₦1,000/year.
- Lifetime Pro price: ₦350,000 one-time; no included AI credits, with AI usage purchased separately.
- Updated plan totals and backend health version to 0.7.5.
- Added smoke coverage for displayed pricing and allowance policy.

## Important implementation status
The current app displays the approved pricing and allowance policy. It does not yet implement a live AI credit ledger, automated deductions, top-ups, or server-side credit enforcement. Payment checkout and plan activation also remain unverified. Do not advertise those controls as live until implemented and tested.

# Release 0.7.4 — Product experience refinement

- Standardized the package release version across package metadata, version file, backend health response, and release checks.
- Reworked Settings into full-width, vertically stacked sections for easier reading and navigation.
- Kept Plans & Upgrade as a dedicated navigation destination with full total-price summaries.
- Kept AI credit quantities explicitly marked as not configured rather than promising invented allowances.
- Simplified the visible application footer to focus on the product.
- Preserved the existing authentication, database, and integration configuration approach.

## Honest readiness note
This archive is a code package, not a live deployment. Automated checks do not verify production login, payment settlement, WhatsApp delivery, workspace permissions, or AI provider operation. Pricing buttons must not be treated as a successful payment or entitlement activation unless the relevant server-side workflow confirms it.
