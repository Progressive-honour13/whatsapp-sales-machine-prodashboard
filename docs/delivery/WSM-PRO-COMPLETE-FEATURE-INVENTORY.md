# Complete feature inventory

28 December 2026, version 0.17.0-dev, branch dev/global-saas.

**Size:** 43 customer pages, 52 administrator pages, over 85 public pages, about 210 server addresses, 78 database tables, 13 database files.

“Verified” means: tested in the test environment, good and bad cases. It does not mean tested on the live site.

| Area | Feature | State |
|---|---|---|
| Account | Sign up, confirm, **confirm again (new)**, sign in, reset, change password, sign out elsewhere, close account | Verified. Real email: awaiting provider |
| Start | Workspace set-up, **join by invitation without a workspace (corrected)**, checklist, **tour (new)** | Verified |
| Contacts | Profiles, notes, search, sort, filters, import, export, duplicates, merge, consent, bulk changes | Verified |
| Contacts | **Tags, extra fields, saved groups, responsible person, purchase history, activity history (new)** | Verified |
| Pipeline | Values, chance, close date, reasons for loss, bulk move | Verified |
| Pipeline | **Own stages, responsible person, forecast (new)** | Verified |
| Tasks | Due dates, priority, assignment, calendar, notifications, **reminders (new)** | Verified, inside the app only |
| Automation | Four events create a follow-up task | Verified |
| WhatsApp | Inbox, reply, templates, delivery state, opt-out, 24-hour rule | Verified with a stand-in. Awaiting Meta |
| WhatsApp | Embedded Signup for customers | Not implemented |
| Products and orders | Products, stock, orders, quotations, invoices, receipts, shop page | Verified. The shop page takes no payment, by design |
| Support | Tickets, replies, notes | Verified |
| AI | Drafting, follow-up suggestion, support replies, allowance | Verified with a stand-in. Provider undecided |
| Team | Ten roles, invitations, last-owner protection | Verified |
| Security | Activity record, export, deletion, privacy | Verified |
| Reports | Dashboard, reports, insights, **forecast (new)** | Verified |
| Academy | 12 lessons with quizzes, courses, progress | Verified. Text only: no video and no certificate, and none is claimed |
| Digital products | Files, tool reports, access, receipts, **earlier access (new)** | Verified |
| Workbooks and templates | Downloads on the website | Verified |
| Plans | Five plans, limits, upgrade, end of period | Verified with a stand-in. Checkout closed |
| Memberships | Buy, extend, **end notice, history (new)** | Verified with a stand-in. Not for sale |
| Business Partner | Apply, approve, pay, listing | Verified with a stand-in. Not for sale |
| Affiliates | Link, sign-ups, commission, payout record | Verified. Not active |
| Advertising | Apply, approve, hold, pay, show, report | Verified. Not active |
| Directory | Free listing, review, paid place | Verified. Paid places not active |
| Community | Posts, replies, reports, blocking | Verified |
| Newsletter | Collecting addresses with consent | Verified. **Sending: not implemented**, needs a mail service |
| Administrator | 52 pages | Verified |
| Languages | English, French, Spanish, German, Portuguese, Arabic | Menus, titles, buttons. Not checked by native speakers |

## Duplicates

I looked for two systems doing the same work. The old duplicate access checks and the second checkout were removed in earlier stages. Found now: the affiliate window existed twice. It is one again.

Old files in the repository that nothing uses are still there, because deleting needs your yes (owner register, 13).
