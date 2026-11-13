# WSM PRO — Authentication & Workspace Security Audit
**Audited source:** v0.9.33  
**Audit type:** Static source and SQL migration review  
**Date:** 13 November 2026

## Executive result
The project has useful security foundations: authenticated API middleware validates Supabase access tokens, database requests use the caller's JWT (so Supabase RLS can apply), business data endpoints require a workspace ID and check membership, and core business tables have workspace-membership RLS policies.

**The workspace isolation milestone is not yet production-ready.** The source contains several gaps in role enforcement, relationship integrity, and consistency between old and new workspace policies. No live database test was performed, so this is a source audit, not proof of deployed database behavior.

## A. Present in source

| Area | Evidence in source | Assessment |
|---|---|---|
| Authenticated API middleware | `server.js` validates bearer token with Supabase `auth.getUser()` | Present |
| Caller-scoped database client | `server.js` creates Supabase client with caller JWT | Good foundation |
| Workspace selection required for generic data API | `/api/data` middleware requires `x-workspace-id` | Present |
| Membership check before generic data access | Middleware checks `(user_id, workspace_id)` membership | Present |
| Workspace filter on CRUD | Generic data queries filter by `activeWorkspaceId` | Present |
| Core-table RLS | RLS enabled on workspaces, memberships, contacts, tasks, products, templates, opportunities, conversations, messages, orders, subscriptions, audit events | Present |
| Workspace creation RPC | Security-definer RPC checks authenticated caller and owned workspaces | Present, but plan rules are outdated |
| Invitation token hashing | Random invite code is SHA-256 hashed before storage | Present |
| Invite role check at creation | Only owner/admin can create invites in API | Present |
| Task assignee membership check | API verifies assignee belongs to active workspace | Present |
| Test coverage | 88 repository tests passed in the prior verified source package | Static tests only; not cross-account isolation tests |

## B. Present but needs updating or hardening

### 1. Workspace plan limits are inconsistent
The user's approved policy is:
- Free: 2 owned workspaces
- Basic PRO: 3
- Growth PRO: 5
- Business PRO: 10
- Enterprise PRO: unlimited
- Invited memberships do not count against owned-workspace limits.
- Downgrading must not delete existing workspaces.

The current `create_workspace_for_current_user` migration checks only two owned workspaces plus a separate additional-workspace entitlement. It does not implement the tiered 2/3/5/10/unlimited plan rule. The older `20261029_manual_workspace_creation.sql` contains a separate hard-coded three-membership limit and counts memberships rather than owned workspaces. Migration ordering and actual deployed function definition must be confirmed.

### 2. Role definitions exist, but general data permissions are not role-based
`workspace_members.role` contains owner, admin, manager, sales, support, finance, educator, department_head, auditor, and data_protection. However, the core RLS policies generally grant every workspace member SELECT, INSERT, UPDATE, and DELETE on business tables. The generic `/api/data` CRUD routes do not enforce a role/permission matrix.

### 3. Workspace membership and workspace management
The base schema gives members read access to their own membership rows and gives members read access to workspaces. It does not provide a complete, role-controlled workspace rename, archive, ownership-transfer, member-removal, or member-role-change workflow. Those operations need explicit server-side authorization and safe database functions.

### 4. Team collaboration RLS
The collaboration migration restricts reads and inserts to workspace members. Its update and delete policies only check `created_by = auth.uid()` and do not also check current workspace membership. The API adds a workspace membership check, but direct Supabase access should be protected by RLS too.

### 5. Related-record workspace integrity
The schema uses separate foreign keys for relationships such as:
- tasks → contacts
- opportunities → contacts/products
- conversations → contacts
- messages → conversations
- orders → contacts/products
- consent events → contacts
- payment events → orders

These foreign keys do not by themselves guarantee that both linked records belong to the same workspace. Composite workspace-scoped foreign keys or equivalent database constraints/trigger validation are needed.

### 6. Workspace reassignment on update
The workspace assignment trigger runs before INSERT. RLS checks membership for updates, but a user who belongs to two workspaces may be able to change a row's `workspace_id` through direct database access if the row passes the policies. Decide whether records must be immutable to their original workspace, then enforce that at database level.

### 7. Additional business tables have incomplete client policies
The additive business migration creates organisation_profiles, departments, user_preferences, data_subject_requests, consent_events, payment_events, and integration_webhook_events. Several are read-only for authenticated clients; integration webhook events are intentionally service-only. The application needs explicit, least-privilege server workflows for any required writes.

### 8. Workspace identity / profile data
The `user_preferences` table includes avatar_url and profile fields, but the v0.9.33 release notes only establish display of an existing saved/auth avatar URL. The profile photo upload/storage lifecycle is not established by this audit.

## C. Required capabilities not found or not established in source

These are not all necessarily absent from the whole product; they are absent, incomplete, or not proven in the audited source:

1. A complete role-permission matrix enforced on every server route and by RLS.
2. Automated two-account/two-workspace isolation tests proving User A cannot read, update, delete, or infer User B's records.
3. Cross-workspace foreign-key protections for all related records.
4. Database enforcement preventing unauthorized workspace reassignment.
5. Safe owner/admin workflows for member role changes, removals, ownership transfer, and workspace archival.
6. Tier-based owned-workspace limits matching the approved Free/Basic/Growth/Business/Enterprise policy.
7. Atomic invitation redemption with a single database transaction/locking strategy to prevent simultaneous uses exceeding `max_uses`.
8. A complete audit trail for sensitive actions (membership changes, role changes, exports, deletes, payment entitlements, admin actions).
9. A tested backup and restore procedure.
10. A production migration ledger / verified record of which migrations have actually been applied to the connected Supabase project.

## D. Application route coverage gap
The generic `/api/data/:table` allowlist is derived from `schemas`, which currently covers contacts, tasks, products, message_templates, and opportunities. The base database also contains conversations, messages, orders, subscriptions, and audit_events, but those are not exposed through that generic CRUD allowlist. They may have separate specialized routes or future UI modules, but no complete generic CRUD path was found for them in this audit.

## E. Priority order to close the milestone

**P0 — before production use**
1. Confirm exact deployed schema/migration state from Supabase.
2. Build and enforce the role-permission matrix in API and RLS.
3. Fix collaboration update/delete RLS to require current membership and appropriate permission.
4. Add workspace-consistent relationship constraints for linked records.
5. Prevent cross-workspace record reassignment.
6. Run two-user/two-workspace isolation tests against a staging Supabase project.

**P1 — next**
7. Replace inconsistent workspace-count logic with the approved tier-based owned-workspace policy.
8. Make invitation redemption atomic and validate role allowlists at the database boundary.
9. Add owner/admin member-management and workspace lifecycle workflows.
10. Complete audit logging and backup/restore validation.

**P2 — after core security**
11. Complete missing CRUD/service workflows for operational modules.
12. Complete profile image upload/storage with per-user object policies.
13. Add security monitoring, rate limits, alerting and incident response procedures.

## F. What was not done in this audit
- No SQL was applied to the live Supabase project.
- No Render deployment was performed.
- No credentials or environment values were printed.
- No live Paystack, WhatsApp, AI, TinyFish, or ElevenLabs request was made.
- No user data was read or modified.
- No claim is made that the live production database is secure based only on source inspection.

## G. Required next technical action
Create a staging-only hardening migration and automated integration tests after confirming the deployed migration state. Back up staging first. Do not apply a speculative RLS migration directly to production because policy changes can lock out legitimate users or disrupt existing data access.
