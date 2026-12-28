# Running WSM Pro

For you, after a release you have approved. Plain steps, no programming.

## Every day, 5 minutes
1. /admin, System health: everything should say it works
2. Platform activity: anything strange?
3. Orders, status “being checked”: a wrong amount or currency. Look in Paystack before you decide
4. Support, account requests, moderation

## Every week
5. Refunds and disputes. Make refunds in Paystack; WSM Pro follows
6. Memberships that end soon
7. Backup: with the free database plan you must do it yourself (dev/backup.sh)
8. Adverts and listings waiting for you

## Every month
9. Download the money records (Revenue) for your accountant
10. Affiliate payouts, if the programme is on: approve, pay by bank, then record the payment
11. Restore one backup on another computer, to be sure it works
12. Check prices and terms of Paystack, Meta, Render, Supabase and the mail service

## If something is wrong

| What you see | Do this |
|---|---|
| First page needs a minute | The free server was asleep. Normal |
| Nobody can sign in | Supabase status page. Is the project paused? |
| New customers get no email | Mail service: daily limit? Supabase: hourly limit? |
| Paid, but nothing opened | Orders, open it, check again with Paystack. Never give access twice |
| One customer sees another's records | Close the site in Render at once. Then call for help |
| A key was seen by somebody | Make a new key at the provider, put it into Render, delete the old one |

## Never
- Send a password or key in a chat, email or file on GitHub
- Change tables by hand in Supabase
- Turn on checkout, adverts, affiliates or WhatsApp to “try it” on the live site

## New for customers
- **Fields and stages** (owner, administrator, manager): stages of the pipeline, extra fields, tags in use
- **Forecast:** needs a value, a chance and a date on each opportunity
- **Saved groups:** filter the contacts, then Save as a group
- **Show me around:** in the account menu
