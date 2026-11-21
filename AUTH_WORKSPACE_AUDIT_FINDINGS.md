# Authentication & Workspace Audit Findings

Updated: 2026-11-21 (latest audit pass)
Branch: `audit/wsm-pro-final-production-verification`
Scope: source review, CI and read-only live Supabase metadata/advisor inspection. Live Supabase/Render user flows have not been executed.

## Verified automated evidence

Latest completed CI run for audit commit `1d76f15a81850f53feb20987a09dcbaa0410863e`:
- Node 20, 22, and 24: successful.
- Syntax check: successful.
- `npm audit --omit=dev --audit-level=high`: successful.
- Automated tests: **200 passed, 0 failed**.
- HTTP smoke: `/api/health` returned 200; `/app.js` returned 200; `/server.js` and `/public/server.js` returned 404.
- The smoke test was against CI's isolated app with Supabase unconfigured, not production.
- GitHub Actions emitted a warning that its Node 20-based checkout/setup actions are being forced to Node 24; it did not fail the checks.

## Repairs on audit branch

1. Invitation redemption moved to a database RPC that row-locks the invitation, checks expiry and usage count, creates membership and increments usage within one transaction.
2. RPC execution privileges are revoked from PUBLIC, anon and authenticated; service_role receives execute.
3. Membership insert uses `ON CONFLICT` and checks affected rows, protecting against concurrent invitation attempts that race to add the same membership.
4. Server invitation role validation no longer accepts the unsupported `member` role, which conflicts with the role constraint in the schema.
5. Regression tests added for invite locking, expiry/use checks, idempotent membership conflict, RPC privilege restrictions, auth token verification, workspace membership checks and role-based API permissions. Admin-role invitations are now restricted to workspace owners; workspace admins can invite other supported non-admin roles. Invitation codes are explicitly single-use (7-day expiry).
6. The generic `/api/data` routes now apply a role permission matrix on the audit branch (owner/admin/manager full access; sales/support/finance/educator/department_head scoped access; auditor and data_protection read-only). CI verifies the matrix and route guards.
7. A **draft, not applied** RLS migration is included at `supabase/migrations/20261121_workspace_role_rls_permissions.sql`. It requires staging review, actual authenticated tests and approval before production application. Latest review also extended role-aware policies to `wsm_team_collaboration`: read-only roles can read; non-admin team roles can create and manage only their own collaboration records; owner/admin/manager can manage records workspace-wide. A separate invitation-route hardening now prevents workspace admins from inviting additional admins. The finance RLS grant was tightened so Finance can insert/update orders only, not subscriptions.

## Code-reviewed foundations (not live passes)

- Auth middleware requires a Bearer token and verifies it with Supabase Auth `getUser(token)`.
- API responses are marked no-store.
- Workspace data API requires a workspace ID and verifies that the authenticated user has membership in that workspace before data operations.
- Workspace creation uses an authenticated database RPC, an advisory transaction lock and an owner-membership insert. The current policy is two free owned workspaces.
- Business table RLS policies in production are currently membership-based, not role-specific.

## Important outstanding risk: role-level permissions

The live database still has membership-based SELECT/INSERT/UPDATE/DELETE policies on the inspected core business tables and collaboration records. The audit branch includes server-side per-role route guards and a draft role-aware RLS migration covering core business tables, audit events and team collaboration. The latter has **not been applied or executed against a staging database**.

Therefore role permissions are **PARTIALLY IMPLEMENTED / NOT VERIFIED IN PRODUCTION**. Direct authenticated Supabase access may currently allow workspace members broader table access than the application's server-side role matrix intends, subject to workspace membership. The collaboration policies were also found to be membership-only in production; the draft migration now scopes them, but this fix remains untested.

## Live Supabase database inspection

Read-only metadata inspection confirmed:
- RLS is enabled on the inspected public tables.
- Core workspace records have membership-based CRUD policies.
- `workspaces` has a member-read policy; `workspace_members` has own-membership-read policy and no client write policies.
- `workspace_entitlements` and `wsm_workspace_invites` have RLS enabled and no client policies (service-side access is intended).
- The role CHECK constraint supports: owner, admin, manager, sales, support, finance, educator, department_head, auditor and data_protection.
- Function ACLs were queried and confirmed: `create_workspace_for_current_user`, `is_workspace_member`, and `wsm_is_current_user_workspace_member` are executable by authenticated/service_role but not anon; trigger helper `set_workspace_id_from_membership` has execute limited to its owner.

A read-only authenticated-role simulation was attempted, but the connector did not retain the JWT claim after role switching (`auth.uid()` returned NULL). This attempt produced zero rows and is **not valid evidence of tenant isolation**. No data was changed.

## Current Supabase advisor findings

Security advisor:
- **WARN:** leaked-password protection is disabled. Enable it in Supabase Auth settings before release.
- **WARN:** three SECURITY DEFINER functions are executable by authenticated users. They are intended RPCs, but their privilege checks and function bodies should remain under review.
- **INFO:** `workspace_entitlements` and `wsm_workspace_invites` have RLS enabled but no direct policies; server/service-role access is intended. Confirm no client-side direct access is expected.

Performance advisor:
- **INFO:** 26 foreign-key relationships lack covering indexes. This is an optimization backlog, not proof of a security failure.
- **WARN:** 4 RLS policies may re-evaluate auth/current-setting functions per row; optimize using the recommended `(select auth.<function>())` pattern when safely reviewed.
- **INFO:** 4 indexes reported unused. Do not remove them without usage and query review.

## Live tests pending

- Real Supabase sign-up, login, invalid password, session persistence, refresh, logout, recovery and redirect behavior with actual Auth tokens.
- Two controlled test users/workspaces; direct IDOR attempts for read/update/delete against business records.
- Direct authenticated client testing of role-based RLS. The role migration is not installed; connector simulation failed to establish `auth.uid()`, so tenant isolation has not been runtime-proven.
- Invite creation, acceptance, expiry, reuse, removal/revocation and concurrent redemption against the configured database.
- Live Render verification and post-deployment smoke tests. An external web fetch attempt to the Render URL was inaccessible/cache-miss in this environment; this does **not** prove the service is down, so live status remains unverified.
- Enable leaked-password protection and assess remaining security-advisor WARN items.

Production deployment and migrations are intentionally not performed.

## Acceptance

Do not label Authentication, Workspace Isolation, or Roles as **VERIFIED IN PRODUCTION** until the live tests above pass. Automated CI passing is evidence of source/test health, not proof of production database security. Latest fully completed CI on commit `dbf69cf1e56ee760595662bd16376e969359b5d9` passed 200 tests across Node 20/22/24. Subsequent owner-only-admin-invite changes are awaiting CI on commit `6fca6aa23b77d3f00af4d47b679b965d40e0eebb`.
