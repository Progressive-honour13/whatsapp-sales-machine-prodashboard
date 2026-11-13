# WSM PRO Database Migration Policy

## Purpose

Every WSM PRO release must be classified before deployment so application changes are not confused with Supabase schema or data changes. A release does not require a migration merely because its version number changes.

## Migration decision matrix

| Change | Migration required? | Release guidance |
|---|---|---|
| Add copy buttons for User ID and Workspace ID | No | Application-only when the IDs already exist in authenticated API data. |
| Display existing account information | No | Application-only when all displayed fields already exist. |
| Add password confirmation using existing authentication | Usually no | Application/authentication logic only if existing auth supports reauthentication. Reassess if new persistence, auth-provider configuration, or server-side state is introduced. |
| Add a new database table | Yes | Include table definition, indexes, grants, RLS policies and rollback/forward-recovery notes as appropriate. |
| Add a new database column | Yes | Include nullability, defaults, backfill and compatibility considerations. |
| Add a new relationship or foreign key | Yes | Check existing data before adding constraints; verify referenced records and workspace boundaries. |
| Change Row Level Security (RLS) policies | Yes | Review read, insert, update and delete access, including workspace isolation. Test with authenticated users from separate workspaces. |
| Add database triggers or functions | Yes | Include definitions, permissions, execution context and tests. |
| Add new subscription or payment records | Usually yes | A new table/column or changed persisted payment model requires migration. Reusing an unchanged existing schema may not. Never store raw card data or secrets. |
| Add new fields to customer profiles | Yes | Add the schema change and define safe defaults/backfill and access policies. |
| Change how existing records are stored | Usually yes | A data migration/backfill is required when persisted representation changes. Plan compatibility and recovery before transforming customer data. |

## Required release classification

For every release, record one of these outcomes:

1. **Application-only:** no database schema or stored-data change; no migration.
2. **Database-only:** a database schema, policy, function, trigger or data change; migration required.
3. **Combined:** both application code and database changes; migration required and application/database compatibility must be checked.

## Migration safeguards

- Inspect the current schema and existing migrations before writing a new migration. Do not duplicate an already-applied change.
- Prefer additive, rerunnable migrations where practical. Use explicit guards for objects that may already exist.
- Review destructive operations separately. Do not drop, truncate, overwrite or bulk-transform customer data without a documented reason, backup/recovery plan and explicit approval.
- Consider deployment order and backward compatibility between the application version and database schema.
- Include indexes, constraints, grants and RLS policies where relevant; do not assume table creation alone secures data.
- Validate foreign-key and workspace ownership boundaries, not just that referenced IDs exist.
- Test migrations against a non-production database or safe test dataset first.
- Verify the resulting schema and policies after execution. A successful SQL editor message alone does not prove application behaviour or workspace isolation.
- Test with authenticated accounts from different workspaces for RLS-sensitive changes. Do not use an administrator SQL session as proof of end-user RLS behaviour.
- Record migration filename/version, purpose, execution status, verification evidence and recovery notes.
- Never place passwords, API keys, service-role keys, access tokens or other secrets in migration files or release notes.

## v0.9.37 classification

This release adds this migration policy and release checklist documentation only. It does not alter application behaviour, Supabase schema, stored records, authentication configuration or RLS policies. **No database migration is required for v0.9.37.**
