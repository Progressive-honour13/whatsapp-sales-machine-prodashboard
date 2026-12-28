# Customer application: quality check

28 December 2026, version 0.17.0-dev. Real program and real database rules, invented people.

**Status: VERIFIED IN TEST ENVIRONMENT**, except the outside services listed in WSM-PRO-INTEGRATION-VERIFICATION.md.

## The twenty journeys

One unbroken run in Chrome, from the first visit to the administrator (tests/dev/stage21-journeys.test.js). Each has something that must work and something that must be refused.

| No. | Journey | Must work | Must be refused |
|---|---|---|---|
| 1 | Visitor finds the website | Home, search | Address that does not exist |
| 2 | Registers | Account made, confirmation email asked for | Wrong address, short password |
| 3 | Verifies the account | New email on request, then sign-in | Sign-in before confirming; unknown address gets no hint |
| 4 | Creates a workspace | Workspace, then the short tour | Workspace without a name |
| 5 | Sets up the business | Own stage, own field | Same field twice |
| 6 | Adds contacts | One by hand, a file with tags and own field | Duplicate number, wrong email |
| 7 | Captures a lead | Question from the shop page becomes a lead | Empty question |
| 8 | Manages an opportunity | Value, date, won | Lost without a reason |
| 9 | Schedules a follow-up | Due date and reminder | Date that is no date |
| 10 | WhatsApp conversation (simulated) | Receive and reply | Message to somebody who opted out |
| 11 | Tasks | Create and finish | Empty task |
| 12 | Products | Product and stock | Less stock than zero, negative price |
| 13 | Orders | Stock falls, purchase history adds up | Selling more than there is |
| 14 | Reports | Totals agree with the order | Another company's forecast |
| 15 | Team access | Invited person joins as auditor | Wrong code; auditor cannot add or change |
| 16 | Academy | Quiz is marked | Unanswered questions |
| 17 | Buys a membership (simulated Paystack) | Opens after payment, ends on its date, stays in the history | Changed price; nothing opens before payment |
| 18 | Account settings | Language and region | Time zone that does not exist |
| 19 | Administrator looks at activity | Totals and accounts | Customer opening administrator data |
| 20 | Administrator runs sales | Test money shown apart from income | Buying after sales are closed |

## Built in this stage

- **Tags.** On one contact or on many at once. Search and filter by tag
- **Extra fields.** Up to 20 for each workspace: text, number, date, choice, yes or no. In the form, the file import and the export
- **Saved groups.** A search with filters, kept under a name and shared with the team. For example: no contact for 30 days
- **Own pipeline stages.** Rename, add, remove, reorder, with a chance of winning. Records at a removed stage move to the stage you choose. No automation starts because of it
- **Assignment.** Contacts and opportunities have a responsible person, one by one or many at once
- **Purchase history and activity history** on each contact, with currencies apart
- **Forecast.** Six months, by currency and by person, with late and undated opportunities shown apart
- **Reminders.** “Remind me from” on a task. Shown in the app only
- **Short tour.** Opens once after set-up, and again from the account menu
- **Send the confirmation email again**, and sign-in messages in plain words

## Defects found and corrected

See the correction register, WSM-084 to WSM-090. The most serious: an invited person without a workspace had to create one before joining, and the invitation link opened nothing.

## Limits

- Everyone in a workspace can read its records. This is still your decision
- Reminders and notifications stay inside the app until a mail service is chosen
- Long help texts and the administrator console are in English only
