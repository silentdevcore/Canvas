#!/bin/sh
# Applies the idempotent EF Core migration script built from the same source revision as the API.
# Production first needs the retention approval built into that revision (the API's PVADSTART001 gate);
# without it this step stops before connecting, so a refused start leaves the schema unchanged.
# Connection settings come from the standard PG* variables; the password is never printed.
set -eu
directory=${PVAD_MIGRATIONS_DIRECTORY:-/pvad}
script="$directory/pvad-schema.sql"
approval=$(cat "$directory/retention-approval")
test -r "$script"
environment=$(printf '%s' "${ASPNETCORE_ENVIRONMENT:-Production}" | tr '[:upper:]' '[:lower:]')
if [ "$environment" = production ] && [ "$approval" != approved ]; then
  echo "PVADSTART001: Production startup is blocked because retention policies or their legal approvals are incomplete. No migration was applied." >&2
  exit 78
fi
echo "PVAD database migrations: bringing ${PGDATABASE} on ${PGHOST} to the $(grep -c 'INSERT INTO administration.__ef_migrations_history' "$script") migrations of this build; applied ones are skipped."
psql --no-psqlrc --quiet -v ON_ERROR_STOP=1 --file "$script"
applied=$(psql --no-psqlrc --tuples-only --no-align -c 'SELECT count(*) FROM administration.__ef_migrations_history')
echo "PVAD database migrations: schema current, ${applied} migrations recorded."
