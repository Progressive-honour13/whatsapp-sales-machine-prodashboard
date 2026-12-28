# Stage 25: complete functionality

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **complete in development**, except the items under "Not built".

## New in this stage

- **Payments:** part payments, refunds, references, confirmation, cancelling with a reason, what customers owe, a warning when one bank reference appears on two orders
- **Quotations** without an order, with "valid until", accepted or declined, turned into an order in one step
- **Invoices** with a due date
- **Reports** for any period: leads and their sources, sales, money by currency, payment methods, best-selling items, team, service
- **Exports:** contacts, opportunities, orders, payments, documents, tasks, products, tickets
- **Invitations by email**, when a mail service is connected

## Every module

"Works" means tested through the pages and the server, with good and bad cases.

| Module | State |
|---|---|
| Registration, workspace, first steps, tour | Works |
| Contacts: search, filters, tags, own fields, groups, notes, history, duplicates, merge, import, export, bulk changes | Works |
| Opportunities, own stages, win and loss, forecast | Works |
| Tasks, reminders inside the app, calendar, automation | Works |
| Support tickets | Works |
| Products, stock, orders, quotations, invoices, receipts, payments | Works |
| Shop page | Works. It takes no payment, by design |
| WhatsApp inbox | Works with a stand-in for Meta |
| AI drafting | Works with a stand-in for the provider |
| Dashboard, reports, insights | Works |
| Academy: 12 lessons with quizzes and saved progress | Works |
| Team: ten roles, invitations, removal, handing over ownership | Works |
| Plans, memberships, directory, advertising, affiliates, community | Works with a stand-in for Paystack. All sales are off |
| Platform administration, 52 pages | Works |

Each page has loading, empty and error states, checks in the page and on the server, and rights checked by the database.

## What the platform administrator can see

Accounts, workspace names, number of members, plans and platform payments. **Not** a customer's contacts, messages, orders or reports. No page or address gives that access, and no exception was added.

## Not built

| Item | Why |
|---|---|
| Collecting your customers' payments inside WSM Pro | WSM Pro records payments. Collecting money for others needs a licence question and a Paystack agreement first |
| One-step WhatsApp sign-up for customers | Needs Meta's approval as a provider |
| Reminders and newsletter by email | Needs a mail service. The sender is ready |
| Academy video and certificates | Not claimed anywhere |
| Long texts and administrator pages in other languages | Only menus, titles and buttons are translated, not checked by native speakers |
