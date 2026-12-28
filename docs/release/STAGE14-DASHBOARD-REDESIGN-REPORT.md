# Stage 14: Dashboard redesign

28 December 2026. Branch dev/global-saas, version 0.16.0-dev. Nothing is live.

## What changed

**One design system, public/ui.css.** Deep navy, champagne gold for the few things that matter most, emerald for good results, white panels on soft ivory. It covers buttons, forms, tables, filters, pages of results, dialogs, notices, loading, empty and error states, in light and dark, left-to-right and right-to-left, on screen and in print. It replaces three older style files (120 KB) with one (51 KB). Typeface: Public Sans (free licence, stored in the app, contains the ₦ sign). Icons: Lucide (free licence). No new service and no cost.

**Customer workspace.** New side menu in the groups you listed, a top bar with workspace choice, search, New menu, notifications, help and account menu, and a new main dashboard.

**Platform administration at /admin.** Its own address, menu, layout and permission check. It needs no workspace. The old "Revenue" and "Website desk" pages moved here from the customer menu, so each desk exists once.

## Main dashboard

Every figure is counted in the database from the workspace's own records. Tests compare them with separate counts.

- Open pipeline, stage by stage
- Total leads, new leads, active opportunities, pipeline value, closed sales, conversion rate, follow-ups to do, overdue tasks
- Charts: revenue by month, sales trend, lead acquisition, conversion, task completion, customer activity. Each has the same figures as a table
- Next tasks, recent customer activity, recent sales activity
- Quick actions: add lead, create opportunity, create task, record a follow-up, add product, create order, open the inbox, the AI assistant and the pipeline

Currencies are never added together. Two currencies give two charts, and totals are listed side by side. An empty chart says what will appear there and offers the first step.

## What each role sees

| Role | First page | Menu |
|---|---|---|
| Owner, Administrator | Everything | Everything |
| Manager | Everything | Without Integrations, Backup and Owner administration |
| Sales, Department head | Everything | Also without Getting started and Billing |
| Support | Tickets, unread messages, follow-ups | As Sales |
| Finance | Paid and unpaid orders, revenue | As Sales, plus Billing |
| Educator | Leads, follow-ups, tasks | As Sales |
| Data protection | Consent and contact checks | As Sales, plus Backup |
| Auditor | Everything, marked "View only", no add buttons | Reading only |

The server and the database check the same rules again. The Roles and permissions page is read from the database, and a test tries to add each kind of record as each role to prove the page is true.

A page that needs a higher plan stays in the menu with a lock and the plan's name.

**A rule I kept, and you may change:** everyone in a workspace can read its business records. Roles limit adding, changing and deleting. If Sales should not see Finance's orders, that is a new rule. Tell me which roles should stop seeing what.

## New pages

Calendar (tasks by due date, in the person's time zone), Roles and permissions, AI drafting on its own page.

## Phones and tablets

The menu becomes a drawer, a bar at the bottom holds the four main pages, table rows become cards, the calendar becomes a list, forms open from the bottom, and the pipeline moves sideways one column at a time. Every customer and administrator page was opened at 360, 390, 430, 768, 1024, 1366, 1440 and 1920 pixels. None is wider than the screen.

## Menu entries from your list that I did not add

- **Resources (administration):** the free downloads are part of the program and have no editor, so an entry would lead nowhere. Downloads people pay for are under Digital products.
- **Access Permissions and User Roles** are one page, because they are one set of rules.

## Limits

- Menus, titles, buttons and figures are translated into French, Spanish, German, Portuguese and Arabic. Longer notes are in English. The administrator console is in English only. A native speaker has not checked the translations.
- The live style files styles.css, workspace.css and billing-team.css are no longer used by the app. They are still in the repository. I will delete them when you agree.

Screenshots: docs/release/screenshots
