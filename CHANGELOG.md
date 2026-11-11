## 0.9.26 — Team collaboration and WSM identity refresh
- Added workspace-scoped collaboration records for task comments, internal announcements, mentions, shared customer notes, internal messages, secure file links, calendar events, team channels, channel messages and activity notes.
- Added member directory, task assignment and collaboration API routes.
- Added an additive Supabase migration for collaboration storage and task assignees.
- Refreshed the WSM brand mark and aligned favicon, app icon, Apple touch icon and installable web-app manifest.
- Preserved temporary `WSM_TEST_MODE` for paid-feature verification; payment gates remain enabled by default.
- Automated verification: 86 tests passed.

## 0.9.25 — Temporary free verification mode
- Added opt-in server-side test access for feature verification without disabling normal payment enforcement by default.
