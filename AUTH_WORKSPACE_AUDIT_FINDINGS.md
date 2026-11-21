# Authentication & Workspace Audit Findings

Updated: 2026-11-21
Branch: `audit/wsm-pro-final-production-verification`
Scope: source review and CI; live Supabase/Render user flows have not been executed.

## Verified automated evidence

Latest completed CI run for commit `15200038f37da492106844ff1ac0845cc273f161`:
- Node 20, 22, and 24: successful.
- Syntax check: successful.
- `npm audit --omit=dev --audit-level=high`: successful.
- Automated tests: 197 passed, 0 failed.
- HTTP smoke: `/api/health` returned 200; `/app.js` returned 200; `/server.js` and `/public/server.js` returned 404.
- Smoke run was against CI's isolated app with Supabase unconfigured, not production.

## Repairs on audit branch

1. Invitation redemption moved to a database RPC that row-locks the invitation, checks expiry and usage count, creates membership and increments usage within one transaction.
2. RPC execution privileges are revoked from PUBLIC, anon and authenticated; service_role receives execute.
3. Membership insert uses `ON CONFLICT` and checks affected rows, protecting against concurrent invitation attempts that race to add the same membership.
4. Server invitation role validation no longer accepts the unsupported `member` role, which conflicts with the role constraint in the schema.
5. Regression tests added for invite locking, expiry/use checks, idempotent membership conflict, RPC privilege restrictions, auth token verification and workspace membership checks.

## Code-reviewed foundations (not live passes)

- Auth middleware requires a Bearer token and verifies it with Supabase Auth `getUser(token)`.
- API responses are marked no-store.
- Workspace data API requires a workspace ID and verifies that the authenticated user has membership in that workspace before data operations.
- Workspace creation uses an authenticated database RPC, an advisory transaction lock and an owner-membership insert. The current policy is two free owned workspaces.
- Business table RLS policies are membership-based in the inspected core schema.

## Important outstanding risk: role-level permissions

Core RLS policies generally authorize CRUD by workspace membership, not by the member's specific role. The schema includes an explicit note that fine-grained role policies are not yet implemented. The server's generic `/api/data` CRUD routes also do not enforce a per-role permission matrix.

Therefore, cross-workspace membership isolation is code-reviewed, but role-based permissions are **NOT VERIFIED / NOT ACCEPTED**. This requires a defined role-permission matrix, server enforcement, corresponding RLS policy enforcement for direct Supabase access, and regression tests.

## Live tests blocked / pending

- Real Supabase sign-up, login, invalid password, session persistence, refresh, logout, recovery and redirect behavior.
- Two real test users and two workspaces; direct IDOR attempts for read/update/delete.
- Live RLS verification through authenticated clients.
- Invite creation, acceptance, expiry, reuse, removal/revocation, and concurrent redemption against the configured database.
- Deployment and migration application to production are intentionally not performed.

## Acceptance

Do not label Authentication, Workspace Isolation, or Roles as VERIFIED IN PRODUCTION until the live tests above are performed. Automated CI passing is evidence of source/test health, not proof of production database security.
