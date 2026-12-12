# Configuración de despliegue (Fase 1 + Fase 2)

UI: **Administración → Despliegue** (solo admin). Tiene guía por paso, ayuda
debajo de cada campo, validación previa y “Aplicar” deshabilitado hasta que la
validación pase.

Permite cambiar CORS, cookie de sesión, WebAuthn y URL del ML sin redeploy.
Precedencia: **env (default) < `deployment_settings` (override persistido)**.

## Endpoints (solo admin)

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/admin/deployment` | Config efectiva + defaults de env. |
| POST | `/api/admin/deployment/validate` | Valida un candidato sin escribir. |
| POST | `/api/admin/deployment/apply` | Valida, guarda, aplica en memoria y audita. |

Todos requieren `Authorization: Bearer <token>` de un usuario `admin`.

## Candidato

```json
{
  "corsOrigins": ["https://app.example.com"],
  "cookieSameSite": "lax",
  "webauthnRpId": "example.com",
  "webauthnOrigins": ["https://app.example.com"],
  "mlServiceUrl": "https://ml.example.com",
  "databaseUrl": "postgresql://..."
}
```

- `corsOrigins` y `webauthnOrigins`: orígenes completos, sin ruta.
- `cookieSameSite`: `none` | `lax` | `strict`.
- `webauthnRpId`: dominio sin esquema ni puerto; cada origen debe pertenecerle.
- `mlServiceUrl`: URL http(s) sin ruta. El apply no hace health-check;
  verificar `/api/ml/health` después de aplicar.
- `databaseUrl`: **solo se valida** (`SELECT 1` + conteo de tablas); no se
  persiste ni se aplica en Fase 1. La migración real es el runbook
  `docs/MIGRACION_BD.md`.

## Respuesta de `validate`

```json
{
  "ok": true,
  "checks": [
    { "name": "config", "ok": true, "errors": [] },
    { "name": "databaseUrl", "ok": true, "tables": 11, "latencyMs": 42 }
  ],
  "settings": { "corsOrigins": ["https://app.example.com"] }
}
```

`apply` devuelve `{ ok, settings, warnings }`. Cambiar WebAuthn puede invalidar
passkeys existentes; el warning lo recuerda.

## Límites de Fase 1

- La URL del backend del frontend (`js/core/config.js`) **no** se cambia desde
  aquí: es estática y requiere redeploy.
- `databaseUrl` no se aplica en caliente; validar y usar el runbook.
- Secretos (`JWT_SECRET`, `ADMIN_PASSWORD`, `ML_API_KEY`) no son editables.
- No hay UI todavía (Fase 2); estos endpoints son la base.
