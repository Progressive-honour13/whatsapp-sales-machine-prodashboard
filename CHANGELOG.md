## Release 0.6.2
- Improved delegated button handling and added visible feedback for actions that are not implemented.
- Added retry UI for page-render errors instead of leaving the main panel blank.
- Added differentiated proposed monthly role pricing in NGN; Owner remains free. Prices are display-only, not active billing.

# Changelog

## 0.6.1 — Integration view render hotfix
- Fixed the missing `integrations()` page renderer referenced by the main view router. That missing function could throw a `ReferenceError` while the app was rendering, resulting in a blank main panel.
- Added safe handling when `/api/config-status` is unavailable; the page still renders and shows integrations as not configured rather than breaking the app.
- Updated both `app.js` and `public/app.js` so the server source and served frontend stay in sync.
- This is a targeted frontend repair. It does not change Supabase data, credentials, workspace membership, or existing records, and it does not make external integrations live by itself.


## 0.5.4 — Branding and navigation correction
- Added a visible brand logo and product name to the dashboard top bar.
- Replaced text-symbol navigation marks with consistent inline SVG icons.
- Preserved the 76px collapsed / 255px hover-expanded desktop sidebar.
- Kept the existing Supabase project configuration and data schema unchanged.
- This release improves the presentation layer; it does not claim that every planned integration or workflow is complete.

## Release 0.5.3 — Branding asset fix
- Explicitly includes the WSM Pro SVG logo at `public/assets/wsm-logo.svg`.
- Adds an SVG favicon at `public/favicon.svg` and links it from the served HTML.
- Keeps the existing Release 0.5.2 privacy, security, theme, and app files.

# Changelog

## 0.5.2
- Added required Terms of Use and Privacy Notice acknowledgement for sign-in and sign-up (not password reset).
- Added in-app starter Terms of Use and Privacy Notice dialogs plus security guidance.
- Expanded Settings with privacy/data protection and security practices.
- Added persistent light/dark theme preference.
- Included dashboard UI reference image in docs.
- Synchronized root and public frontend copies.

# Changelog

## 0.5.1 — Corrected complete package
- Synced the latest user-provided frontend files into the actual served `public/` directory and matching root copies.
- Included the logo at `public/assets/wsm-logo.svg`, matching the HTML image path.
- Preserved the existing Express/Supabase backend, schema, setup instructions and environment example.
- Added a smoke test for the hover sidebar and logo asset path.


## 0.4.0 — Loading and responsiveness
- Added an immediate branded first-paint loading screen while configuration and saved authentication state are checked.
- Added a consistent animated loading overlay for dashboard navigation, sign-in, record saves, task completion, pipeline updates, refresh, and sign-out.
- Added clear offline/online feedback and loader recovery when initialization fails.
- Loaded workspace records in parallel while reporting partial failures instead of silently making every failed section look empty.
- Disabled caching on API responses to avoid stale authenticated responses.
- Preserved Supabase project configuration through placeholders; no service-role or private keys are included.

## 0.3.0 — Stability baseline
- Improved session-token validation and one-time session refresh/retry on 401 responses.
- Added smoke tests and deployment checklist.


## 0.5.5 — Settings and membership clarity
- Expanded Settings into 20 distinct configuration and administration areas.
- Added a membership summary that displays the signed-in user's actual workspace and role returned by the API.
- Expanded Team & Roles to explain role responsibilities and the missing secure invitation/role-management workflows.
- Clearly labels settings that are informational, device-local, read-only, or not yet backed by a server workflow.
- No database migrations, membership changes, or new third-party integrations are claimed in this release.


## 0.5.6 — Explicit settings sections
- Made the requested Settings areas explicit: Account Settings, Workspace Settings, Team Members / Membership & Roles, Notifications, Integrations, Security & Privacy, Billing & Subscription, and Data Management & Backups.
- Clarified which settings are informational or read-only and which backend workflows are not implemented, to avoid implying unavailable functionality.
- No database schema, credentials, Supabase project, workspace, or existing records changed.
