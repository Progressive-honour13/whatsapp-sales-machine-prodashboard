# WSM Pro: guide for the platform administrator

Open /admin, or your initial at the top right, then Platform administration. Only accounts named in the server setting WSM_PLATFORM_ADMIN_USER_IDS can use it.

**You cannot open customers' workspaces from here.** Being the platform administrator gives you totals and account details, never a customer's contacts or orders.

## Every day

Open **Notifications**. It lists everything waiting for a decision: refunds, applications, adverts, listings, posts, reports, messages, doubtful accounts, and payments held for checking.

## Reading the money

- **Collected and kept, real money:** only payments Paystack marked as live, after refunds, before Paystack's fees.
- **Simulated:** test payments. Never income.
- **Pending and projected** are on Revenue overview, in their own part. Do not count them.
- **System health, Do the records agree?** compares every order with the money book. If it ever says "differ", stop approving payouts and ask for help.

## Common jobs

| Job | Where | Notes |
|---|---|---|
| Set a price | Packages and prices | Drafts are invisible. On sale needs a price and refund days, and the line switched on in Commercial settings |
| Load the proposed drafts | Packages and prices, Add proposed drafts | Safe. Nothing goes on sale |
| Approve a Business Partner | Account requests | Write what you checked. They can then buy; nothing starts by itself |
| Refund | Refund the payment in Paystack | Access and commission change here by themselves |
| Approve an affiliate | Affiliate management, Applications | Look at Fraud review as well |
| Approve commission | Commission ledger | Possible after the waiting days |
| Pay an affiliate | Pay from your bank, then Approved affiliates, Record a payout | WSM Pro does not send money |
| Check an advert | ARCON verification | Open the certificate. Compare number, holder, dates and text |
| See free advert places | Advert places | "Held now" means someone is paying |
| Payment held for checking | Orders, status Review | Usually a late advert payment or a wrong amount. Refund it in Paystack |
| Publish an article | Articles | A success story needs a source you checked |
| Give free access | Given access | Not counted as income |

## Before you open sales

1. A live database backup exists and a restore has been tested.
2. The Paystack test has passed (STAGE15 report).
3. Prices, refund days and legal texts are approved.
4. Only then: WSM_CHECKOUT_ENABLED, then the lines in Commercial settings.

Every change to prices, rates and settings is kept under **Audit logs**. Other decisions are under **Platform activity**.
