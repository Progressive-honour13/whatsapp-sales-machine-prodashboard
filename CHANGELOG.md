# Release 0.6.5 — Build Status moved to Settings only

- Removed the Build Status & Help shortcut from the top header.
- Removed the standalone Build Status route so it is not exposed as a separate navigation destination.
- Added the full Build Status information inside Settings, including Built Now, Your Setup, Not Connected Yet, Before Real Use, Testing Plan, Security, and Product Boundary.
- Kept Overview focused on operational business information.
- Kept the existing sidebar modules and other working navigation unchanged.
- Kept root and served `public/` frontend files in sync.

## Important
Build status statements are informational and do not certify that listed features are production-ready. This change does not modify the database or connect integrations.

# Release 0.6.3 — Benefits and Pay Click

- Added a benefit statement to every main workspace screen.
- Added a consistent “Pay / View plans” button throughout the app.
- Added role-specific “Pay / Choose plan” buttons for paid seats; Owner remains free.
- Clicks provide an honest status message: prices are proposals and secure checkout is not connected, so no charge is taken.
- Kept root and `public/` frontend copies in sync.

## Important
This release does not activate Paystack checkout, payment verification, recurring billing, or subscription entitlements. Do not treat the buttons as a live payment gateway. Configure and test the server-side checkout flow before collecting payments. No database schema or records were changed.


## Release 0.6.4 — Clickable account identity
- Made the sidebar account identity (initial/avatar, email address, and Workspace member label) a keyboard-accessible button that opens Settings.
- Kept Sign out as a separate action so clicking the account identity does not interfere with sign-out.
- Updated both root and served public frontend copies.


## 0.6.6 — Password visibility and education navigation
- Added a Show/Hide password control to the authentication screen. It changes only the field visibility and never stores or sends the password.
- Added action buttons to each Education workspace overview card. Buttons route to existing contacts, products, tasks, team, or settings screens.
- Added a prominent Open admissions & enquiries button that opens Contacts & leads.
- Clearly noted that these routes open existing general modules; dedicated student-information workflows are not implied to be complete.
- Kept root frontend files and `public/` frontend copies synchronized.


## 0.6.7 — staged integration implementation
- Added server-side Paystack checkout initialization and transaction verification with fixed server-side role prices. Verification does not grant entitlements.
- Added WhatsApp Business Platform outbound text send endpoint restricted to workspace contacts marked opted-in.
- Added OpenAI Responses API drafting endpoint.
- Added Integrations UI actions for checkout, verification, WhatsApp sending and AI drafting; secret values are never shown in the browser.
- Added environment setup guidance and explicit limitations.
- Not complete: payment webhook processing/ledger/entitlements, WhatsApp inbound webhooks and delivery receipts, full subscription lifecycle and production security review.
