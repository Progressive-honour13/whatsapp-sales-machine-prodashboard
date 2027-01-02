# Prices and plans

Approved by the owner on 1 January 2027. A price changes only with the owner's approval.

| Plan | Monthly | Workspaces | Annual, paid at once | Shown for each month | Workspaces |
|---|---|---|---|---|---|
| Starter | ₦7,500 | 2 | ₦75,000 | ₦6,250 | 10 |
| Pro | ₦15,000 | 7 | ₦150,000 | ₦12,500 | 20 |
| Max | ₦30,000 | 10 | ₦300,000 | ₦25,000 | 30 |
| Ultra | ₦60,000 | 20 | ₦600,000 | ₦50,000 | 40 |

Lifetime PRO, one payment, unlimited workspaces, no end:

| Customer | Price |
|---|---|
| No verified payment for a monthly or annual plan: visitors, free plan, pending, failed or abandoned payments | ₦1,000,000 |
| At least one verified payment for a monthly or annual plan, also if the plan ended or was refunded later | ₦1,500,000 |

Rule of the owner, 2 January 2027. It replaces the offer of 1 January with a regular price crossed out. No end date is shown.

## Rules

- The customer pays exactly the price shown. The fee on plans is 0. Extra workspaces and other purchases carry the WSM Service Fee of 20%, shown before payment
- The figure for each month is the annual price divided by 12. It is only shown to compare and is never charged
- Nothing renews by itself. No subscription is made at Paystack
- The database works out every amount. The page sends only the plan and the total that the customer saw. A difference stops the purchase
- A plan opens only after Paystack confirms the exact amount. The same notice, repeated, counts once
- A better plan takes the unused part of the old one off the price. This does not apply to Lifetime PRO. A smaller plan starts when the better one ends
- When a plan ends, all records stay and can be edited. Nothing can be added above the free limits. There is no grace period

## Where it stands

- Prices: table wsm_plan_prices. For Lifetime PRO, amount_kobo is the lower and subscriber_kobo the higher price
- Fee on plans: com_settings, key plan_fee. Administration, Commercial settings
- Names and workspaces: public/plan-names.js and table wsm_plans
- To take Lifetime PRO off sale at once: WSM_LIFETIME_ON_SALE=false

## How the server decides

- It looks for a payment that Paystack confirmed and that opened a monthly or annual plan: by this person, or for this business. Extra workspaces do not count
- It looks three times: at the quote, at checkout, and when the payment arrives
- If a plan was paid for after the Lifetime checkout was opened, that checkout opens nothing. The payment waits for a refund, and the customer is told
- If the Lifetime payment was made first, it counts at ₦1,000,000, whichever notice arrives first

## Checked again on 2 January 2027, version 0.27.3

- Staging: visitor, free, unpaid, pending and failed customers see and are charged 1,000,000 naira; customers with a verified monthly or annual payment 1,500,000. Simulated payments, real server
- Also tested: refunded, expired, cancelled, upgraded and downgraded plans stay at 1,500,000. A second account of the same business pays 1,500,000 when it buys for that business, and 1,000,000 for an own business that never paid. Access given by hand, without a payment, does not count as a payment
- Steps 21 and 22 are rehearsed on a live-like copy (tests stage57) and not applied. The approval words stand in docs/release/DEPLOYMENT-0.27.3.md
- No rule was changed or added
