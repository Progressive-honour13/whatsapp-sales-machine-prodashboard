# Updated Correction Register

28 December 2026. The full history of each issue is in docs/CORRECTION_REGISTER.md. **Nothing is live. Production still has every original fault.**

| Classification | Items |
|---|---|
| Corrected in development | 78 |
| Partly corrected | 2 |
| Open | 0 |
| Not applicable with justification | 3 |
| Awaiting owner approval | 6 |
| Awaiting production action | 2 |
| Awaiting external provider verification | 4 |

90 issues found in the product, and 5 outside steps (EXT).

## Corrected in development

- **WSM-001** Billing tables do not exist in production
- **WSM-002** Naira prices are displayed as US dollars
- **WSM-004** Checkout can take money that cannot be activated
- **WSM-024** Any registered user can send from your WhatsApp number
- **WSM-028** Billing files would break Lifetime sales if applied in filename order
- **WSM-029** Plan changes give the wrong access
- **WSM-003** Old backend file is publicly downloadable
- **WSM-005** A failed plan check is treated as "not paid"
- **WSM-006** Owner administration needs the Enterprise plan
- **WSM-007** Pages show the previous screen while loading
- **WSM-008** Nine pages are placeholders
- **WSM-009** Paid features are open to everyone
- **WSM-011** Wallet is reachable in the live app
- **WSM-025** Unlimited use of your AI, search and test keys
- **WSM-026** No rate limiting anywhere
- **WSM-031** Team roles are not enforced
- **WSM-032** Owners cannot see their team or assign tasks
- **WSM-036** Password reset cannot be completed
- **WSM-041** Incoming WhatsApp messages are discarded
- **WSM-045** Only the newest 300 records are used
- **WSM-046** Pull request #2 would silently overwrite customer data
- **WSM-051** The server cannot save incoming messages or audit records
- **WSM-054** Known security flaw in the validation library
- **WSM-012** Duplicate contacts are accepted
- **WSM-014** Totals mix currencies
- **WSM-015** Academy has no lessons
- **WSM-016** Free plan limits disagree
- **WSM-017** System setup details are public
- **WSM-018** No account deletion or full data export
- **WSM-019** No saved time zone
- **WSM-020** Slow data loading
- **WSM-030** Deleting a user erases payment records
- **WSM-033** Records can point to another customer's contact
- **WSM-037** Records cannot be deleted and members cannot be removed
- **WSM-038** Invitation faults
- **WSM-039** Four offered currencies are rejected
- **WSM-040** Most production errors are not logged
- **WSM-042** Refunds and disputes are ignored
- **WSM-043** A paid plan covers the person, not the workspace
- **WSM-044** Wallet limits are 100 times too high
- **WSM-048** Plan limits can be bypassed
- **WSM-056** Signed-out visitors hold full table permissions
- **WSM-021** Internal wording is shown to customers
- **WSM-022** Search & filtering is listed twice in the in-app register
- **WSM-023** Getting started is marked Implemented but is a placeholder
- **WSM-050** Dependency versions are not locked
- **WSM-058** Error logs could blank out payment references
- **WSM-059** Some buttons are shown to roles that cannot use them
- **WSM-060** Plan checks are slow to fail during a database outage
- **WSM-062** STOP with a full stop or space was not recognised as an opt-out
- **WSM-063** People who had posted in a team space could not close their account
- **WSM-064** Searching "Person 0007" returned almost everyone
- **WSM-065** Choosing a product in an order left its price at 0
- **WSM-066** A contact file was imported twice at the same time
- **WSM-067** The password box opened behind the delete form and could not be used
- **WSM-068** Buttons never stop moving, which makes them hard to press
- **WSM-069** The dashboard could not be read in the dark look, and grey text was too faint
- **WSM-070** Automations used "order 1" instead of the customer name, and failed on older orders
- **WSM-071** Search and totals were very slow in the largest workspaces
- **WSM-072** When a session ended, the page stayed open with an error and no way to sign in
- **WSM-073** Many visitors on one public page at once overloaded the server
- **WSM-074** The terms and privacy text was an unfinished draft
- **WSM-075** Orders did not record whether the money was real or a test
- **WSM-076** A buyer without a workspace saw no confirmation after paying
- **WSM-077** Text beside some checkboxes broke apart around its link
- **WSM-078** Two buyers could pay for the last advert place
- **WSM-079** The new dashboard totals took 2.4 seconds in the largest workspaces
- **WSM-080** The website icon was a 1.6 MB file, and the logo in the app was blank
- **WSM-081** The owner's desks were mixed into the customer menu and needed a workspace
- **WSM-082** Amounts in two currencies were joined with a plus sign
- **WSM-083** The phone menu and wide tables could not be fully used with a keyboard or screen reader
- **WSM-084** A new person could not accept an invitation without first creating a workspace, and the invitation link opened nothing
- **WSM-085** A lost confirmation email could not be sent again, and sign-in errors were shown in the words of the outside service
- **WSM-086** The affiliate window started twice, so a sale could count up to about 180 days after the click
- **WSM-087** The public website still had the old green look, a different typeface and another logo
- **WSM-088** The logo link on public pages had a different name for screen readers than its text
- **WSM-089** A reminder time could be stored with a task, but no page showed or used it
- **WSM-090** Contacts and opportunities could be stored with a responsible person, but no page showed or changed it

