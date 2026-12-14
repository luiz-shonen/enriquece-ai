#!/usr/bin/env bash
# Enriquece aí — runs the row level security smoke test against the local Supabase
# (`npx supabase start`, migrations applied). The test ends with an error on purpose so that
# nothing is kept; its message is the report: "RESULTS: ok … | ok …". Any "FAIL" fails here.
set -uo pipefail

container="${SUPABASE_DB_CONTAINER:-supabase_db_enriquece-ai}"
out=$(docker exec -i "$container" psql -U postgres -d postgres -v ON_ERROR_STOP=1 \
  < supabase/tests/rls_smoke.sql 2>&1)

report=$(echo "$out" | grep -o 'RESULTS:.*' || true)
if [ -z "$report" ]; then
  echo "❌ O teste não chegou ao fim:"
  echo "$out"
  exit 1
fi

echo "$report" | sed 's/RESULTS: //; s/ | /\n/g'
if echo "$report" | grep -q 'FAIL '; then
  echo "❌ Alguma regra de acesso falhou."
  exit 1
fi
echo "✅ Regras de acesso conferidas."
