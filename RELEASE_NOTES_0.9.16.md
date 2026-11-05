# WSM Pro Release 0.9.16 — Feature Groups and Functional Navigation

## Included
- Organised the application navigation into Group A: Essential for Launch, Group B: Valuable Improvements, and Group C: Advanced Features.
- Added collapsible group headers with accessible expanded-state attributes.
- Added destinations for the features in the three groups.
- Connected existing destinations to their current functional screens (dashboard, contacts, tasks, products, message templates, pipeline, reports, education, Academy, team, plans, integrations and settings).
- Added explicit feature-status landing pages for destinations whose full workflow is not implemented. Each page explains the current state and provides a working route to the nearest existing module.
- Kept WSM Pro Academy immediately after Dashboard in Group A navigation.
- Kept the fixed sidebar / independent main-content scrolling layout from 0.9.15.
- Synchronized root source copies with served public files.

## Important limitations
A working navigation destination does not mean its business workflow is complete. Inventory, orders, automation, notifications, support, owner administration, AI business intelligence, document generation, and other marked-incomplete modules remain clearly labelled as incomplete. No fake data actions or pretend integrations were added.

## Deployment
This package has not been deployed to Render and does not change the live application or Supabase data.
