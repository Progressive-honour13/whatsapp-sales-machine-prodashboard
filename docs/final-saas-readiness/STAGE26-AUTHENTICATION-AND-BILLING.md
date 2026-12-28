# Stage 26: accounts and billing

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **complete in development.** Billing is off. No real payment was made or claimed.

| Subject | State |
|---|---|
| Registration, email confirmation, sign-in, sign-out | Works. Tested with a stand-in for Supabase sign-in |
| Sessions | False, expired and changed sessions refused. "Sign out everywhere else" works |
| Password recovery | Works. Ends other sessions |
| Workspaces, ownership, handing over | Works. The last owner cannot leave |
| Invitations | One use, seven days, only a fingerprint of the code is stored. **New:** can be sent by email |
| Roles | Ten roles. **New right:** who may confirm, refund or cancel payments: owner, administrator, manager, finance |
| Account deletion, data export | Works, asks for the password. Payments are now in the export |
| Plan status, limits, usage | Works, enforced by the database |
| Billing history, receipts | Works |
| Failed payment | Opens nothing, can be tried again |
| Renewal | **Prepaid, by hand. Nothing is charged automatically.** Remaining time is added |
| Notice before a plan ends | **New:** 7 days and 1 day before, and once after, by email. Off until a mail service is connected |
| Cancellation | A prepaid plan simply ends. Records stay |
| Refunds and disputes | Paystack's notice shortens or ends access. The refund itself is made in Paystack |

Test payments are marked, shown apart as "Simulated", and never counted as income.

## Awaiting you

- **Paystack test key**, used by you on your computer: `node dev/paystack-verify.mjs`. It refuses a live key
- **Real confirmation emails:** STAGE27, part 3

## For your information

Signing out asks for the password. The live version does the same, so I left it. I advise removing it: someone who has forgotten the password cannot leave a shared computer.
