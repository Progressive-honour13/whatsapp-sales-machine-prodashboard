# WSM PRO 0.9.29 — workspace reference accuracy

- Adds the two user-supplied Settings screenshots to `docs/` as Academy visual references.
- Adds `docs/ACADEMY_WORKSPACE_SCREEN_REFERENCE_0.9.29.md`, distinguishing Settings > General (read-only overview) from Settings > Workspace (workspace management and switching).
- Aligns package, application-reported and VERSION.txt version identifiers to 0.9.29.
- Adds a regression test for the existing workspace overview, workspace management UI, client-side switching handler and server-side membership guard.
- No database migration or production deployment is included.
- No new workspace behavior is claimed as implemented in this reference-focused release.

## Verified behavior in source

The Workspace panel already renders membership cards and a quick-switch dropdown. Its card action and dropdown handler update the active workspace ID, persist the selection locally, update the workspace label and reload workspace data. The server's workspace-scoped middleware requires an `x-workspace-id` and checks membership before allowing access.

## Verification boundary

Automated tests and source inspection do not replace an end-to-end test on the live Render deployment with two real workspace memberships. Confirm the live switch and resulting workspace-specific records before treating the flow as production-verified.
