# WSM Pro — Dashboard Create Workspace Update (v0.8.3)

This is an **update bundle/patch**, not a complete standalone project. It contains the `server.js` and browser `public/app.js` source supplied for review, the matching `package.json`, and a corrected Supabase SQL migration that enables explicit workspace creation for a signed-in user who has no membership.

## What this update does

- Uses the existing dashboard flow: after sign-in, the app calls `/api/me`; if the account has no membership, it shows the Create Workspace screen.
- The form posts to `POST /api/workspaces`.
- The backend calls `public.create_workspace_for_current_user(...)` through the authenticated Supabase client.
- The SQL function creates a workspace and assigns the authenticated caller the `owner` role in the same transaction.
- It refuses to create a workspace for an account that already belongs to one. It does not transfer or alter the existing `WhatsApp Sales Machine Pro` workspace.

## Apply safely

1. Back up your current repository and Supabase project first.
2. In your existing GitHub repository, compare `server.js`, `public/app.js`, and `package.json` with these files before replacing anything. Keep the existing `public/index.html`, CSS, and public configuration file; they are not included in this patch because they were not supplied here.
3. In Supabase SQL Editor, inspect the migration, then run `database/20261029_create_workspace_function.sql` against the **existing** project. This creates/replaces a function only; it does not create a workspace at migration time.
4. Confirm Render has the required `SUPABASE_URL` and `SUPABASE_ANON_KEY` environment variables. Never place a service-role key in browser code or expose it to users.
5. Deploy the matching code to Render.
6. Test with a separate test account that has no membership. Sign in, create a workspace, then confirm `/api/me` returns that workspace with role `owner`.
7. Test again with `bracademy2004@gmail.com`. The existing owner should continue seeing the existing workspace. Do not use the create flow to duplicate that workspace.

## Important limits

- The supplied dashboard code and SQL schema are from WSM Pro v0.8.3. This patch does not include `public/index.html`, CSS, or the public Supabase config file, so it is not a full project ZIP.
- The current schema design is one workspace per user. If another account should access the existing workspace instead of creating its own, implement a secure owner-controlled invitation/membership flow; do not use this create-workspace function for that case.
- Test in a development environment before production. Review RLS policies and function ownership before launch.

## Current billing release

WSM Pro 0.9.2 includes server-side Paystack billing for Pro Monthly (₦7,500 / one prepaid month), Pro Annual (₦75,000 / 12 prepaid months), Pro Lifetime (₦250,000 one-time), and unlimited additional owned workspaces (₦2,500 / one prepaid month or ₦25,000 / 12 prepaid months). Two owned workspaces are free. Apply `supabase/migrations/20261031_paystack_billing_entitlements.sql` and configure the server-only environment variables described in `SETUP.md` before testing checkout. Monthly and annual terms renew manually; automatic recurring card charging and detailed feature-by-feature Pro gating are not enabled in this release.
