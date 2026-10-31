# WSM Pro 0.9.3

- Workspace management now displays all current memberships as individual workspace cards and supports switching directly from each card.
- Added invitation-code creation for workspace owners/admins and code-based joining for other signed-in users. Invitation codes expire after seven days and are single-use. Joined memberships do not count as owned workspaces.
- Added an Explore demo products action that adds four clearly labelled sample products to the active workspace, without duplicating existing demo SKUs.
- Added Supabase migration `20261031_workspace_invitations.sql` for secure server-only invitation storage.

## Apply before deployment
Apply `supabase/migrations/20261031_workspace_invitations.sql` in the connected Supabase project's SQL Editor. The service role key must already be configured in Render for the invitation endpoints.
