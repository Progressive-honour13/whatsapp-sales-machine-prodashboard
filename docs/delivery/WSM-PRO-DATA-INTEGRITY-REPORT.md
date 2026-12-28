# Data integrity

28 December 2026, version 0.17.0-dev. Invented data only.

**Status: VERIFIED IN TEST ENVIRONMENT.**

| Subject | What was proved |
|---|---|
| Sums | Order, discount, tax, refund and commission agree to the kobo, in the app, the money book and the reports |
| Currencies | Naira and dollars are never added: dashboard, reports, purchase history and forecast |
| Forecast | Value times chance of winning, by month. Late and undated sales are not hidden |
| Refunds | Part and full refunds lower the income, and take back access and commission |
| Test payments | Never counted as income |
| Access | Opens once, even when Paystack tells us twice or two notices come at the same moment |
| Double records | Same person by phone or email is found. Merging keeps history, tags and extra fields, and keeps an opt-out |
| Days | Counted in the time zone of the workspace; advert days in Lagos time |
| Cancelled orders | Return their stock and do not count |
| Removed stages | Their records move first. The change stops if nobody says where to |
| Removed fields | Their values go from every contact, in one step |
| Two people at once | 30 checks on PostgreSQL 16: last draft, last stock, last advert place, and new: a stage removed while 30 people use it |
| Backup | Full copy and restore: all 78 tables match, with the same rules, triggers, indexes and functions |
| Undo | Database file 13 returns exactly the structure from before, and refuses once people have used it |

Not tested: the real live data. The comparison before the release is in the runbook.
