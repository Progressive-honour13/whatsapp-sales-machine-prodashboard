# Package Manifest

## Package identity
- Product: WhatsApp Sales Machine Pro
- Application source version: 0.9.5
- Distribution: complete source folder for the existing Node.js/Express and browser application
- Hosting target: existing Render Web Service
- Authentication/database: existing Supabase project
- Payments: existing Paystack integration code

## Included content
- Application backend (`server.js`)
- Browser application (`public/`)
- Existing frontend compatibility files at project root
- Supabase schema and additive migrations (`supabase/`)
- Automated tests (`tests/`)
- Setup and deployment instructions (`SETUP.md`, `README.md`)
- AI provider deployment guide (`AI_PROVIDER_DEPLOYMENT_GUIDE_0.9.6.md`)
- Release notes and historical implementation documentation
- Example environment-variable templates without secret values

## Excluded
- `.env` files containing real credentials
- API keys, passwords, access tokens and private certificates
- User/customer production data
- Render or Supabase account credentials

## Verification status
The archive is checked for ZIP integrity. JavaScript syntax checks are run against the included source. Automated test results are recorded separately where available. These checks do not certify external provider credentials, live Render deployment, database migration state, Paystack activation or third-party service availability.

## Release 0.9.6 Academy addition
- WSM Pro Academy sidebar route and responsive lesson library.
- Three compressed tutorial MP4s in `public/videos/`.
- Watch tutorial shortcuts on core feature pages.
- See `RELEASE_NOTES_0.9.6_ACADEMY.md` and `ACADEMY_IMPLEMENTATION_STATUS.md` for precise scope and remaining work.
