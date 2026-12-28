# Administrator platform: quality check

28 December 2026, version 0.17.0-dev.

**Status: VERIFIED IN TEST ENVIRONMENT.** It opens at /admin, only for the account numbers in WSM_PLATFORM_ADMIN_USER_IDS.

| Menu | Pages |
|---|---|
| Platform overview | Dashboard, activity, system health |
| Customer management | Users, workspaces, subscriptions, account requests, support |
| Commerce and revenue | Revenue, orders, transactions, refunds, disputes, prices, memberships, products, courses, given access |
| Affiliate management | Applications, approved, performance, rates, ledger, payouts, fraud review, texts |
| Advertising | Advertisers, applications, ARCON, campaigns, sponsored content, packages, places, reservations, reports |
| Business directory | Listings, verification, featured, premium, moderation |
| Platform content | Website, articles, stories, posts, replies, newsletter |
| Platform settings | Roles, billing, commercial, notifications, integrations, audit logs |

52 pages in all.

- Every page fits from 320 to 1920 px, and the automatic accessibility check finds nothing in light or dark
- A customer, a visitor and an owner of another workspace are refused on every administrator address
- The money records cannot be edited or deleted, not even by the server. The test tries both
- Nothing on these pages changes the live service: they work only in the development version until you release it

## Not built, on purpose

- Reading or changing a customer's contacts, messages or orders
- Sending money. Affiliate payouts are recorded after you make them yourself
- Making refunds. You make them in Paystack; the notice from Paystack updates WSM Pro
