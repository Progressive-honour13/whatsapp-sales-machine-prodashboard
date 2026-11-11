# WSM Pro — Team & Collaboration Scope

## Purpose
Provide secure, workspace-scoped collaboration for businesses, schools and sales teams. Team collaboration is a core WSM Pro workflow, not a collection of role labels.

## Required capabilities
1. **Membership lifecycle:** invite by email or secure invitation link/code; accept, decline, revoke, resend, expire and remove members; prevent duplicate or cross-workspace invitations.
2. **Member directory:** name, avatar, email, role, status, invitation state, last active timestamp where available, and profile editing with permission checks.
3. **Roles and permissions:** Owner, Administrator, Manager, Sales, Support, Finance, Auditor and optional Education roles. Permissions must be granular and enforced on every API route and database row policy, not just hidden in the UI.
4. **Ownership and assignment:** assign leads, contacts, opportunities, tasks and support work to members; reassign work; preserve assignment history; handle removal of a member who owns open records.
5. **Collaboration:** internal notes, @mentions, comments, record activity timeline, shared task context, file attachments with access checks, and notifications for assignments and mentions.
6. **Team workload:** assigned/open/overdue/completed work by member, opportunity ownership, follow-up performance and workload views. Metrics must use actual records and respect access scope.
7. **Workspace governance:** workspace settings, member limits by paid entitlement, invitation policy, audit trail for privileged changes, export and member offboarding.
8. **Security:** least privilege, server-side authorization, tenant isolation, RLS verification, secure invitation token hashing, expiry, rate limits and tests with multiple users and roles.

## Suggested permission matrix
| Capability | Owner | Admin | Manager | Sales | Support | Finance | Auditor |
|---|---|---|---|---|---|---|---|
| Billing and ownership | Full | No by default | No | No | No | View if granted | Read-only if granted |
| Invite/manage members | Full | Workspace scope | No by default | No | No | No | No |
| View all contacts/leads | Full | Full | Team scope | Assigned/team scope | Support scope | No by default | Read-only if granted |
| Edit contacts/leads | Full | Full | Team scope | Assigned/team scope | Support scope | No | No |
| Opportunities and pipeline | Full | Full | Team scope | Assigned/team scope | No by default | View if granted | Read-only if granted |
| Tasks and follow-ups | Full | Full | Team scope | Assigned/team scope | Support scope | Assigned finance tasks | Read-only if granted |
| Products and orders | Full | Full | As granted | As granted | View limited | Finance scope | Read-only if granted |
| Reports | Full | Full | Team scope | Own/team scope | Support scope | Finance scope | Read-only if granted |
| Audit log | Full | As granted | No by default | No | No | No | Read-only if granted |

## Existing implementation observed in v0.9.25
- Workspace membership and invitation endpoints exist.
- The UI offers an invitation code and a role selector.
- Role labels are displayed, but the existing UI itself warns that fine-grained permission enforcement across every API and RLS policy is not complete.
- The current Team page must therefore remain **Partially Implemented** until the server authorization matrix, record assignment, collaboration features and multi-user security tests are completed.

## Acceptance tests before Fully Implemented
- A user cannot read, edit, export or delete another workspace's records.
- Each role is tested against every protected API action.
- Invitation expiry, revocation, replay and duplicate acceptance are tested.
- Assignment, reassignment and member offboarding preserve record integrity.
- Activity history records privileged actions with actor, workspace, target and timestamp.
- Notifications and mentions do not disclose records to unauthorised members.
- UI controls match server permissions, but server checks remain authoritative.
