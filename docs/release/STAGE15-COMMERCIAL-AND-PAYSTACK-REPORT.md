# Stage 15: Commercial terms and Paystack

28 December 2026. Branch dev/global-saas. Nothing is on sale, no commission is active, checkout is closed.

## Memberships, stored as drafts

| Package | Price | Time |
|---|---|---|
| Premium, monthly | ₦3,500 | 30 days |
| Premium, yearly | ₦35,000 | 365 days |
| Business Partner, monthly | ₦10,000 | 30 days |
| Business Partner, yearly | ₦100,000 | 365 days |

The owner loads them with "Add proposed drafts" under Packages and prices. They carry your benefits. What is not included is a separate list, shown to buyers. All of it can be edited. A draft is never shown to customers.

Business Partner needs an application and your approval before anyone can pay. You must write down what you checked. While the membership lasts, the partner's directory listing is featured, has a Business Partner badge and a premium profile, and shows its own views and clicks.

Refund days are still empty, because you have not chosen them. A package cannot go on sale without them.

## Affiliate terms, proposed and NOT active

| Term | Proposed |
|---|---|
| Commission | 20% |
| Wait before approval | 14 days |
| Must join and buy within | 90 days of the click on the link (changed 28 December 2026) |
| Commission lasts | 6 months from that first purchase |
| Smallest payout | ₦10,000 |
| Standard application | Free |
| Premium partner fee | ₦0 at first |

"Fill in the proposed terms" under Commercial settings copies them into the form. Nothing is saved until you press Save, and nothing is earned until you tick "Record commissions" and add the rate.

Commission is counted on money really received, after discounts, without VAT, and it falls when a customer is refunded. Own accounts, colleagues, unknown codes and repeated claims earn nothing. There is no commission for recruiting other affiliates.

## Advert places

A place is held for 30 minutes when a buyer opens the payment page. If they do not pay, it is freed. A payment that arrives late is accepted only if the place is still free. Otherwise it waits under "Payments held for checking" so you can refund it. Holds, payments, ends and releases stay on record. The same advert cannot be sent twice.

**Tested with real simultaneous connections on PostgreSQL 16:** 25 buyers wanted 3 places at the same moment. Exactly 3 could hold a place. After the holds ended, 3 other buyers held them. Then all six paid at the same moment, three times each. Exactly 3 adverts ran, and the 3 other payments waited for a refund.

## Checked from your list

Prices cannot be changed by the buyer; plans, memberships, products, courses, adverts and directory places activate once; refunds and disputes stop access and commission; invoices have no gaps; test and real money never mix; money book, orders and commissions agree to the kobo. Tests: stage13-commerce (28), stage15-commercial (7), stage8-billing-audit, stage16-security.

## Paystack: STOPPED HERE, your action is needed

**Real Paystack test mode has NOT been verified.** My workspace cannot reach Paystack, and I may not handle your key. All payment tests used a stand-in that answers in Paystack's published format.

A free, separate test is possible and needs no second website and no money:

1. Use the Node.js you have. Version 20 or newer is enough, and 26.15.1 was tested. Then download the dev/global-saas branch from GitHub.
2. In Paystack, switch to **Test Mode**. Open Settings, API Keys. Copy the test secret key. It starts with sk_test_.
3. In the project folder run: npm install
4. Windows PowerShell: $env:PAYSTACK_TEST_KEY="paste it here"; node dev/paystack-verify.mjs
5. Open the address it prints and pay with Paystack's test card shown there.
6. Send me the file paystack-test-result.json. It contains no key.

The program runs the real server code on your computer with a throw-away database. It refuses a live key, never prints or stores the key, and does not touch Render or Supabase. I rehearsed it without Paystack: all 9 checks pass. That proves the program works, not that Paystack was contacted.

Never paste the key into a chat. One thing this cannot test: Paystack calling your server by itself, because that needs a public address. That is the first check to make on a test site, if you want one later.
