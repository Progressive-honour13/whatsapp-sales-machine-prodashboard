# WSM Pro 0.9.12 — workspace invitations and fixed navigation

## What changed
- The desktop navigation rail is fixed to the viewport and does not move with page scrolling. Its own vertical scrollbar appears only while the pointer is over the rail or it has keyboard focus. Mobile retains the slide-out menu.
- Invitation creation now distinguishes a missing migration/table from other database failures and logs safe diagnostic metadata on the server (never the invite code or credentials).
- Added an idempotent repair migration for the existing Supabase project.

## Required one-time database step
The prior release already contained an earlier invitation migration, but the live error means the live Supabase database may not have received it, or its schema cache has not refreshed. This ZIP cannot apply SQL to your hosted database automatically.

1. Open the existing **WhatsApp Sales Machine Pro** project in Supabase.
2. Open **SQL Editor** and create a new query.
3. Open `supabase/migrations/20261102_workspace_invitations_repair.sql` from this package, copy its complete contents into SQL Editor, and run it.
4. Confirm the final query returns `public.wsm_workspace_invites`.
5. In Supabase, allow a short time for the API schema cache to refresh; then restart the existing Render web service (Manual Deploy / Restart). Do not create a new project or service.
6. Sign back into WSM Pro and retry **Team & roles → Create invitation code**.

## If it still fails
Check the existing Render service logs for `Workspace invitation insert failed`. The server response will now distinguish a missing migration from a different database error. Do not share service-role keys, access tokens, or invitation codes in screenshots.

## Security
The invitation table has RLS enabled, denies direct access to anon/authenticated roles, and grants access only to the server-side `service_role` client. The invitation token is stored as a SHA-256 hash. Keep `SUPABASE_SERVICE_ROLE_KEY` only in Render environment variables.

## Verification boundary
The SQL migration is included but is not applied to the hosted Supabase project by packaging this ZIP. The navigation changes are local source changes and require deployment to appear in the live application.
