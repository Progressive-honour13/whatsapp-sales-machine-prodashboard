## 0.9.36 — Password re-confirmation for protected actions
- Require password re-confirmation to reveal each account/workspace ID and before signing out.
- Keep IDs hidden by default and re-hide them when leaving the account settings screen or switching workspaces.

## 0.9.35 — Account & workspace identifiers
- Added live authenticated User ID and active Workspace ID display under Settings → Account & security.
- Added copy controls and active-workspace-aware ID display.
- Reused the existing authenticated `/api/me` response; no database migration required.
- Cross-workspace security testing and deployment remain separate verification tasks.

## 0.9.26 — Team collaboration and WSM identity refresh
- Added workspace-scoped collaboration records for task comments, internal announcements, mentions, shared customer notes, internal messages, secure file links, calendar events, team channels, channel messages and activity notes.
- Added member directory, task assignment and collaboration API routes.
- Added an additive Supabase migration for collaboration storage and task assignees.
- Refreshed the WSM brand mark and aligned favicon, app icon, Apple touch icon and installable web-app manifest.
- Preserved temporary `WSM_TEST_MODE` for paid-feature verification; payment gates remain enabled by default.
- Automated verification: 86 tests passed.

## 0.9.25 — Temporary free verification mode
- Added opt-in server-side test access for feature verification without disabling normal payment enforcement by default.
