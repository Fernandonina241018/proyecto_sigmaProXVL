# Migración de base de datos — StatAnalyzer Pro

> Presentación interactiva del proceso completo a AWS:
> [`prototipos/migracion-aws.html`](prototipos/migracion-aws.html) (checklist,
> progreso y comandos orientativos).

La app usa PostgreSQL vía `pg` y `DATABASE_URL` (`backend/database.js`), sin
features específicas de Supabase. Migrar a RDS, Cloud SQL, Azure o un Postgres
propio es cambiar la URL. Este runbook cubre el traslado con corte breve y
verificación de datos.

## Antes de empezar

- `pg_dump` y `psql` instalados, versión **igual o mayor** que el Postgres de
  origen.
- La base **destino vacía**. Si tiene tablas, crear otra base.
- Ventana de mantenimiento: la app debe dejar de escribir durante el dump final.
- Backup reciente del origen (`scripts/backup.sh` o snapshot del proveedor).

## 1. Congelar escrituras

Detener el backend (o ponerlo en modo mantenimiento) para que no entren
escrituras nuevas durante el dump. Las lecturas pueden seguir si el proveedor
lo permite.

## 2. Dump del origen

Con `scripts/backup.sh` (gzip + checksum, compatible con el restore):

```bash
DATABASE_URL="$SOURCE_DATABASE_URL" BACKUP_DIR=./backups ./scripts/backup.sh
```

O directo, sin checksum:

```bash
pg_dump "$SOURCE_DATABASE_URL" \
  --no-owner --no-privileges --format=plain \
  --file=./backups/migracion.sql
```

## 3. Restore en el destino

Con el script del repo (verifica checksum y pide confirmación):

```bash
DATABASE_URL="$TARGET_DATABASE_URL" \
  ./scripts/backup-restore.sh ./backups/<archivo>.sql.gz
```

O directo:

```bash
psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -f ./backups/migracion.sql
```

Si el restore falla a mitad, la base destino queda parcial: recrearla vacía y
repetir. El origen no se toca.

## 4. Verificar tablas y conteos

```bash
SOURCE_DATABASE_URL="$SOURCE_DATABASE_URL" \
TARGET_DATABASE_URL="$TARGET_DATABASE_URL" \
  ./scripts/db-verify.sh
```

Debe terminar con `✅ Migración verificada`. Si una tabla no coincide, no
cambiar `DATABASE_URL` todavía.

## 5. Cutover

1. Configurar `DATABASE_URL` del backend al destino.
2. Arrancar el backend; `initDatabase()` crea/actualiza el esquema de forma
   idempotente.
3. Verificar `GET /api/health` → `{"ok":true,"database":"connected"}`.
4. Probar login, una lectura y una escritura (por ejemplo, crear un usuario de
   prueba y borrarlo).
5. Reabrir el tráfico.

### Alternativa desde el panel admin

**Administración → Despliegue → paso 5** ejecuta `pg_dump` → `psql` →
verificación de tablas/filas contra una base destino vacía. Requiere
`postgresql-client` en la imagen y no cambia la conexión activa: el cutover
(paso 5 de este runbook) sigue siendo actualizar `DATABASE_URL` y reiniciar.
Si el job falla, el destino queda parcial: recrearlo antes de reintentar.

## 6. Rollback

El origen queda intacto. Si algo falla, volver a apuntar `DATABASE_URL` al
origen y reiniciar. No borrar el origen hasta que el destino opere estable
durante el periodo acordado.

## Notas

- **TLS:** el backend usa SSL por defecto. Para un Postgres local sin TLS,
  `DB_SSL=disable`; para certificados no verificados (solo dev),
  `DB_SSL_INSECURE=1`.
- **Passkeys:** las credenciales viajan en la base, pero WebAuthn está atado al
  dominio (`WEBAUTHN_RP_ID` / `WEBAUTHN_ORIGIN`). Si cambia el dominio, hay que
  re-enrolar passkeys; no es un problema de la base.
- **Esquema:** no hay migraciones versionadas; `initDatabase()` crea tablas,
  columnas e índices con `IF NOT EXISTS` en cada arranque. Un dump con esquema
  restaurado en una base vacía es suficiente.
