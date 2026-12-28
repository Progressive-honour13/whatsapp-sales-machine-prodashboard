# Security check

28 December 2026, version 0.17.0-dev. **This is my own review and automated testing. It is not an independent security test.** Have one done before large sums or many customers.

**Status: VERIFIED IN TEST ENVIRONMENT.** No open finding that I know of, apart from the two decisions below.

| Subject | How it was tested | Result |
|---|---|---|
| Company data kept apart | Reading and changing another workspace's records, through the server and straight in the database | Refused, also for the new fields, stages, groups, forecast and history |
| Row rules in the database | All 78 tables | Switched on for all 78 |
| Administrator area | Customer, visitor, other owner on each address | Refused |
| Roles | Ten roles on each kind of record | As in the role table |
| Input | Wrong types, long texts, unknown fields | Refused with a clear reason |
| Script in text (XSS) | Script as a name on every page, in articles and links | Shown as text. The content rule of the page also blocks it |
| Database commands in text (SQL injection) | Search, filters, new field filters | Treated as text |
| Forged requests (CSRF) | The app signs each request with a token, not a cookie. Public forms use a trap field and limits | Not open to it |
| Uploads | Type, size and content of administrator files. Contact files are read in the browser | Wrong files refused |
| Too many attempts | Sign-in checks, forms, AI, invitations, imports | Limited, for each server |
| Sessions | Expired, changed, signed out elsewhere | Refused |
| Payment notices | False signature, wrong amount, wrong currency, repeated | Refused, or set aside for checking |
| Secrets | Search through every file that goes to GitHub | None found |
| Outside packages | npm audit | 0 known weaknesses |
| Export and deletion | Role, password check, contents | Tokens are never exported |

## New in this stage

- Fields and stages can be changed only by owners, administrators and managers, and only through one checked door in the database
- Saved groups are readable by the team, and changed only by people who may change contacts
- Sign-in messages do not tell a stranger whether an address has an account
- The invitation code from a link waits on the device for 7 days at most and is deleted when used

## Decisions that remain yours

1. **Everyone in a workspace can read all its records.** Roles limit changes only. This is how it was designed, and I did not change it. It may surprise a customer who hires a support person. My advice: tell customers plainly, and decide about hiding orders from some roles after the first real customers
2. AI and customers' text: see the integration document
