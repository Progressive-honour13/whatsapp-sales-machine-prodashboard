# Stage 32: ready for production?

28 December 2026, version 0.18.0-dev, branch dev/global-saas. **No. Prepared, but not ready for customers.** Nothing was deployed, bought or activated.

## What stands between here and customers

| No. | Subject | Who |
|---|---|---|
| 1 | Your own acceptance test | You |
| 2 | A test site on real Render and Supabase | You allow it |
| 3 | Live backup, and a proven restore | You |
| 4 | Domain, and email that reaches customers | You |
| 5 | Paystack test payments with your key | You |
| 6 | Legal pages read by a lawyer | You |
| 7 | A database plan with automatic backups | You |

## Infrastructure

| Subject | Prepared | Open |
|---|---|---|
| Hosting | One Node server, Node 20 or newer. The server keeps no data itself | Paid server, so that it does not sleep |
| Database | 16 files, tested on PostgreSQL 16 | Real Supabase |
| Settings and secrets | docs/PRODUCTION_CONFIGURATION.md, .env.example. Secrets only in Render | Four new, optional settings for email |
| HTTPS | Given by Render | |
| Domain | | You choose and buy |
| Backups and restore | Tested in isolation | Live |
| Release and way back | FINAL-DEPLOYMENT-AND-ROLLBACK-PLAN.md | Your yes |
| Watching | /api/health, System health for administrators, logs without customer data | A free outside watcher, for example UptimeRobot. Render keeps logs only for a limited time |
| Error reports | In the Render log, each with a number that the customer also sees | |
| Limits on use | Built in | Shared limits are needed only with more than one server |

## Costs

Looked up on 28 December 2026, in US dollars. Check them on the day.

| Item | Free option | Good enough for customers? | Paid |
|---|---|---|---|
| Render | Sleeps after 15 minutes, about 1 minute to wake | **No** | From 7 a month |
| Supabase | 500 MB, stops after 1 week without use, **no backups** | **No** | From 25 a month, daily backups kept 7 days |
| Email (Resend) | 100 a day, 3,000 a month | Yes, at the start | 20 a month for 50,000 |
| Domain | None | Needed | Paid yearly, price depends on the name |
| Paystack | No monthly fee | Yes | 1.5% + ₦100 for each local payment, at most ₦2,000 |
| WhatsApp | Some replies free | Yes | Meta bills each customer directly |
| AI | Off | Yes, off | Depends on the provider |
| Second-by-second recovery | | Later | 100 a month |

**About 32 US dollars a month, plus the domain,** before the first customer. Lawyer and security test are extra; I have no price for them.

Example: five customers on Growth at ₦15,000 bring ₦75,000 a month. Paystack keeps ₦1,625 of it (₦325 each).

## If something goes wrong after release

| What | First step |
|---|---|
| Site does not open | Render status, then put back the previous version |
| Wrong figures | Close checkout, note the time, compare with the backup |
| One company sees another's records | **Close the site first.** Then find the cause. Tell the customers concerned, and ask the lawyer about the duty to report |
| A key became known | Make a new one at the provider, replace it in Render |
| Payments do not arrive | Paystack dashboard first, then "Check again" in WSM Pro |

## Customer support

Contact form and email address are in place. **Open:** who answers, on which days, how fast.
