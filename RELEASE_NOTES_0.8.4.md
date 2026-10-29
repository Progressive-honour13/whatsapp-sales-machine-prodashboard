# WSM Pro Release 0.8.4 — Vibrant Dashboard Refresh

## Dashboard update
- Reworked the overview into a responsive, vibrant dashboard inspired by the visual direction in `docs/dashboard-ui-reference.png`.
- Four data-backed summary cards: contacts, active opportunities, pending tasks, and estimated open-pipeline value. The value is explicitly labelled as an estimate, not verified revenue.
- Sales pipeline bars count existing opportunity records by stage.
- Upcoming tasks are drawn from workspace task records and allow existing tasks to be marked complete.
- Recent activity panel is transparently derived from record `created_at` timestamps. It is not represented as a full audit log.
- Six quick actions route to existing contact, opportunity, task, integrations/WhatsApp, message template, and product workflows.
- Retains hover-to-expand desktop sidebar and mobile menu behavior; login/workspace setup screens are unchanged.
- Existing API, database schema, authentication, workspace membership, and RLS code are not intentionally changed by this UI release.

## Validation
- Run `npm test` and `npm run check` before deployment.
- Frontend/backend changes have not been tested against the live Render service or live Supabase database.
- No database migration is required for the dashboard UI change.
