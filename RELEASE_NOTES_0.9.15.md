# WSM Pro 0.9.15 — Independent scrolling layout

## Implemented
- The signed-in application shell is constrained to the viewport height.
- The desktop sidebar remains anchored while the main workspace scrolls independently.
- The main application header remains sticky within the main workspace.
- The sidebar retains its own vertical scrolling for long navigation lists.
- On narrow screens, the sidebar remains an off-canvas navigation drawer and the main content retains its own scroll container.

## Scope and verification
- This release changes the application layout CSS only, plus the version and release notes.
- No API keys, environment variables, database schema, migrations, authentication, billing, user records, or provider settings were changed.
- This package has not been deployed to Render and has not been tested in the user's authenticated live browser.
- Desktop and mobile visual verification remains required before production deployment.
