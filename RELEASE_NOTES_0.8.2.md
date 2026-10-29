# WSM Pro 0.8.2 — Manual Workspace Creation

- Users who sign in without a workspace see a dedicated setup screen.
- Workspace creation happens only after the user submits the form; no automatic workspace creation occurs on sign-up, login, or deployment.
- Added an authenticated RPC-backed workspace creation API and an additive Supabase migration.
- Existing workspace and membership records are not migrated, deleted, renamed, or reassigned.
- The app checks membership before showing the dashboard.
- No Leadash branding or outside product descriptions were added to the app.

## Required deployment step
Apply `supabase/migrations/20261029_manual_workspace_creation.sql` to the intended Supabase project before deploying this release. The migration creates a function only; it does not create any workspace automatically. Existing users with memberships continue to their existing workspace. Users without a membership must create their own workspace manually.

## Validation
Run `npm test` and `node --check server.js` / `node --check app.js` before deployment. Live Supabase and payment end-to-end tests still require the configured project and credentials and are not claimed by this package.
