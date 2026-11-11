# WSM Pro — Button and Navigation Audit (working patch)

Source baseline: v0.9.25 ZIP supplied for this project.

## Changes made in the working tree
- Search & filtering now opens a dedicated search screen, not Contacts & Leads.
- Find leads has its own workspace-scoped search and stage filter.
- Find opportunities has its own search and pipeline-stage filter.
- The search centre links directly to the two dedicated discovery screens.
- Unfinished feature landing screens no longer redirect to unrelated substitute modules. They state their actual implementation status and provide a return-to-dashboard action.
- The misleading demo-products action was removed from the Products screen.
- The generic owner-permissions toast was replaced with a link to the implementation register.
- A four-level implementation register was added: Not Implemented, Partially Implemented, Implemented and Fully Implemented.
- The dashboard's floating WSM centre mark was made stationary. Motion is applied to selected feature chips and primary feature buttons, with reduced-motion support.
- The current paid-plan card is rendered above the subscription hero only when the billing endpoint returns `core.status === 'active'`. Expired, absent, pending or failed records do not satisfy that condition.
- Customer-facing setup wording no longer names the hosting/database vendors. DeepSeek and TinyFish remain visible; the TinyFish section heading is simply `TinyFish`.

## Automated action coverage check
The working-tree static scan compared every literal `data-action` value emitted by the frontend with the action dispatcher. All literal action values had a matching handler branch at the time of the scan. Dynamic `btn()` actions are also routed through the same dispatcher. This check confirms handler registration only; it does not prove every action's complete real-world workflow.

## Known incomplete workflows still requiring implementation and end-to-end verification
- Team & permissions: invitation creation/join exists, but fine-grained permission enforcement, member management, assignments, collaboration notes, mentions, activity history and multi-user isolation tests remain incomplete.
- Notifications and scheduled reminders.
- Rule-based sales automation and execution logs.
- Inventory, orders, storefront/e-commerce and document generation.
- Dedicated support inbox and ticket lifecycle.
- Advanced AI support and business intelligence.
- Backup/restore monitoring and a full owner administration console.
- Full browser-level testing of every form, modal, navigation item, integration and billing state.

## Verification performed
- `node --check server.js` — passed.
- `node --check app.js` — passed.
- `node --check public/app.js` — passed.
- `npm test` — 84 tests passed, 0 failed.

## Release gate
This is a working source patch, not a declaration that the whole product is Fully Implemented. Do not label v0.9.26 as a final complete release until the incomplete workflows above are implemented, real multi-user/database/payment tests are completed, and every visible button is exercised in a running authenticated browser session.
