# Safe deployment checklist — Release 0.6.0

1. Do not replace or delete the existing production project.
2. Back up Supabase first and verify the backup.
3. Review `supabase/migrations/20261024_additive_business_modules.sql` with an administrator. It is additive but still changes production schema if applied.
4. Test migration on a staging clone first. Review every RLS policy and add role/department-specific policies before sensitive use.
5. Configure secrets only in Render environment settings, never in `public/config.js`, committed files, or screenshots.
6. Run `npm test`, then test login, refresh, CRUD, workspace isolation, and role restrictions using two separate test accounts.
7. Deploy as a rollback-ready release. This ZIP has not been deployed to GitHub, Render, or Supabase.
