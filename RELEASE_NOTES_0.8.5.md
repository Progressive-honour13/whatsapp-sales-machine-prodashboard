# WSM Pro Release 0.8.5 — Simplified, Vibrant Settings

## Included
- Reorganised Settings into 14 clearer sections, combining overlapping security/privacy and data/backup controls.
- Added vibrant, responsive settings cards with an explicit clickable button for each settings feature.
- Preserved light/dark theme buttons and wired applicable cards to existing Team, Connections, Plans, Contacts and legal-notice screens.
- Added honest status messages for settings whose backend workflows are not yet implemented. Buttons do not pretend unsupported changes were saved.
- Kept workspace and membership details read-only where a secure server-side update workflow is not available.
- Kept the existing Supabase schema unchanged.

## Verification
- Automated tests: see `TEST_REPORT_0.8.5.md`.
- JavaScript syntax checks: see `TEST_REPORT_0.8.5.md`.
- Live Render and Supabase testing has not been performed as part of this package preparation.
