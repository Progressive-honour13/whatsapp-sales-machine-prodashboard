## 0.7.7 — Consolidated release package

- Consolidates the cumulative source from the previous releases into one current source tree; previous ZIP files are not embedded inside this archive.
- Keeps approved plan prices: Monthly Pro ₦8,000/month, Annual Pro ₦76,000/year, Lifetime Pro ₦350,000 one-time.
- Keeps the displayed AI allowance policy: ₦500/month for Monthly Pro, ₦1,000/year for Annual Pro, and no included AI credits for Lifetime Pro.
- Retains the existing AI provider error diagnostics and removal of unnecessary customer-facing developer labels.
- Updates package metadata, release marker, and backend health version to 0.7.7.
- This is a consolidated source package, not a claim that all requested production workflows are complete.

## 0.7.6
- Improved safe, user-friendly AI provider error messages for authentication, model access, rate limits, quota and provider outages.
- Removed customer-facing developer notes about server-side AI keys and the “Honest status” label.
- Replaced “Configured on server” status wording with simpler availability wording.
- Cleaned up integration page copy without exposing provider secrets.
- These changes do not configure or validate the live provider API key; deployment environment and provider account must still be checked.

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
