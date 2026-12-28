# Security and privacy findings

28 December 2026, version 0.17.1-dev. **This is the developer's own review. Nobody independent has tested the product, and it is not certified.**

## Found and corrected in this stage

| No. | Severity | Finding | Correction |
|---|---|---|---|
| WSM-091 | **High, for any test site** | The sign-in settings were a fixed file pointing at your **live** database. A test site would have signed people in to production. The key in the file is the public kind, so no secret was exposed | Each server now gives out its own setting. Without one, sign-in stays closed |
| WSM-092 | **Medium** | The sign-in program came from an outside address (esm.sh), in whatever version it served that day. If that address failed or was attacked, sign-in would fail or be read | It now comes from our own locked package. The browser may talk only to this site and its own database |

My earlier tests used stand-ins for exactly these two files, so they could not see it. The tests now use the real ones.

## Checked

| Subject | Result |
|---|---|
| Sign-in, sessions, password change | False, expired and changed sessions are refused |
| Roles | Ten roles, tested on each kind of record |
| Company separation | Another workspace's records cannot be read or changed, through the server or in the database |
| Administrator area | Only the listed accounts. An administrator cannot open customers' records |
| Input and script in text | Checked by the server; shown as text; outside scripts blocked by the page rule |
| Forged requests | Requests carry a token, not a cookie |
| Too many attempts | Limited, for each server |
| Files | Type, size and content checked |
| Notices from Paystack and Meta | False signatures refused |
| Payments | Wrong amount or currency opens nothing |
| Affiliate fraud | Own purchases, own workspace, same network and repeated notices bring no commission, or go to review |
| Data export and deletion | Works, asks for the password, never exports keys |
| Secrets on GitHub | All 421 non-video files on the branch searched. None found. Four matches were pictures stored as text |
| Outside packages | 0 known weaknesses today |

## Open

| Severity | Risk | What to do |
|---|---|---|
| **Medium** | Everyone in a workspace can read all its records, orders too. This is how it was designed | Your decision |
| **Medium** | AI providers' rules on keeping text are not confirmed | Release with AI off |
| **Medium** | No independent test | Before large sums or many customers |
| Low | Old files from earlier versions are still in the repository, also a few inside the public folder. They hold no secrets | Your yes to delete them |
| Low | Attempt limits are counted for each server | Right for one server |
| Low | Requests for the Paystack and Meta notices come from the internet by nature | Signature check is in place |
