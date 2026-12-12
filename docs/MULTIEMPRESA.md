# Multiempresa — mapa y base actual

Estado: **no hay aislamiento por empresa todavía**. La columna `users.empresa`
es solo la clave base para implementarlo después. Mientras no existan filtros,
RLS y tests de fuga, un admin sigue viendo todo y no se debe vender como
aislamiento multiempresa.

## Clave

- `empresa` es un slug: minúsculas, sin acentos, `a-z0-9_-`, máximo 64.
- Vacío/ausente → `general`; valor no normalizable → error en alta/edición.
- `ADMIN_EMPRESA` define la empresa del admin inicial (default `general`).
- La sesión/JWT incluye `empresa` para evitar otra consulta cuando se active el
  filtrado.

## Inventario: dónde viven los datos

| Superficie | Archivo / tabla | Clave actual | Qué faltaría |
|---|---|---|---|
| Usuarios | `users` | `username`, `empresa` (nueva) | `empresa` NOT NULL + índice (hecho) |
| Auditoría | `audit_log` | `username`, global | `empresa` + índice; filtrar admin |
| Snapshots | `data_snapshots` | `username` | `empresa` |
| Borradores validación | `validation_drafts` | `username` | `empresa` |
| Protocolos validación | `validation_protocols` | `username`, global admin | `empresa` |
| Ajustes validación | `validation_settings` | fila global | una fila por empresa |
| Firmas/reportes | `report_signatures` | `created_by`/asignados | `empresa`; asignación solo intra-empresa |
| Dispositivos | `trusted_devices` | `username` | `empresa` |
| Config despliegue | `deployment_settings` | fila global | una fila por empresa o por despliegue |
| Tokens revocados | `token_blacklist` | hash global | puede quedar global (no filtra datos) |
| Storage navegador | `StorageScope.js` | `base::username` | `base::empresa::username` |
| Modelo local | `sigmaPro_mlStatsModel` | por usuario | incluir empresa |
| Galería/hojas | claves `sigmaPro_*` | por usuario | incluir empresa |
| ML modelos | `MODELS_DIR` (`modelos_guardados`) | global | prefijo `empresa/` en modelo, dataset y registry |
| ML datasets | `DATOS_DIR` | global | prefijo por empresa |
| Reportes/PDF | metadatos `organizacion` | texto libre | `empresa` como clave estable |
| Backups | `scripts/backup*.sh` | por despliegue | etiquetar por empresa o por instancia |

## Cómo se activaría después (fases)

1. **Datos**: añadir `empresa` a las tablas del inventario y backfill desde
   `users` (por `username`).
2. **API**: `requireAuth` debe poblar `req.empresa`; toda consulta filtra por
   empresa. Endpoints admin se limitan a su empresa; un superadmin separado
   puede ver todas.
3. **PostgreSQL**: RLS con `SET LOCAL app.empresa_id` como defensa en
   profundidad; nunca confiar solo en el `WHERE` del código.
4. **Frontend**: `StorageScope` con empresa; reportes/firmas con empresa;
   selects de asignación solo intra-empresa.
5. **ML**: namespaces por empresa en modelos, datasets y registry; el proxy
   inyecta la empresa desde el JWT, no desde el cliente.
6. **Tests**: matriz de acceso “empresa A no lee/escribe datos de B” en cada
   endpoint y tabla; prueba de RLS; prueba de storage y ML.

## Decisión pendiente

- ¿Un despliegue por empresa (silo) o multi-tenant compartido? El silo es la
  opción segura para empezar; este campo no sustituye esa decisión.
- ¿La empresa es una clave técnica (`laboratorio-x`) o el nombre comercial?
  Hoy se asume clave técnica.
