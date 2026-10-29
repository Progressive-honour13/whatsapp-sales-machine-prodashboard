# WSM Pro Release 0.8.6 — Clickable Feature Controls

## Goal
Make sure every visible application module and feature tile has a clear click/tap path, while being honest about functions that need backend implementation.

## Changes
- Preserves the existing main navigation routes for Overview, Contacts, Sales Pipeline, Tasks & Follow-ups, Message Templates, Products & Services, Education Workspace, Reports, Team & Roles, Plans & Upgrade, Connections, and Settings.
- Settings cards retain an explicit action button; supported sections navigate to their module, while incomplete settings explain their current status instead of silently pretending to save changes.
- Education workflow tiles navigate to the relevant existing general module.
- Team role cards retain plan-selection buttons; the Owner card now has a clickable “View owner permissions” control.
- Unimplemented actions are reported clearly and are not represented as completed backend workflows.
- No database schema or production environment variables are changed by this UI-focused release.

## Important limitation
Clickable controls do not mean every underlying feature is fully implemented. Team invitations/role changes, audit history, background notifications, full backup/restore, self-service workspace editing/deletion, and subscription entitlements still require secure backend workflows and live testing.

## Deployment safety
Compare this package with the current GitHub repository before replacing files. Test against the live Supabase schema in a safe environment before deploying to Render.
