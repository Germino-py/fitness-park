#!/usr/bin/env bash
# Teste casier07.sql sur un Postgres 16 LOCAL et JETABLE (jamais sur Supabase).
#   bash serveur-casier/tester.sh
#   GARDER=1 bash serveur-casier/tester.sh   garde la base ouverte et affiche comment s'y connecter
# Il faut Postgres 16 et Node 20. Aucun réseau : la base n'écoute que sur un fichier temporaire.
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/16/bin 2>/dev/null || dirname "$(command -v initdb)")}"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/casier-pg-XXXXXX")"
if [ "$(id -u)" = "0" ]; then chown postgres "$TMP"; COMME=(runuser -u postgres --); else COMME=(); fi
fin() { "${COMME[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
[ "${GARDER:-0}" = "1" ] || trap fin EXIT
"${COMME[@]}" "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust --locale=C.UTF-8 -E UTF8 >/dev/null
"${COMME[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -l "$TMP/pg.log" -w -o "-c listen_addresses='' -k $TMP -p 54331 -c fsync=off" start >/dev/null
export PGHOST="$TMP" PGPORT=54331 PGUSER=postgres PGDATABASE=postgres PGOPTIONS="-c client_min_messages=warning"
PSQL=(psql -X -q -v ON_ERROR_STOP=1)

"${PSQL[@]}" -f "$ICI/../supabase/tests/00-bouchon.sql" >/dev/null     # rôles et droits par défaut de Supabase
# pg_cron n'existe que chez Supabase : ici, une simple table retient la tâche.
"${PSQL[@]}" -c "create schema cron; create table cron.job (jobname text primary key, schedule text, command text);
  create function cron.schedule(text, text, text) returns void language sql as
  'insert into cron.job values (\$1, \$2, \$3) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command'" >/dev/null
for tour in 1 2; do grep -v '^create extension if not exists pg_cron;' "$ICI/casier07.sql" | "${PSQL[@]}" >/dev/null; done
"${PSQL[@]}" -f "$ICI/tests.sql" >/dev/null
"${PSQL[@]}" -At -c "select case when ok then '  ok     ' else '  ÉCHEC  ' end || nom || case when ok then '' else ' : ' || detail end from essai.resultats order by id"
[ "$("${PSQL[@]}" -At -c "select count(*) from essai.resultats where not ok")" = 0 ] || { echo "Des vérifications échouent."; exit 1; }
node "$ICI/course.js"
echo "Base Casier 07 : tout passe."
[ "${GARDER:-0}" != "1" ] || echo "Base gardée : export PGHOST=$TMP PGPORT=54331 PGUSER=postgres PGDATABASE=postgres"
