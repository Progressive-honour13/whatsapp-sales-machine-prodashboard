# Updated Owner Approval Register

> The current list is docs/delivery/WSM-PRO-OWNER-APPROVAL-REGISTER.md. This one shows the state after Stage 17.

28 December 2026. Nothing below has been done. Each needs your written yes.

## Decide first

| No. | Decision | My advice |
|---|---|---|
| 1 | Back up the live database | Do this before anything else. You run it; it only reads. Runbook, parts 1 and 2 |
| 2 | Run the Paystack test on your computer | Free, about 20 minutes. Steps in the Stage 15 report |
| 3 | A separate test site before release | Yes. A second free Render service and a second free Supabase project cost nothing within their free allowances. Free Render services sleep after 15 quiet minutes. I will not create them without your yes |
| 4 | Production release: 12 database files, then the server | Only after 1, 2 and 3 |

## Money and terms

| No. | Decision | My advice |
|---|---|---|
| 5 | Refund days for memberships, courses, adverts | 7 days for memberships and courses; adverts until they start |
| 6 | Put the four membership drafts on sale | After 2, 5 and 9 |
| 7 | Prices for adverts, directory, courses and products | Proposals are in docs/PROPOSED_PRICING.md |
| 8 | Start the affiliate programme at 20%, 14 days, 90 days, 6 months, ₦10,000 | Start after the first real sales |
| 9 | Lawyer for terms, privacy and refunds. ARCON: do paid directory places count as advertising? Accountant: VAT and withholding tax on commission | Before the first sale |

## Clean-up

| No. | Decision | My advice |
|---|---|---|
| 10 | Archive the 12 demo products in the live database | Yes, after the backup |
| 11 | Two older Render apps: is either still used? | If not, suspend them. They are public |
| 12 | Remove unused settings in Render | Yes. The list is in docs/PRODUCTION_CONFIGURATION.md. Keep PAYSTACK_SECRET_KEY |
| 13 | Delete unused files: root app.js, billing-pricing.js, 13 old test files, styles.css, workspace.css, billing-team.css | Yes, on the development branch |

## Product rules

| No. | Decision | My advice |
|---|---|---|
| 14 | Should some roles stop reading some records? Today everyone in a workspace reads all of it | Decide with one real customer. For example: hide orders from Support |
| 15 | A mail service for confirmations and the newsletter | Choose one with a free amount |
| 16 | A WhatsApp test number and Meta app | When you want the inbox to open |
