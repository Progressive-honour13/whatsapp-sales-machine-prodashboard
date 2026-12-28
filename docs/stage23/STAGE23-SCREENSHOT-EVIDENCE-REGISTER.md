# Screenshot evidence register

28 December 2026, version 0.17.1-dev. 37 pictures in docs/stage23/screenshots, taken from the running program. People, companies and amounts are invented. I opened and looked at each one after taking it.

The 36 older pictures in docs/delivery/screenshots stay as they are. They missed nine pages of your list and showed the app without its logo, so this set replaces them as evidence.

| File (.jpg) | Page | What I saw |
|---|---|---|
| A1-homepage | Homepage | Clean |
| A2-features | Features | Clean |
| A3-pricing | Pricing | Clean. Says purchases are not open |
| A4-academy | Academy | Clean |
| A5-blog-before-publishing | Blog, as it is until you publish | Empty on purpose. Says so |
| A5b-knowledge-centre | Topics, after publishing drafts in the test | Clean |
| A5c-article | One article, published in the test only | Clean |
| A5d-guides | Guides, published in the test only | Clean |
| A6-directory | Business directory | Clean. One invented listing |
| A7-advertise | Advertising | Clean. Says it has not opened |
| A8-contact | Contact | Clean |
| A9-homepage-phone | Homepage, phone | Clean |
| A10-homepage-tablet | Homepage, tablet | Clean |
| B1-customer-dashboard | Customer dashboard | Clean |
| B2-contacts | Contacts and leads | Clean |
| B3-pipeline | Leads and pipeline | Clean. More stages to the right, by scrolling |
| B4-whatsapp-inbox | WhatsApp inbox | Clean. No number connected |
| B5-reports | Sales and revenue analytics | **Defect found and corrected:** headings broken as “Wo n”, “Los t” (WSM-094) |
| B6-academy | Academy in the app | **Defect found and corrected:** 2.8 MB portrait for a small circle (WSM-093) |
| B7-products | Products | Clean |
| B8-account-settings | Settings | Clean |
| B8b-security-and-privacy | Account and security | Clean |
| B9-forecast | Forecast | Clean |
| B10-roles | Roles and permissions | Clean |
| B11-dashboard-phone | Dashboard, phone | Clean |
| B12-contacts-phone | Contacts, phone | Clean |
| B13-dashboard-dark | Dashboard, dark | Clean |
| C1-admin-dashboard | Administrator dashboard | Clean. Test money shown apart |
| C2-users | User management | Clean |
| C3-workspaces | Workspace management | Clean |
| C4-packages-and-prices | Commercial management | Clean. All are drafts without a price |
| C5-advertisers | Advertising management | Clean |
| C6-affiliates | Affiliate management | Clean |
| C7-website-desk | Website desk | Clean. Zeros, because nobody visited the test site |
| C8-audit-log | Audit log | **Defect found and corrected:** changes shown as raw code (WSM-096) |
| C9-admin-dashboard-phone | Administrator dashboard, phone | Clean |
| C10-commercial-settings | Commercial settings | **Defect found and corrected:** old wording of the affiliate rule (WSM-095) |

“Clean” means: readable, nothing cut off or overlapping, no missing picture. It is my view, not a designer's or a customer's.

## Small notes, not corrected

- The logo in these pictures is a smaller copy of the real one
- The account address at the bottom left (user1@example.test) is the test sign-in
- The adverts switch was on in this test only, so that the advertising pages could be shown

Take them again: `node dev/evidence.mjs <folder> adm-home=C1-admin-dashboard`
