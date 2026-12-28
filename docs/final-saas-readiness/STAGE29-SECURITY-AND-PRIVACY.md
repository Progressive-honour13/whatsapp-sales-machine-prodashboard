# Stage 29: security and privacy

28 December 2026, version 0.18.0-dev, branch dev/global-saas. **This is the developer's own review. No independent security test has taken place.**

## Found and corrected

| No. | Severity | Finding |
|---|---|---|
| WSM-098 | High | Orders could be marked paid directly in the database |
| WSM-099 | High | Customer messages could be invented, passing WhatsApp's 24-hour and consent rules |
| WSM-101 | High | A restored copy lost its table rights |
| WSM-097 | High | Any salesperson could declare money received |
| WSM-100 | Medium | Dates and authors could be changed |

I found the first two by looking at what the *database* allows a signed-in person, not only at what the application allows. All 16 tables that people can write to were checked this way.

## Tested controls

| Subject | How |
|---|---|
| Every private server address refuses a visitor without sign-in | New test reads the addresses from the program itself: more than 150 |
| Another company | Every workspace address tried with a foreign workspace, and record numbers swapped |
| Database rights | Ten roles on every kind of record; strangers have nothing |
| Script in text, SQL in text | Shown as text; values never become commands |
| Forged requests from other sites | Requests carry a token, not a cookie |
| Password guessing | Limited by Supabase. WSM Pro limits its own sensitive actions |
| Files | Type, size and content |
| Notices from Paystack, Meta and Resend | False, old and changed signatures refused |
| Logs | No names, addresses, keys or invitation links |
| Spreadsheet export | A name cannot run as a formula |
| Outside packages | 0 known weaknesses (npm audit, today) |
| Secrets | None in the files of this stage |

## Open

| Severity | Subject | Who |
|---|---|---|
| Medium | Everyone in a workspace can read all its records | Your decision |
| Medium | No independent security test | You, before large sums |
| Medium | AI provider's rules on keeping text | You |
| Medium | The live version still has WSM-097 to WSM-100 | Solved by the release |
| Low | Attempt limits count for each server | Right for one server |
| Low | Old unused files in the repository | Your yes |
| Low | Signing out asks for the password | Your decision |

## Privacy

- The privacy policy now names an email service. A lawyer has not read it
- Customers can export and delete their data
- An email address that returned a message is kept, so that we do not write to it again
