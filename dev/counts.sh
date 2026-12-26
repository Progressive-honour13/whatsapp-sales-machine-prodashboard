#!/usr/bin/env bash
# Row count and content checksum for every public table.
set -euo pipefail
for t in $(psql "$1" -Atc "select tablename from pg_tables where schemaname='public' order by 1"); do
 psql "$1" -Atc "select '$t', count(*), md5(coalesce(string_agg(x::text,'|' order by x::text collate \"C\"),'')) from public.\"$t\" x"; done
