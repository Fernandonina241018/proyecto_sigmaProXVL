#!/usr/bin/env bash
# ==============================================
# db-verify.sh — StatAnalyzer Pro
# Verifica que una migración/restore dejó las mismas tablas y filas.
#
# Uso:
#   SOURCE_DATABASE_URL='postgresql://...' \
#   TARGET_DATABASE_URL='postgresql://...' \
#   ./scripts/db-verify.sh
#
# Solo lee: no escribe en ninguna de las dos bases.
# ==============================================
set -euo pipefail

: "${SOURCE_DATABASE_URL:?Falta SOURCE_DATABASE_URL}"
: "${TARGET_DATABASE_URL:?Falta TARGET_DATABASE_URL}"

command -v psql >/dev/null 2>&1 || {
    echo "❌ Falta psql (cliente PostgreSQL)." >&2
    exit 1
}

mask_url() {
    echo "$1" | sed -E 's#(://[^:]+:)[^@]+@#\1***@#'
}

echo "Origen:  $(mask_url "$SOURCE_DATABASE_URL")"
echo "Destino: $(mask_url "$TARGET_DATABASE_URL")"
echo ""

TABLES_SQL="SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
            ORDER BY table_name"

src_tables=$(psql "$SOURCE_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "$TABLES_SQL")
dst_tables=$(psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "$TABLES_SQL")

if [ -z "$src_tables" ]; then
    echo "❌ No se encontraron tablas en el origen." >&2
    exit 1
fi

if [ "$src_tables" != "$dst_tables" ]; then
    echo "❌ Las tablas no coinciden." >&2
    diff -u <(printf '%s\n' "$src_tables") <(printf '%s\n' "$dst_tables") >&2 || true
    exit 1
fi

fail=0
while IFS= read -r table; do
    [ -n "$table" ] || continue
    src_count=$(psql "$SOURCE_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "SELECT count(*) FROM \"$table\"")
    dst_count=$(psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "SELECT count(*) FROM \"$table\"")
    if [ "$src_count" != "$dst_count" ]; then
        echo "❌ $table: origen=$src_count destino=$dst_count" >&2
        fail=1
    else
        echo "✅ $table: $src_count"
    fi
done <<< "$src_tables"

if [ "$fail" -ne 0 ]; then
    echo ""
    echo "❌ Migración incompleta: hay tablas con conteos distintos." >&2
    exit 1
fi

echo ""
echo "✅ Migración verificada: mismas tablas y mismos conteos."
