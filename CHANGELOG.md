# Release 0.6.3 — Benefits and Pay Click

- Added a benefit statement to every main workspace screen.
- Added a consistent “Pay / View plans” button throughout the app.
- Added role-specific “Pay / Choose plan” buttons for paid seats; Owner remains free.
- Clicks provide an honest status message: prices are proposals and secure checkout is not connected, so no charge is taken.
- Kept root and `public/` frontend copies in sync.

## Important
This release does not activate Paystack checkout, payment verification, recurring billing, or subscription entitlements. Do not treat the buttons as a live payment gateway. Configure and test the server-side checkout flow before collecting payments. No database schema or records were changed.
