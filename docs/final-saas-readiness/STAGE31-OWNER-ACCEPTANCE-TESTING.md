# Stage 31: your acceptance test

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **prepared, and passed when I did it.** Your own test is still to be done, and only yours counts as acceptance.

## Start it (Windows, about 2 minutes)

1. Download **WSM-Pro-Test-Site.zip** from our chat. It is not on GitHub
2. Right-click, **Extract All**
3. Open **START-WSM-PRO-TEST.cmd**. If Windows warns: More info, Run anyway. If the firewall asks: Cancel
4. The start page opens at http://127.0.0.1:4401. Keep the black window open

It runs on your computer only, with its own database and invented records. The accounts and passwords are made on your computer and stand on the start page. **Use invented names only.**

If you used the 0.17.1 package, you can extract the new one over it. Your test records stay.

## Your 20 steps

Tick each one. Write down anything that surprises you.

| No. | Do this | You should see | Mine | Yours |
|---|---|---|---|---|
| 1 | Public website, **Start free**, register with an invented address | "Account created" | Passed | |
| 2 | Test mailbox on the start page: open the link. Create a workspace | An **empty** dashboard, all zeros | Passed | |
| 3 | Leads & contacts, Add contact | The contact in the list | Passed | |
| 4 | Edit it: company and stage | The change on its page | Passed | |
| 5 | Sales pipeline, Add opportunity | Pipeline value rises. Payments received stays 0 | Passed | |
| 6 | Change its stage up to Won | Closed sales 1 | Passed | |
| 7 | Tasks, Add task with yesterday's date | Overdue tasks 1 | Passed | |
| 8 | Mark it done | Overdue tasks 0 | Passed | |
| 9 | Products, Add product, Track stock. Inventory, Adjust stock: 12 | 12 in stock | Passed | |
| 10 | Documents, **Create quotation** for 5. Open it: Accepted | Stock was still 12 before, 7 after. Order 1 | Passed | |
| 11 | Open the order, **Issue invoice** | Outstanding invoices rises | Passed | |
| 12 | **Record payment**, a part, without the tick. Then Payments, Confirm | Counts only after Confirm | Passed | |
| 13 | Dashboard | Exactly what you entered | Passed | |
| 14 | Reports and insights | The same figures | Passed | |
| 15 | Team, invitation code for Sales. Open the link in a private window and register | The colleague is in your workspace | Passed | |
| 16 | As the colleague: record a payment | There is no Confirm button and no billing page | Passed | |
| 17 | Sign in as neighbour@wsm-test.example | Nothing of your business | Passed | |
| 18 | Sign out and in again | Everything is there | Passed | |
| 19 | Close the black window. Start again | Everything is there | Passed, with a forced stop | |
| 20 | Owner administration: change the phone number, reload | The new number | Passed | |

Then look at **Platform administration** as admin@wsm-test.example.

## How I tested

The packed program, with Node 26.15.1 as on your computer, in a real browser: `dev/test-site/acceptance.mjs`. Pictures: FINAL-SCREENSHOT-EVIDENCE-REGISTER.md.

Payment in step 12 is **not** a Paystack payment. It is money that a business says it received. A Paystack test needs your test key.

## Limits

- Not tried on a real Windows computer. I have only Linux here
- Sign-in, sign-in email, Paystack, WhatsApp and AI are stand-ins
- Works only on that computer, not from your phone

## If something is wrong

Write the step number, what you did and what you saw, with a picture. Hide the passwords.
