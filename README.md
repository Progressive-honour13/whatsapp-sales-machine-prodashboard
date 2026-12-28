# WhatsApp Sales Machine Pro

The public website opens at `/`, the workspace at `/app` and platform administration at `/admin`.

A sales and customer workspace for small businesses: contacts, pipeline, tasks, orders, stock, documents, support, WhatsApp inbox, AI drafts, reports and a short Academy.

Version 0.18.0-dev on the `dev/global-saas` branch. NOT released. The live site runs `main`.

## Run it
`npm ci`, copy `.env.example` to `.env`, then `npm start`. Node 20 or newer.

## Test it
`npm test` starts a local PostgreSQL-compatible database, the real server and Chrome. No real provider is contacted. Run files one at a time on a small computer.
- `dev/concurrency.sh` and `dev/performance.sh` need a disposable PostgreSQL server
- The 13 older files directly inside `tests/` only search the source for phrases, contradict the app and are not run

## Plan limits, per workspace
- Free: 50 contacts, 50 tasks, 50 products, 10 templates, 15 opportunities, 10 AI drafts a month
- Basic: 1,000 contacts, 1,000 tasks, 100 products, 100 templates, 250 opportunities, 100 drafts
- Growth: 5,000 contacts, 5,000 tasks, 500 products, 500 templates, 1,500 opportunities, 500 drafts
- Business: 25,000 contacts, 25,000 tasks, 2,500 products, 2,500 templates, 10,000 opportunities, 2,000 drafts
- Enterprise: 100,000 contacts, 100,000 tasks, 10,000 products, 10,000 templates, 50,000 opportunities, 10,000 drafts

The database table `wsm_plan_limits` decides. This list only repeats it.

## Where things are
- `server.js`: sign-in, workspaces, team, billing, AI, webhooks. `lib/features.js`: everything else
- `lib/site.js`: public pages. `lib/site-api.js`: community, directory, referrals and the website desk. `lib/site-articles.js`, `lib/site-legal.js`: starter articles, legal pages and downloads. `public/tools.js`: the 15 tools
- `lib/commerce.js`: website sales. `lib/commerce-proposal.js`: proposed packages, loaded as drafts. `public/commerce.js`: My library, Promote my business and the revenue desk
- `lib/admin.js` and `public/admin.js`: platform administration at `/admin`
- `public/ui.css`: the design system. `public/shell.js`: menus and top bar. `public/dashboard.js`: first page, calendar, roles. `public/charts.js`, `public/icons.js`
- `public/app.js`: shell, settings, team, plans. `public/workspace.js`: all other pages. `public/i18n.js`: translations
- `supabase/migrations`: database upgrades in order. `supabase/rollback`: how to undo each
- `docs/release`: reports, guides and registers of Stages 14 to 17. `docs`: defect register, production settings, backup and release steps
