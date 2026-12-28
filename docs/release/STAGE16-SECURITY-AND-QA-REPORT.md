# Stage 16: Security and quality

28 December 2026. All results are from my test computer with invented records. This is my own review, not an independent security certificate.

## Results

| Check | Result |
|---|---|
| Full test run | 372 passed, 0 failed, 1 skipped (it only takes pictures) |
| Simultaneous use, real PostgreSQL 16 | 29 of 29 passed |
| Backup and restore | All 75 tables match |
| Today's live server on the upgraded database | All 16 actions work |
| Known weaknesses in installed packages | 0 (npm audit) |
| Automatic accessibility check, every page, light and dark | 0 findings (axe, WCAG 2.1 A and AA) |
| Screen sizes in Chrome | 8 sizes, every page, nothing too wide |
| WebKit, the engine inside Safari | Every page at 6 sizes, the console at 3 |

## Security, tried as an attacker (tests/dev/stage16-security.test.js)

- Harmful code in every text box: shown as plain text to colleagues, administrator and public
- An auditor trying to add, change, delete, invite, buy or take over: refused, nothing changed
- A buyer changing the price, buying a draft, paying for someone else's advert or listing, opening someone else's receipt: refused
- Payment messages that are unsigned, wrongly signed, for another amount or currency, or for unknown payments: no access opened. Money that really arrived is written down as it is and waits for the owner
- Uploads with a false ending, a wrong content, too large, or a path trick: refused
- Affiliates using their own accounts, colleagues or invented codes: nothing earned
- Hidden files, path tricks, framing, secrets in public files: none found
- Too many attempts are slowed down, without affecting other people

Older checks that still pass: every server address refuses strangers, forged sign-ins and other companies; row security on every table; the platform administrator cannot open any customer workspace.

**Rule kept for you to decide:** all roles can read a workspace's records.

## Speed on the test computer. This is NOT the speed of the live service

Database with 100,000 leads in one workspace: dashboard 56 ms, first page of leads 20 ms, last page 0.6 s, search leads 0.3 s, search everything 0.9 s, administrator overview 2 ms.

Screens with 2,000 leads:

| | Computer | Phone size, processor slowed 4 times |
|---|---|---|
| Dashboard until the figures show | 0.4 s | 0.7 s |
| Open leads | 0.09 s | 0.17 s |
| Open pipeline | 0.13 s | 0.19 s |
| Open calendar | 0.08 s | 0.27 s |
| Search leads, with the typing pause | 0.29 s | 0.36 s |

Server answers took 8 to 28 ms. No internet delay is included. On Render's free service, the first visit after a pause can take much longer.

## Found and corrected during this stage

- The new dashboard took 2.4 s with 100,000 leads. Now 56 ms
- On a phone, the open menu did not take the keyboard focus
- Wide tables could not be scrolled with a keyboard, and two buttons had names that did not match their text
- Very long names made the lead and ticket pages too wide
- The website icon was 1.6 MB, and the logo in the app was blank

## Not done, and why

- **Firefox:** not available free in my workspace
- **Real phones, tablets and Safari:** I have none. WebKit's window could not go below 447 pixels, so 360, 390 and 430 were checked in Chrome only
- **By a person:** screen reader, zoom to 400%, voice control. The automatic check cannot judge these
- **Independent testing:** the tests come from the same hand as the code. To lessen that, figures are compared with separately written counts, the attacker tests look at stored results, and the roles page is proved by trying each action. A second person should still test it

## Run it again

npm ci, npm test. Then dev/concurrency.sh and dev/performance.sh with a throw-away PostgreSQL, and node dev/screen-speed.mjs.
