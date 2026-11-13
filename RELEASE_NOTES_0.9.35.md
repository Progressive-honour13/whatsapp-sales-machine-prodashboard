# WSM PRO 0.9.35 — Account & Workspace Identifiers

## Added
- Added an Account & Workspace Information section under Settings → Account & security.
- Displays the authenticated user's actual User ID from `/api/me`.
- Displays the currently active Workspace ID from the selected workspace membership.
- Added working copy controls for both identifiers, with a clipboard fallback.
- Shows the active workspace name and business profile context.
- Workspace ID display follows the active workspace selection; User ID remains account-scoped.

## Security and implementation notes
- No new API endpoint or database migration was required. The existing authenticated `/api/me` response already supplies the user ID and workspace membership IDs.
- Identifiers are rendered from the current authenticated profile and selected workspace state; no sample IDs are hardcoded.
- This change does not expose another user's private account details.
- Cross-workspace authorization and live two-user RLS behaviour remain separate verification tasks.

## Verification status
- Source-level checks and automated tests must be run before this package is considered verified.
- This is a source update only; no Render deployment is claimed.
