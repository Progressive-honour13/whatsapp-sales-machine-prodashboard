# WSM Pro 0.9.8 — Navigation and AI Diagnostics

## Included
- Uses the previously supplied 0.9.7 package as its source baseline.
- Expands the desktop navigation sidebar to a persistent 292px layout with reusable, consistent navigation button styling.
- Keeps navigation labels and icons visible without requiring hover; adds clear active, hover, and keyboard-focus states.
- Preserves the mobile slide-out navigation behaviour.
- Improves AI provider test output so each configured provider displays its diagnostic category, HTTP status where available, and provider-returned error message.
- Updates package and health endpoint version to 0.9.8.

## Important AI limitation
This release improves visibility of provider failures. It does not make invalid, disabled, rate-limited, or unfunded third-party API credentials valid. No provider can be declared operational until the independent test succeeds against the live provider. The source package does not contain or require API secrets.

## Deployment
Deploy this package to the existing Render Web Service only after reviewing the changes. Keep the existing Supabase project and Render environment variables. Do not replace credentials or run database migrations for this UI/diagnostics-only update.
