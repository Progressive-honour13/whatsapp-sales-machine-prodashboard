# Accessibility and speed

28 December 2026, version 0.17.0-dev, on my test computer (two processor cores).

**Status: VERIFIED IN TEST ENVIRONMENT.** Real phones, slow networks and screen readers: NOT YET VERIFIED.

## Screen widths

Every customer page, every administrator page and 35 public pages at 320, 360, 375, 390, 430, 768, 1024, 1366, 1440 and 1920 px. Nothing runs off the side. In the app, buttons are large enough to touch.

## Accessibility

- axe, WCAG 2.1 A and AA: every app page in light and dark, 20 public pages on a computer and a phone. No finding
- One finding came up on the public pages and was corrected: the logo link
- Keyboard: menus, windows, the phone menu, wide tables and the new tour
- Such automatic checks find only part of the problems. Nobody has listened to the pages with a screen reader

## Speed with a large customer

100,000 contacts, about 50,000 opportunities and tasks, 30,000 orders, PostgreSQL 16:

| Action | Time |
|---|---|
| First page of contacts | 21 ms |
| Contacts with one tag (new) | 78 ms |
| No contact for 30 days (new) | 52 ms |
| Forecast (new) | 38 ms |
| Tags in use (new) | 40 ms |
| Purchase and activity history (new) | 1 ms |
| Dashboard: weeks, months, activity | 59 ms |
| Dashboard and report totals | 451 ms |
| Search contacts | 402 ms |
| Duplicate check while saving | 466 ms |
| Very last page of contacts | 706 ms |
| Search everything | 970 ms |

## Speed on the screen

Sample customer with 2,000 contacts: calendar 283 ms, orders 129 ms, dashboard 114 ms, reports 79 ms. Search 387 ms, including the short wait while typing.

The free Render server is much weaker than my test computer, and needs about a minute to wake after 15 quiet minutes. Measure again on the test site.
