# WSM Pro 0.9.26 — Team & Collaboration

## Included in this working release
- Workspace member directory (membership IDs and assigned workspace roles).
- Existing invitation-code flow retained.
- Task assignment to a member of the current workspace.
- Workspace-scoped task comments, internal announcements, mentions, shared customer notes, internal messages, secure file links, calendar events, team channels, channel messages and activity notes.
- Collaboration entries are stored in the existing project database in `wsm_team_collaboration` and scoped to the selected workspace.
- A shared WSM Pro brand mark is used for the in-app logo, favicon and installable web-app icon.
- Temporary test access continues to unlock paid feature gates and record caps when `WSM_TEST_MODE=true` is configured on the server.

## Required database step
Apply `supabase/migrations/20261108170000_team_collaboration_core.sql` to the existing database. This is additive: it creates the collaboration table and adds `assigned_to` to the existing tasks table. It does not drop or replace customer data.

## Honest capability boundaries
The current release supports stored collaboration posts, member-scoped task assignment and shareable HTTPS file links. It does not yet provide direct binary uploads, real-time chat/push delivery, calendar-provider synchronisation, full member lifecycle administration, or a complete granular role-permission matrix. Those areas must remain Partially Implemented until their complete workflows and multi-user security tests pass.

## Temporary paid-feature verification
Set `WSM_TEST_MODE=true` in the server environment to unlock paid-tier feature gates and record caps for verification. This is a temporary test bypass, not a payment or subscription. Disable it before public/commercial use. Actual subscription activation still requires provider verification.