## Partly corrected

- **WSM-035** Production database and repository do not match. Migrations now match the live structure exactly. Older SQL files elsewhere in the repository are not tidied.
- **WSM-053** The project's own tests do not run the app. The new tests run the real app. 13 older test files that never did are kept until you agree to delete them.

## Open

None. Everything that is not finished waits for a decision, a production step or a provider, and is listed there.

## Not applicable with justification

- **WSM-010** Security pull request #2 is not merged
- **WSM-034** Team notes can be moved into another customer's workspace
- **WSM-047** Pull request #2 would lock staff out of the team space

These three concern pull request #2, which is not to be merged. Its safe parts were rebuilt separately and tested.

## Awaiting owner approval

- **WSM-013** Demo products were added three times. 12 demo products in the live database. The archive plan is ready and touches nothing else.
- **WSM-052** Two older copies of the app are still public. Two older Render apps are public. Tell me if either is still used. I have not touched them.
- **WSM-055** Unused keys are stored in production. Unused settings in Render. Listed in docs/PRODUCTION_CONFIGURATION.md. PAYSTACK_SECRET_KEY must stay.
- **WSM-057** Two copies of the frontend file. The app.js in the root folder is not used by the server.
- **WSM-061** An unused second price list remains in the code. billing-pricing.js is not used by the server.
- **EXT-5** Terms, privacy and refund texts. A Nigerian lawyer should read them. ARCON for adverts and an accountant for VAT as well.

## Awaiting production action

- **WSM-027** Production has no backups. No backup of the live database exists. You run it: docs/BACKUP_AND_MIGRATION_RUNBOOK.md, part 1.
- **EXT-4** Thirteen database files on the live database. Not applied. Order and undo files: UPDATED-DATABASE-MIGRATION-REGISTER.md.

## Awaiting external provider verification

- **WSM-049** Customer text goes to an outside AI service without notice. A notice is shown to users. The AI provider’s own terms on storing text are not confirmed.
- **EXT-1** Paystack test payment with the real Paystack. Needs your test key. Steps in the Stage 15 report.
- **EXT-2** WhatsApp Business connection. Needs a Meta app and a test number. Sending stays off.
- **EXT-3** Sign-in, confirmation and reset emails. Supabase’s built-in email is limited to a few an hour. A mail service must be chosen; most have a free amount.

## Added in Stage 23 (28 December 2026)

All corrected in development. Details: docs/stage23/STAGE23-OUTSTANDING-BLOCKERS.md. Together: 96 issues found in the product, 84 corrected.

- **WSM-091** The sign-in settings were a fixed file pointing at the live database, so a test site would have signed people in to production
- **WSM-092** The sign-in program was loaded from an outside address, in a version nobody had fixed
- **WSM-093** The Academy page loaded a 2.8 MB portrait for a small circle
- **WSM-094** Headings in the small Reports table were broken in the middle of a word
- **WSM-095** Commercial settings described the old affiliate rule
- **WSM-096** The audit log showed changes as raw code
