#!/usr/bin/env bash
# Usage: dev/restore-check.sh <backup folder> <EMPTY database URL prepared with dev/supabase-shim.sql>
set -euo pipefail
(cd "$1" && sha256sum --quiet -c SHA256SUMS)
n=$(psql "$2" -Atc "select count(*) from pg_tables where schemaname='public'"); [ "$n" = 0 ] || { echo "Refusing: target is not empty"; exit 1; }
pg_restore --dbname="$2" --no-owner --exit-on-error "$1/auth-users.dump"
pg_restore --dbname="$2" --no-owner --exit-on-error --use-list=<(pg_restore -l "$1/public.dump" | grep -v ' SCHEMA - public ') "$1/public.dump"
diff "$1/counts.txt" <("$(dirname "$0")/counts.sh" "$2") && echo "RESTORE VERIFIED: every table matches"
