# Public website: plan

What exists and is reused: Express server, Supabase, sign-in, plans and prices, Academy lessons, platform-administrator setting, rate limits, activity logging, page style.
What is new: public pages, article management, tools, community, directory, referrals, advertising desk, counting, legal pages.

- Pages are made on the server, so they are fast and search engines can read them. No new service or cost
- The dashboard moves from / to /app. Invitation, payment and password links that point to / are passed on
- New tables start with site_ and are closed to every customer account. Only the server uses them, after its own checks
- Everything visitors write waits for approval
- Search engines are kept out until WSM_SITE_INDEXING=true. Adverts stay off until WSM_ADS_ENABLED=true
- Page counts hold no personal data. Counting unique visitors needs the visitor's consent
- Calculators run in the visitor's browser, so their figures are never sent to us
