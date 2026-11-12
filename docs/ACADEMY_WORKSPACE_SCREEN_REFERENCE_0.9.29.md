# WSM PRO Academy — Workspace screen reference (v0.9.29)

This guide is based on the two user-supplied WSM PRO screenshots dated 12 November 2026.
These screenshots are the visual source of truth for the workspace section of the Academy.

## Screen A — Settings > General

Reference image: `academy-settings-general-workspace-overview.png`

The General settings panel is an overview, not the workspace editing/switching screen.
It displays:
- Membership status.
- Active workspace name (shown in the supplied screenshot as **Selar Integration**).
- Workspace count (shown as **2 / 2** owned workspaces).
- AI gateway setup status.
- Quick configuration links, including **Manage workspaces**.

Academy narration: explain that this panel lets a user see which workspace is currently active.
Do not tell learners that they can edit or switch workspace details from this overview.

## Screen B — Settings > Workspace

Reference image: `academy-settings-workspace-management.png`

Select **Workspace** in the Settings categories. This is the workspace management panel.
The supplied screenshot shows:
- A card for **Selar Integration**, marked **Active** and **Currently open**.
- A card for **Retail Branch**, marked **Available**, with an **Open workspace** action.
- A **Quick switch workspace** dropdown, currently displaying **Selar Integration**.
- Fields for creating another workspace (name, business type and currency).

Academy narration: direct learners to Settings > Workspace to review their available workspaces
and switch to another one. Explain that the active workspace is visibly marked. Do not imply
that the sample workspace names or the 2/2 count will be identical for every account.

## Implementation verification boundary

Inspection of the v0.9.28 source found:
- The General overview renders the active workspace name and owned-workspace count.
- The Workspace panel renders membership cards, marks the active membership, and renders
  a quick-switch select control.
- The card action and dropdown change handler both set the selected workspace ID, persist
  it in browser local storage, update the displayed workspace name, and call the data reload
  routine.
- Backend workspace-scoped requests require an `x-workspace-id` and verify that the signed-in
  user is a member of that workspace.

This source inspection and automated tests do not prove a live multi-user production test
against the user's Render deployment or database. The workspace switching behavior should
still be confirmed in the deployed environment with two real memberships before describing
it as production-verified.

## Lesson production rule

Use the real supplied screenshots for the corresponding interface shots. For a moving
demonstration of clicking **Workspace**, choosing another workspace and seeing its data load,
capture a fresh browser screen recording from the live application. Do not fabricate cursor
movement, workspace names, records, or a successful switch.
