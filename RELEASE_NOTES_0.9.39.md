# WSM PRO v0.9.39 — Join Workspace invitation experience

## Added
- Dedicated, visually highlighted **Join Workspace** item in the main navigation under Team & Workspaces.
- Dedicated Join Workspace screen with an invitation-code field.
- **Paste invitation code** reads the clipboard after a user click; if browser clipboard permission is unavailable, the user can paste manually with Ctrl+V.
- **Re-paste invitation code** clears the field and reads the latest clipboard contents again.
- Manual code entry remains available.
- Acceptance links containing `?invite=<code>` prefill the invitation field.
- **Join Workspace** submits the code through the existing workspace invitation endpoint and switches to the joined workspace on success.
- Existing v0.9.38 WhatsApp sharing, email sharing, copy-code and acceptance-link sharing are retained.

## Safety and scope
- No database migration was added.
- Invitation expiry, single-use enforcement and server-side membership checks remain handled by the existing invitation API.
- Clipboard access requires a secure context and browser permission; manual paste remains available as a fallback.

## Verification
- Local verification: 96 automated tests passed; JavaScript syntax checks passed; ZIP integrity passed. Details are recorded in `TEST_REPORT_0.9.39.md`.
- This ZIP is a source package. It is not deployed to Render and has not been live-tested with two accounts.
