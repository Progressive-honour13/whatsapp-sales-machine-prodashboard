# WSM PRO v0.9.36 — Password re-confirmation for protected actions

- User ID and active Workspace ID are hidden by default in Account & security.
- Revealing each identifier separately requires re-entering the password for the currently signed-in account.
- Copy is available only after that specific identifier has been revealed.
- Revealed IDs are hidden again when leaving Account & security, switching workspaces, or signing out.
- Both the main sign-out control and the workspace-setup sign-out control require password re-confirmation before the session is ended.
- Password verification is performed through Supabase Auth using the signed-in email; the returned user ID must match the current session user. Passwords are not stored or sent to the WSM application server.

This is a source release. It has not been deployed to Render, and live Supabase/browser testing remains required.
