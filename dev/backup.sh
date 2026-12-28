#!/usr/bin/env bash
# Usage: DATABASE_URL=... dev/backup.sh <folder>
# Read-only on the source. Needs PostgreSQL client tools at least as new as the server (production: 17).
# The folder will contain customer data: keep it private, never commit it.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL in your terminal, never in a file or chat}"
out="${1:?Choose an output folder}"; umask 077; mkdir -p "$out"
pg_dump "$DATABASE_URL" --format=custom --no-owner --schema=public --file="$out/public.dump"
pg_dump "$DATABASE_URL" --format=custom --no-owner --data-only --table='auth.users' ${AUTH_IDENTITIES:+--table=auth.identities} --file="$out/auth-users.dump"
"$(dirname "$0")/counts.sh" "$DATABASE_URL" > "$out/counts.txt"
"$(dirname "$0")/rights.sh" "$DATABASE_URL" > "$out/rights.txt"
(cd "$out" && sha256sum public.dump auth-users.dump counts.txt rights.txt > SHA256SUMS)
echo "Backup written to $out"
