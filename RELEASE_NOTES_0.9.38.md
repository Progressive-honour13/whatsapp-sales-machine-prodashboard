# WSM PRO v0.9.38 — Shareable Workspace Invitations

## Added
- Copy invitation code.
- Copy a shareable acceptance link.
- Open WhatsApp with a prefilled invitation message.
- Open an email draft with invitation details.
- Join Workspace reads the `invite` URL parameter and pre-fills the invitation code.

## Existing invitation rules
- Invitation expires after 7 days.
- Invitation is single-use.
- Existing invitation creation and redemption API endpoints are reused.

## Database
No new table, column, policy, trigger, or function is introduced by this share-flow update. Existing workspace invitation migrations remain necessary.

## Verification limits
WhatsApp/email handoff requires a compatible app or mail client. End-to-end redemption must be tested with two separate authenticated accounts before production release.
