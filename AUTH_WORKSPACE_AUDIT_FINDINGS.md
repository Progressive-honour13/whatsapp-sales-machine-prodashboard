# Authentication & Workspace Audit Findings

Updated: 2026-11-21
Branch: `audit/wsm-pro-final-production-verification`
Scope: source review and CI; live Supabase/Render user flows have not been executed.

## Verified automated evidence

Latest completed CI run for commit `96e96b3697243fcd59582a38e36d46dffeafb509`:
- Node 20, 22, and 24: successful.
- Syntax check: successful.
- `npm audit --omit=dev --audit-level=high`: successful.
- Automated tests: **200 passed, 0 failed**.
- HTTP smoke: `/api/health` returned 200; `/app.js` returned 200; `/server.js` and `/public/server.js` returned 404.
- Smoke run was against CI's isolated app with Supabase unconfigured, not production.

## Repairs on audit branch

1. Invitation redemption moved to a database RPC that row-locks the invitation, checks expiry and usage count, creates membership and increments usage within one transaction.
2. RPC execution privileges are revoked from PUBLIC, anon and authenticated; service_role receives execute.
3. Membership insert uses `ON CONFLICT` and checks affected rows, protecting against concurrent invitation attempts that race to add the same membership.
4. Server invitation role validation no longer accepts the unsupported `member` role, which conflicts with the role constraint in the schema.
5. Regression tests added for invite locking, expiry/use checks, idempotent membership conflict, RPC privilege restrictions, auth token verification, workspace membership checks and role-based API permissions.
6. The generic `/api/data` routes now apply a role permission matrix on the audit branch (owner/admin/manager full access; sales/support/finance/educator/department_head scoped access; auditor and data_protection read-only). CI verifies the matrix and route guards.
7. A **draft, not applied** RLS migration is included at `supabase/migrations/20261121_workspace_role_rls_permissions.sql` to align core tables with the same matrix. It requires staging review and production approval before application.

## Code-reviewed foundations (not live passes)

- Auth middleware requires a Bearer token and verifies it with Supabase Auth `getUser(token)`.
- API responses are marked no-store.
- Workspace data API requires a workspace ID and verifies that the authenticated user has membership in that workspace before data operations.
- Workspace creation uses an authenticated database RPC, an advisory transaction lock and an owner-membership insert. The current policy is two free owned workspaces.
- Business table RLS policies are membership-based in the inspected core schema.

## Important outstanding risk: role-level permissions

Core RLS policies generally authorize CRUD by workspace membership, not by the member's specific role. The schema includes an explicit note that fine-grained role policies are not yet implemented. The audit branch now has server-side per-role route guards, and automated tests pass for that matrix. However, direct authenticated Supabase access is still protected by the older membership-only RLS policies, so the role matrix is not yet enforced at the database layer.

Therefore, role permissions are **PARTIALLY IMPLEMENTED / NOT VERIFIED IN PRODUCTION**. The audit-branch server matrix and regression tests are passing; corresponding RLS role enforcement, direct authenticated database access tests and end-to-end role testing remain.

## Live Supabase read-only security checks performed

A controlled SQL transaction simulated the `authenticated` database role and set the JWT subject to existing user IDs, then rolled back. Results:
- User `422c01de-35b7-427b-8e62-903a1b9affc1` could see their own membership row in workspace `789834b7-12a9-49ce-b22e-4d545f8e7a76` (1 row).
- The same user could not pass `is_workspace_member()` for workspace `ed52c1b1-c131-4a6e-bfd6-7f463c03aa59` (false), and foreign membership query returned 0 rows.
- User `9001dd9f-3205-4012-96e8-6b4e84a498b3` saw only their 2 membership rows when querying their own membership records.

These are **live database RLS/function checks using a simulated JWT subject**, not actual Supabase Auth tokens or browser sessions. No records were inserted/updated/deleted and each transaction rolled back.

Live function ACLs were also re-queried: `create_workspace_for_current_user`, `is_workspace_member`, and `wsm_is_current_user_workspace_member` have `EXECUTE` denied to `anon` and granted to `authenticated`/`service_role`; trigger helper `set_workspace_id_from_membership` has execution denied to anon, authenticated and service_role (trigger-owned execution only).

## Live tests blocked / pending

- Real Supabase sign-up, login, invalid password, session persistence, refresh, logout, recovery and redirect behavior with actual Auth tokens.
- Two real test users and workspaces; direct IDOR attempts for read/update/delete against business records.
- Direct authenticated client testing of role-based RLS (role policies are not yet installed; the included migration remains a draft).
- Invite creation, acceptance, expiry, reuse, removal/revocation, and concurrent redemption against the configured database.
- Deployment and migration application to production are intentionally not performed.

## Acceptance

Do not label Authentication, Workspace Isolation, or Roles as VERIFIED IN PRODUCTION until the live tests above are performed. Automated CI passing is evidence of source/test health, not proof of production database security.
