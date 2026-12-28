# Stage 13: website sales report

> Updated by docs/release/STAGE15-COMMERCIAL-AND-PAYSTACK-REPORT.md: memberships now carry the owner's draft prices, partners apply first, affiliate terms changed, advert places are held during payment, and the desks moved to /admin.

27 December 2026. Version 0.15.0-dev on dev/global-saas. Nothing is live.

**Every revenue area you listed is built and tested with simulated payments, except the few items under "Partly built" and "Not built". Nothing is for sale, no price or commission rate is set, and no real payment was made.**

## 1. How payments work
There is still one payment system. Website sales use the same order table, Paystack check and Paystack notice as your subscriptions. The subscription code was not rewritten: a small entrance sends each order to the right part.

1. The buyer sees the price, length and refund days, and confirms
2. The server writes the order with a copy of those terms
3. Paystack takes the payment on its own page
4. The server asks Paystack whether it was paid. Amount and currency must match the order
5. Only then does access open. A receipt number is given and the money is written in the book
6. A refund or dispute from Paystack ends, shortens or pauses the access, and corrects the commission

A payment that does not fit (wrong amount, bought twice, account closed) opens nothing. It waits under Payments for you to refund.

**Real and test money are kept apart.** Money counts as collected only when Paystack itself marks the payment as live.

## 2. Completed in development

Affiliates
- Application, approval, personal link, and one lasting link between a new customer and an affiliate
- Commission only on confirmed payments, at rates you set by product, by type of affiliate or for one person
- Ledger with pending, held, approved, paid and reversed. Refunds and disputes correct it, also after a payout
- Dashboard, texts to share, and optional Premium Affiliate Partner membership
- Protection: own purchases, shared workspaces, groups of new accounts, old customers and stopped affiliates do not earn. Bringing in other affiliates never earns, because that would look like a pyramid scheme

Advertising
- Packages, prices, length, places, and a limit on advertisers at the same time
- Free advertiser accounts, applications, your approval, then payment, then the site
- ARCON certificate: number, holder, dates, link to a copy, and your confirmation that you checked it. An advert stops when its certificate runs out
- Ends by itself. Days lost to a pause are given back. Views and clicks for each day
- Sponsored articles cannot be published before payment and go offline at the end

Directory
- Free listing, paid featured place, and premium profile with picture, services, hours and links
- Listing approval first, then payment. Renewals add days. Time spent being checked again is given back

Academy and products
- Free, member and paid courses, bundles, previews and private progress
- Paid files kept in the private database. There is no public address for them
- Detailed reports from the 15 tools, bought or included in a membership

Membership
- Visitor, Registered member, Premium member and Business partner. You set names, benefits, monthly limits and prices
- If someone buys Business partner while Premium is running, the Premium days wait and are not lost
- Ordinary public pages stay free

Owner's desk (Revenue, only for the platform administrator)
- Collected, not collected, projected and simulated money are in separate boxes, by source, product and month
- Prices, packages, courses, files, access, affiliates, rates, payouts, advertisers, switches and refund days
- History of every price, rate and setting change, with who and when
- Download of all money records

## 3. Simulated
- All payments, refunds and disputes in the tests. Paystack was replaced by a local copy that gives the same kind of answers
- The buyer's trip to the payment page in the browser tests

## 4. Partly built
- **Newsletter sponsorship:** the package, approval and "sent" mark exist. The system will not sell it, because no newsletter is sent yet
- **Refunds:** customers can ask and access follows by itself, but you make the refund in Paystack
- **Affiliate payouts:** you pay from your bank and record it here. WSM Pro does not send money
- **Courses:** text only. One free starter course is ready as a draft. There are no premium courses or products yet: you must supply them
- **Limit on advertisers at once:** checked when the buyer opens the payment page. Two people paying in the same minutes could both get in. The adverts then take turns
- **Tax on receipts:** you can show a VAT rate and tax number. An accountant must say whether you need them

## 5. Not built
- Automatic renewal. Everything is paid once, like your plans
- Certificates, as you asked, because there is no proper assessment
- Video lessons and files over 5 MB. They need separate file storage
- Emails about approvals, payments or expiry. No email service is connected
- Prices in other currencies
- Bank transfer outside Paystack. You can give access by hand, and it never counts as income

## 6. Not tested
- A real Paystack test account. This is the most important next check
- Real phones, Firefox and screen readers. Speed on Render
- The changed legal texts have not been read by a lawyer

## 7. Database changes
One new file, applied in development only: 20261230100000_commerce.sql, with an undo file. It adds 21 tables, and extra columns to orders, campaigns, articles and referral links. The undo file refuses to run once payments are recorded. Production now needs all eleven files in order.

New tables: com_settings, com_tiers, com_offers, com_offer_items, com_changes, com_courses, com_lessons, com_progress, com_products, com_files, com_downloads, com_advertisers, com_profiles, com_grants, com_ledger, com_counters, com_rates, com_commissions, com_commission_entries, com_payouts, com_materials.

No customer account can read or change them directly. The money book and commission ledger cannot be edited, even by the server.

## 8. New pages and addresses
Public pages: /membership, /products, /products/(name), /products/(name)/download for free files, /academy/courses/(name) and its free lessons. Extended: /academy, /advertise, /partnerships, /directory, /sitemap.xml.

In the app: My library, Promote my business, Revenue (administrator only). Extended: Recommend WSM Pro, Website desk.

Server addresses for members, all under /api/commerce: library, checkout, lessons, files, reports, invoices, orders/(reference)/refund, promote, profile, advertiser, campaigns, affiliate.

Server addresses for the administrator, all under /api/admin/commerce: revenue, ledger.csv, settings, tiers, items, rates, courses, lessons, products/(id)/file, list, advertisers, campaigns, profiles, commissions, payouts, access, proposals.

## 9. Test results
- Whole application: 336 automated checks passed, 0 failed, 1 screenshot helper skipped. 28 are new and cover this stage
- 22 checks with many buyers at once passed on real PostgreSQL, 5 of them new: one payment reported 30 times opens one membership, 17 buyers get receipt numbers without gaps, and one payout recorded 20 times is stored once
- Backup and restore: all 73 tables matched
- Undo returns the exact earlier structure. The live server's code still works on the upgraded database: 16 everyday actions
- 27 app views, many forms and 7 public pages were checked at four screen sizes
- Reading my own code before the tests found three faults, now fixed: paid lessons could open without paying, a refunded upgrade could give extra days, and old real payments could be counted as tests. The tests would now catch the first two

Your list, point by point (file tests/dev/stage13-commerce.test.js):
- Referral attribution, duplicate referrals, commission calculations, refund reversals: pass
- Advertiser payment check, campaign start and end: pass
- Directory payment and publication: pass
- Premium course access, download protection, membership access: pass
- The same payment reported several times: opens once, booked once: pass
- Customer isolation and administrator rights: pass

## 10. Known defects
No open defect is known in this stage. Section 4 lists the limits.

## 11. Your decisions
1. Prices and refund days (docs/PROPOSED_PRICING.md)
2. Commission rate, waiting days, earning months, smallest payout and any partner fee
3. What Premium members and Business partners really get
4. Whether paid featured listings also need ARCON approval. Ask ARCON. I treated them as marked listings, not adverts
5. Whether you must charge VAT, and whether tax must be withheld from commissions. Ask an accountant
6. A free test site with a Paystack test key, so that the whole path can be tried with Paystack itself

## 12. What I recommend next
Set up the test site first. Then open one small thing, a guide or a featured listing, before anything else.
