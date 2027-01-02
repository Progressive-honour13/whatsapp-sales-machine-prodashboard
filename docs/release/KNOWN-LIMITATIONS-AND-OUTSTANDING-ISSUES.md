# State on 2 January 2027, version 0.27.3 (commit db63448)

This part counts. The text below it is older and kept as history.

Ready for a release in the program itself: yes. 640 of 640 automatic tests, 148 of 148 checks and 15 of 15 acceptance tests on staging.

What is missing, and who can give it:
1. Email: an own domain, otherwise other people find the emails under Spam (WSM-256). docs/EMAIL-DOMAIN.md
2. AI drafts: a free Cloudflare account, two values in Render (WSM-254). docs/INTEGRATIONS.md
3. Paystack: a test key first, then the approval by Paystack for real payments
4. WhatsApp: a verified Meta business, app, number, token
5. Real iPhone, iPad, Android phone and Safari. docs/DEVICE-CHECKLIST.md
6. A person who listens to some of the 69 films. A speech recogniser (Whisper base.en) heard all 15,536 spoken words again: 3.44 percent differ from the script, mostly where it writes WSM, AI or compound words in another way
7. Database steps 19, 21 and 22 on the live database, before the first sale
8. The release itself

Limits: the free staging service sleeps after 15 minutes and then loses workspaces and records, accounts come back. The free Cloudflare amount is shared by all customers, about 400 drafts a day.

# Known limitations and outstanding issues

> The current list is docs/delivery/WSM-PRO-OUTSTANDING-ISSUES-REGISTER.md. This one shows the state after Stage 17.

28 December 2026, dev/global-saas 0.16.0-dev.

No failing test is known. This list is what is unfinished, untested or limited.

## Not tested against the real thing

- **Paystack.** Never contacted. A stand-in answers in its published format. Your test is ready to run (Stage 15 report).
- **WhatsApp, AI drafting, web search, voice, email.** Simulated in the same way.
- **Supabase and Render.** The tests use the real SQL on PostgreSQL and a stand-in for Supabase sign-in. The new version has never run on Render.
- **Firefox.** Not available free in my workspace.
- **Real phones and tablets, real Safari.** None here. Chrome was set to phone sizes. WebKit, the engine inside Safari, was used in a desktop window no narrower than 447 pixels.
- **Slow or mobile networks.** Not measured.
- **Screen readers.** The automatic check found nothing, but such checks find only part of the problems. Nobody has listened to the pages.
- **The logo on the pages.** The picture files are only on GitHub. The app now uses the small round one. Look at it once on a test site.

## Limits in the product

- Everyone in a workspace can read its records. Roles limit changes only.
- Translations cover menus, titles, buttons and figures. Longer notes and the administrator console are in English. No native speaker has checked them.
- The calendar shows up to 1,000 tasks for the weeks on the screen and says so if there are more.
- Search inside 100,000 leads takes 0.3 seconds, and searching everything 0.9 seconds, on my test computer.
- The newsletter collects addresses, but no email service is connected, so nothing is sent.
- WSM Pro records affiliate payouts. It does not send money.
- Refunds are made in Paystack, not in the app.
- If a buyer closes Paystack's page, their advert place stays held until the 30 minutes end.
- An advert payment that arrives after somebody else took the place must be refunded by you, in Paystack.
- The server remembers sign-ins and counts attempts in its own memory. With more than one server at a time, limits would apply to each one separately. One server is right for now.
- This is my own review. It is not an independent security test or certificate. Have one done before you handle large sums.

## Waiting for you or for others

See UPDATED-OWNER-APPROVAL-REGISTER.md. The three most important: the live backup, the Paystack test, and a lawyer's reading of the terms.
