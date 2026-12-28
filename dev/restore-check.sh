#!/usr/bin/env bash
# Usage: dev/restore-check.sh <backup folder> <EMPTY database URL: a new Supabase project, or a local one prepared with dev/supabase-shim.sql>
# Restores the backup, then proves that every record, every rule and every access right is the same as in the source.
set -euo pipefail
here="$(dirname "$0")"; (cd "$1" && sha256sum --quiet -c SHA256SUMS)
n=$(psql "$2" -XAtc "select count(*) from pg_tables where schemaname='public'"); [ "$n" = 0 ] || { echo "Refusing: target is not empty"; exit 1; }
# A Supabase project gives anon and authenticated full rights on every NEW table and function. A restore creates them all anew, so without this step
# closed tables would open. The rights in the backup then apply alone. The project's own setting comes back at the end.
defaults(){ psql "$2" -Xq -v ON_ERROR_STOP=1 -c "alter default privileges in schema public $1 all on tables $3 anon,authenticated,service_role" -c "alter default privileges in schema public $1 all on functions $3 anon,authenticated,service_role" -c "alter default privileges in schema public $1 all on sequences $3 anon,authenticated,service_role"; }
defaults revoke "$2" from; trap 'defaults grant "$2" to' EXIT
pg_restore --dbname="$2" --no-owner --exit-on-error "$1/auth-users.dump"
pg_restore --dbname="$2" --no-owner --exit-on-error --use-list=<(pg_restore -l "$1/public.dump" | grep -v ' SCHEMA - public ' | grep -v ' DEFAULT ACL ') "$1/public.dump"
diff "$1/counts.txt" <("$here/counts.sh" "$2") && echo "RECORDS VERIFIED: every table matches"
diff "$1/rights.txt" <("$here/rights.sh" "$2") && echo "RIGHTS VERIFIED: every table, function, policy and trigger matches"
echo "RESTORE VERIFIED"
