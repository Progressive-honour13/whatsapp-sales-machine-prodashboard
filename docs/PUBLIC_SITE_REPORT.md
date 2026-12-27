# Public website: implementation report

27 December 2026. Version 0.14.0-dev on dev/global-saas. Nothing is live.

UPDATE: version 0.15.0-dev adds website sales and an eleventh database file. See docs/COMMERCE_REPORT.md. Where the two differ, that report is newer.

**The website is built and tested in development. It is not ready to publish until you have read the articles and legal pages, and the earlier release steps are done.**

## 1. Architecture
- The public website opens at /. The dashboard moved to /app. Old invitation, payment and password links are passed on
- Pages are made on the existing server, so search engines can read them. No new service, library or cost
- 14 new tables hold website content. No customer account can read or change them directly
- Everything visitors write waits for a person to approve it
- Three switches start in the safe position: search engines out, adverts off, purchases closed

## 2. New public pages
- Main: /, /about, /features, /pricing, /academy, /contact, /partnerships, /success-stories
- Business centre: /topics, /topics/(20 topics), /blog, /guides, /insights, /articles/(name), /search, /c/(campaign page), /feed.xml
- Free help: /tools, /tools/(15 tools), /resources, /resources/(5 files)/download
- Community: /community, /community/(post), /directory, /directory/(business), /report
- Advertising: /advertise, /advertise/media-kit, /go/(advert)
- Legal: /legal and 10 pages
- Technical: /login, /register, /r/(referral code), /newsletter/confirm, /newsletter/unsubscribe, /sitemap.xml, /robots.txt
- In the app: Community & directory, Recommend WSM Pro, and Website desk (platform administrator only)

## 3. Tools (15, no account needed)
- Calculators: sales conversion, profit margin, product pricing, revenue growth, marketing budget, customer acquisition cost, customer lifetime value, sales target
- Assessments: WhatsApp readiness, WhatsApp sales audit, business growth, idea validation, customer retention
- Planners: lead follow-up, social media campaign
Each explains its sums and can be downloaded or shared. What people type stays in their browser.

## 4. Managing content
Website desk, Articles: write, preview, save as draft, publish, schedule, take offline, delete, see earlier versions, choose topic and type, add a picture with a description, name a sponsor, hide from search engines. A success story cannot be published without a note of how it was checked.
20 starter articles, one for each topic, are ready to load as drafts. They were written by AI and hold no invented statistics. A person must read them before publishing.

## 5. Search and growth
- Site map, robots file, canonical addresses, descriptions, sharing previews, breadcrumbs and structured data
- Sharing by WhatsApp, Facebook, X, LinkedIn and link
- Referral links with cheating checks, and affiliate applications
- Weekly insights page and RSS feed, newsletter sign-up with consent
- Campaign landing pages and free downloads

## 6. Advertising and partnerships
- Advertise page, media kit, policy, enquiry form and advertiser application
- Desk to review enquiries and prepare campaigns: place, dates, link, legal approval reference, views and clicks
- Every advert is marked "Sponsored". Off until you switch it on. No payment is taken
- The media kit shows no audience numbers until real ones exist

## 7. Community and directory
- Questions, experience, announcements and replies; one business listing for each account
- Approve, refuse, remove, close, feature, report, block, and stop an account
- A changed listing goes back for checking

## 8. Legal and privacy
Privacy, Terms, Cookies, Data Retention, Refunds, Advertising, Community, Affiliate, Sponsored Content, AI and WhatsApp. They use ELIAS VERITON PRESTIGE, Nigeria, and the confirmed email.
- Your retention periods are stated, and the ones for website forms run by themselves every day
- When someone closes an account, WSM Pro deletes it at once. The policy says so, with 6 months as the outer limit for copies elsewhere
- Optional browser storage waits for a yes. Totals hold no personal data
- I made these choices for you to confirm: answers to privacy requests within 30 days, liability limited to 12 months of payments, minimum age 18, and the refund cases

## 9. Database
One new file, applied in development only: 20261229100000_public_site.sql, with an undo file. Production needs all ten files in order.

## 10. Test results
- Whole application: 308 automated checks passed, 0 failed, 1 screenshot helper skipped. 29 of them are new and cover the public site
- Every link reachable from the home page was followed. Every page has one main heading, a title and a description
- Tool results were compared with sums worked out by hand
- 20 public pages were checked at four screen sizes: they fit, every field has a name and text contrast is at least 4.5 to 1
- Security: members cannot approve their own posts, see account IDs, or reach the desk. Code typed into posts and articles is shown as text. Unsafe links are refused
- With 5,000 articles and 50 visitors at once on a test computer: about 970 home pages and 140 long articles a second. The first load test failed badly and led to a fix (WSM-073)
- 17 checks with many connections at once passed on real PostgreSQL. Backup and restore: 52 tables matched
- Undoing all ten database files returns today's exact structure. The live server's code also ran on the upgraded database
- With the database switched off, pages still open and say what is missing

## 11. What is not finished or not proven
Partly complete:
- Newsletter: people can sign up, confirm and leave, but no email is sent. An email service is needed
- Weekly insights: the page works, but nobody has written any yet
- Success stories: the page and the checks are ready. There are no stories, and none were invented
- Search visits are counted by where the visitor came from. Search words need Google Search Console
- Sponsored placements inside a newsletter wait for the newsletter

Not built:
- Affiliate commission or rewards, because no terms have been set
- Online payment for adverts
- Notices by email when something waits for approval. You have to open the Website desk
- Public website in languages other than English

Not tested:
- Google's own checks of the structured data and sharing previews on Facebook or WhatsApp, because the site is not public
- Firefox, real phones and screen readers. Speed on Render
- The legal pages have not been read by a lawyer

Good to know: Nigeria's advertising regulator (ARCON) says adverts, including sponsored posts online, need its approval first. Check this before you sell any advertising.

## 12. Next steps, in order
1. Read and publish the starter articles, and have the legal pages checked
2. Do the earlier release steps: backup, test site, Paystack test
3. Release with indexing on, adverts off and purchases closed. Add Google Search Console
4. Write one real insight a week for three months, and collect two checked success stories
5. Choose a free email plan and connect the newsletter and approval notices
6. When there are real visitor numbers, open the media kit and advertising
7. Decide affiliate terms
8. Add a second language for the pages people read most
