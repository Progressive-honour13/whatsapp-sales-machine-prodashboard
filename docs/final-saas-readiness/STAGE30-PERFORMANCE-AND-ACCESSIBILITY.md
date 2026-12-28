# Stage 30: speed, accessibility and appearance

28 December 2026, version 0.18.0-dev, branch dev/global-saas. Status: **complete in the test environment.** Real phones, slow networks and screen readers: **not tested.**

## Speed with a large customer

One workspace with 100,000 contacts, about 50,000 opportunities and tasks, 30,000 orders and 15,000 payments, plus 50 other workspaces. PostgreSQL 16, two processor cores.

| Action | Time |
|---|---|
| First page of contacts | 12 ms |
| Dashboard: weeks, months, money | 317 ms |
| Dashboard and report totals | 236 ms |
| Duplicate check while saving | 48 ms |
| Payments, newest first | 14 ms |
| What customers owe | 374 ms |
| Report, 30 days | 49 ms |
| Report, 12 months | 106 ms |
| Activity record | 11 ms |
| Search contacts by part of a name | 541 ms |
| Last page of contacts | 694 ms |
| Search everything | 1024 ms |

**Corrected (WSM-105, Medium):** with the new money figures the dashboard first took 1,924 ms. The database spent the time preparing the question, not answering it. The duplicate check took 483 ms, because it worked out the phone number again for each contact.

**Slowest now:** searching everything, about one second at this size. Acceptable at the start. A search index would be the next step.

The free Render server is much weaker. Measure again on the test site.

## Many people at once

32 race tests, up to 40 connections in the same moment. No double count, no lost record.

## Screens

- Every customer and administrator page, from 320 to 1920 px wide, computer, laptop, tablet and phone: nothing runs off the side
- Buttons are large enough to touch
- The look of WSM Pro is unchanged. New pages use the same parts

## Accessibility

- axe, WCAG 2.1 A and AA, light and dark, the new pages included: no finding
- Keyboard: menus, windows, tables and the tour
- Automatic checks find only a part of the problems

## Not tested

Real phones, iPhone Safari, Firefox, screen readers, slow mobile networks, and speed on Render.
