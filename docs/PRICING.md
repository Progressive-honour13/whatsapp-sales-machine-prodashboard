# Prices and plans

Approved by the owner on 1 January 2027. A price changes only with the owner's approval.

| Plan | Monthly | Workspaces | Annual, paid at once | Shown for each month | Workspaces |
|---|---|---|---|---|---|
| Starter | ₦7,500 | 2 | ₦75,000 | ₦6,250 | 10 |
| Pro | ₦15,000 | 7 | ₦150,000 | ₦12,500 | 20 |
| Max | ₦30,000 | 10 | ₦300,000 | ₦25,000 | 30 |
| Ultra | ₦60,000 | 20 | ₦600,000 | ₦50,000 | 40 |

Lifetime PRO: regular price ₦1,500,000, introductory offer ₦1,000,000, one payment, unlimited workspaces, no end. The offer has no end date, and none may be shown.

## Rules

- The customer pays exactly the price shown. The fee on plans is 0. Extra workspaces and other purchases carry the WSM Service Fee of 20%, shown before payment
- The figure for each month is the annual price divided by 12. It is only shown to compare and is never charged
- Nothing renews by itself. No subscription is made at Paystack
- The database works out every amount. The page sends only the plan and the total that the customer saw. A difference stops the purchase
- A plan opens only after Paystack confirms the exact amount. The same notice, repeated, counts once
- A better plan takes the unused part of the old one off the price. A smaller plan starts when the better one ends
- When a plan ends, all records stay and can be edited. Nothing can be added above the free limits. There is no grace period

## Where it stands

- Prices: table wsm_plan_prices. regular_kobo is the crossed-out price
- Fee on plans: com_settings, key plan_fee. Administration, Commercial settings
- Names and workspaces: public/plan-names.js and table wsm_plans
- To take Lifetime PRO off sale at once: WSM_LIFETIME_ON_SALE=false

## Example of a credit

A customer who pays ₦150,000 for Pro, annual, and buys Lifetime PRO the same day pays ₦850,000, because the unused part comes off the price.
