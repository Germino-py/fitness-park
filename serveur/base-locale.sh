#!/usr/bin/env bash
# Ouvre un Postgres 16 local et jetable avec la base des équipes, lance la commande donnée, puis efface tout.
#   bash serveur/base-locale.sh node serveur/tests/equipes.js        les vérifications du serveur
#   bash serveur/base-locale.sh node serveur/essai.js                 le site complet sur http://127.0.0.1:8080, sans toucher à la vraie base
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/16/bin 2>/dev/null || dirname "$(command -v initdb)")}"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/hmg-pg-XXXXXX")"
if [ "$(id -u)" = "0" ]; then chown postgres "$TMP"; COMME=(runuser -u postgres --); else COMME=(); fi
fin() { "${COMME[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap fin EXIT
"${COMME[@]}" "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust --locale=C.UTF-8 -E UTF8 >/dev/null
"${COMME[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -l "$TMP/pg.log" -w -o "-c listen_addresses='' -k $TMP -p 54332 -c fsync=off" start >/dev/null
export PGHOST="$TMP" PGPORT=54332 PGUSER=postgres PGDATABASE=postgres PGOPTIONS="-c client_min_messages=warning"
psql -X -q -v ON_ERROR_STOP=1 -f "$ICI/tests/bouchon.sql" >/dev/null
for tour in 1 2; do psql -X -q -v ON_ERROR_STOP=1 -f "$ICI/hmg.sql" >/dev/null; done   # deux fois : le script doit pouvoir être rejoué
"$@"
