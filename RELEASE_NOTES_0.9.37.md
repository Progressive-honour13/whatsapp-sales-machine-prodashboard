# WSM PRO 0.9.37 — Database Migration Policy

## Added
- Added `docs/DATABASE_MIGRATION_POLICY.md` with the complete migration decision matrix requested.
- Added release classification: application-only, database-only, or combined.
- Added safeguards for schema review, RLS/workspace isolation, testing, backups/recovery, compatibility and verification.

## Migration status
- This release changes documentation only.
- No application code, Supabase schema, stored records, authentication configuration or RLS policies were changed.
- No database migration is required for v0.9.37.

## Scope note
The policy describes when future changes require migrations. It does not create every listed table, column, relationship, policy, trigger or payment record now; those should be added only when a defined feature needs them.
