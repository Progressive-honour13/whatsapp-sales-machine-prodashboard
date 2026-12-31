# Transfer manifest

31 December 2026. Destinations: GitHub branch dev/global-saas for the program, and the Supabase project whatsapp-sales-machine-prodashboard for the database. No other project was made.

Staging has no original material. It is built from GitHub each time and holds invented records, which must never be copied to the live database.

| Item | Where it is | Destination | Moved | Checked | Still to do |
|---|---|---|---|---|---|
| Pages and browser code | public/ | GitHub | Yes | Yes | Live release |
| Server and API routes | server.js, lib/ | GitHub | Yes | Yes | Live release |
| Database steps, 18 | supabase/migrations/ | Live Supabase | Yes, 29 December | Yes, compared item by item on 31 December | Nothing |
| Tables, functions, indexes, access rules, triggers | Made by the 18 steps | Live Supabase | Yes | 832 columns, 563 constraints, 187 functions, 212 indexes, 67 rules, 90 triggers: identical | Nothing |
| Academy: 12 courses, 69 modules | Database step 18 | Live Supabase | Yes | Yes | Nothing |
| Academy pictures and instructor | public/academy/ | GitHub | Yes | Yes | Nothing |
| Academy videos | None exist | A video host | No | No | Film 69 videos |
| Subscriptions and payments | Database and server | Both | Yes | With a simulated Paystack | Paystack test key, then live approval |
| Sign-in addresses | Supabase settings | Live Supabase | Yes, 29 December | Yes | Nothing |
| Email sender | None | Supabase settings | No | No | Gmail app password, typed by the owner |
| File storage | Not used by the program | None | Not needed | Yes | Nothing |
| Server settings | docs/PRODUCTION_CONFIGURATION.md | Render, live service | No | No | At the release, with the owner's approval |
| Store pictures and texts | docs/store/ | GitHub | Yes | Yes | Name and icon decision |
| Staging customers | Staging only | None | Never | | Must stay there |
| Old files on GitHub, about 200 | Main folder of the repository | Stay | | | Remove only if the owner says so |

Work left over from 29 December: the database part was finished that day. The program part waits only for the live release.

Not applied on purpose: docs/proposals/phone-numbers.sql. The program solves this without a database change.
