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
| No verified payment for a monthly or annual plan: visitors, free plan, pending, failed or abandoned payments. Until 7 January 2027, 18:19 | ₦1,000,000 |
| The same customers, from 7 January 2027, 18:19, until 7 March 2027, 18:19 | ₦1,200,000 |
| The same customers, from 7 March 2027, 18:19 | ₦1,500,000, the regular price |
| At least one verified payment for a monthly or annual plan, also if the plan ended or was refunded later | ₦1,500,000 at all times |

Schedule of the owner, 2 January 2027, evening. All times are Nigerian time (WAT, one hour ahead of UTC). The database changes the price by itself. Nobody has to do anything at 18:19.

## The countdown

- It shows days, hours, minutes and seconds to the end of the present offer, on the public pricing page, on the plans page in the app, and on the last page before the payment
- The time comes from the database. The clock of the phone or computer is not used. The page asks again when it is opened, when somebody returns to it, and every five minutes
- It counts to a fixed moment. Refreshing or signing in again changes nothing
- At the end it stops at zero and the page shows the new price by itself. The regular price has no countdown
- Customers with a verified plan payment see ₦1,500,000 and no countdown

## A checkout opened before the end of an offer

- What counts is the moment at which Paystack took the money, as Paystack states it
- Paid before the end: it counts at the old price, also when the notice reaches us later
- Paid at the end or after it: it opens nothing. The payment is listed for a person, who returns it in full, and the customer is told. He can buy at the present price at once
- There is no time of grace. The last page before the payment says so

## Rules

- The customer pays exactly the price shown. The fee on plans is 0. Extra workspaces and other purchases carry the WSM Service Fee of 20%, shown before payment
- The figure for each month is the annual price divided by 12. It is only shown to compare and is never charged
- Nothing renews by itself. No subscription is made at Paystack
- The database works out every amount. The page sends only the plan and the total that the customer saw. A difference stops the purchase
- A plan opens only after Paystack confirms the exact amount. The same notice, repeated, counts once
- A better plan takes the unused part of the old one off the price. This does not apply to Lifetime PRO. A smaller plan starts when the better one ends
- When a plan ends, all records stay and can be edited. Nothing can be added above the free limits. There is no grace period

## Where it stands

- Prices: table wsm_plan_prices. For Lifetime PRO, one row for each time of the schedule: amount_kobo is the price without a paid plan, subscriber_kobo the one after it
- Fee on plans: com_settings, key plan_fee. Administration, Commercial settings
- Names and workspaces: public/plan-names.js and table wsm_plans
- To take Lifetime PRO off sale at once: WSM_LIFETIME_ON_SALE=false

## How the server decides

- It looks for a payment that Paystack confirmed and that opened a monthly or annual plan: by this person, or for this business. Extra workspaces do not count
- It looks three times: at the quote, at checkout, and when the payment arrives
- If a plan was paid for after the Lifetime checkout was opened, that checkout opens nothing. The payment waits for a refund, and the customer is told
- If the Lifetime payment was made first, it counts at its price, whichever notice arrives first

## Checked on staging on 2 January 2027, version 0.28.1

- Both changes of the Lifetime PRO price were watched on the real server with the dates moved near, 30 of 30 checks: price in the app, quote, checkout, payment page and website before and after; a page opened before the end; a checkout paid in time; a checkout paid too late; a customer with a paid plan. Payments were simulated
- To the millisecond, with the real dates: tests stage58. Steps 19, 21, 22 and 23 on a live-like copy, with the way back: stage57 and stage58
- To watch a change again: test desk of staging, "Watch the Lifetime PRO offer end"
- Steps 21, 22, 23 and 24 are not applied to the live database. The approval words stand in docs/release/DEPLOYMENT-0.28.1.md
