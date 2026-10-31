# WSM Pro Release 0.8.8 — Workspace-focused build

- Removes the profile-picture upload UI and upload handler as requested. The `profile-avatars` bucket is not used by this release.
- Retains workspace creation and switching UI with a three-membership limit.
- Retains the workspace creation RPC migration; it does not create a workspace by itself.
- Adds a read-only diagnostic SQL file at `supabase/diagnostics/workspace_status.sql`.

## Important
This package has not been tested against the live Supabase project or Render deployment. Compare it with the current GitHub repository before replacing files. If workspace loading still fails, use the diagnostic query and inspect the actual `/api/me` response and browser Network response; do not blindly rerun migrations or replace the live app.
