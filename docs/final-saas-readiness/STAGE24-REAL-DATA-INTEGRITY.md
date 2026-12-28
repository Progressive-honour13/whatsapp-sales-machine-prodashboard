# Stage 24: real data integrity

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **complete in development.** Not on the live site.

## Result

- No invented record, figure or fallback exists in the application code. I searched every server and page file, then created a new business and counted all of its tables: only its membership and its activity record exist
- Following the money from entry to dashboard showed real faults. They are listed below and corrected
- Sample data exists only in `dev/`. The live program never loads that folder. The only starter content an administrator can load is website article drafts and price drafts, never customer activity

## Faults found and corrected

| No. | Severity | Fault | Now |
|---|---|---|---|
| WSM-097 | High | "Paid" was a choice in a list. No amount, date, method or person was kept, and a salesperson could choose it | Every payment and refund is its own record. It counts only after someone with finance rights confirms it |
| WSM-098 | High | A salesperson could go round the application and mark an order paid, or change its price, directly in the database | The database refuses |
| WSM-099 | High | Any colleague with writing rights could write an invented customer message. That also reopened WhatsApp's 24-hour window and went round the consent rule | Only the server can write messages |
| WSM-100 | Medium | Dates and authors of records could be changed directly, which changes past reports | Set by the database, whatever is sent |
| WSM-102 | Medium | A quotation needed an order first. That took stock and counted as unpaid money | A quotation is an offer. It becomes an order when the customer accepts |
| WSM-103 | Medium | No outstanding invoices, due dates or payments received on the dashboard | Added |
| WSM-104 | Medium | Reports had one fixed period, and only contacts could be exported | Any period up to two years, eight exports |

WSM-098 to WSM-100 are also present in the **live** version today. There a member can do this only inside their own workspace. The correction reaches the live site only with an approved release.

## How each figure is worked out

| Figure | Exactly |
|---|---|
| Total leads, new leads | Saved contacts; created in the last 7 or 30 days |
| Active opportunities, pipeline value | Opportunities that are neither won nor lost, and their expected value. **Never called income** |
| Closed sales | Opportunities moved to won in the last 30 days |
| Conversion rate | Won ÷ (won + lost), closed in the last 90 days |
| Follow-ups to do | Open tasks with a contact |
| Overdue tasks | Open tasks whose time has passed |
| Payments received, revenue by month | **Confirmed payments minus confirmed refunds**, on the day the money moved |
| Payments to confirm | Recorded, not confirmed. Not counted anywhere as received |
| Outstanding invoices | Orders with a valid invoice, less what was paid. Two invoices for one order count once. Cancelled orders do not count |
| Late | Outstanding, past the due date |
| Unpaid orders | Open orders, less part payments |

Each currency has its own total. Currencies are never added together. If the database cannot answer, the page says so and shows no figure.

## Proof

`tests/dev/stage24-data-integrity.test.js`, 12 tests:

1. A new business is empty in every table, list, dashboard figure and report
2. A won deal, an order and an invoice leave income unchanged. A recorded payment too, until it is confirmed
3. A cancelled payment stays visible with its reason, and the figures follow
4. Twelve people recording the same last payment at once: one is accepted
5. Nine direct attempts to forge money, as owner and as salesperson: all refused
6. Quotation, stock and order
7. Report figures equal separate counts, also at the edge of a month in two time zones
8. **Three companies:** 10 lists and reports, 7 single records, 9 changes and 8 database tables tried from two other companies. Nothing readable, nothing changed
9. Create, read, change, search, filter, assign, export and delete for six kinds of record
10. Database fault: an error, never a figure
11. Orders marked paid earlier keep their income figure, once
12. Records are the same after closing and reopening the database

The owner journey repeats this in a real browser, including a forced stop and restart: STAGE31.

## Orders from before this version

Database file 14 gives each order already marked paid one payment record, called "Earlier record". The orders themselves are not changed, and the income figures stay the same.
