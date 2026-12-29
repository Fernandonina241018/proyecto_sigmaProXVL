// ========================================
// database.js — StatAnalyzer Pro Backend
// PostgreSQL (DATABASE_URL set) / JSON-store (local dev)
// ========================================

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { normalizeEmpresa } = require('./empresa');
const BRANDING_PRESETS = require('./branding-presets');

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

const USE_PG = !!process.env.DATABASE_URL;

// ───── FASE 4 — Configuración y reportes de Validaciones ─────
// Aditivo: una sola fila "global" con ajustes del área. Los roles se usan
// en la Fase 3 (firma); aquí solo se guardan y se muestran.
const VALIDATION_SETTINGS_DEFAULT = {
    orgName: 'StatAnalyzer Pro',
    logoUrl: '',
    logoHeader: '',
    logoPortada: '',
    numberingPrefix: 'VAL',
    reviewRoles: ['gerente'],
    approveRoles: ['admin', 'supervisor'],
};
// Clave de configuración por empresa (tenant). Sin empresa = fila histórica global.
function _valSettingsKey(empresa) {
    if (empresa === undefined || empresa === null) return 'global';
    return 'empresa:' + (normalizeEmpresa(empresa) || 'general');
}
function _valEmpresaLabel(empresa) {
    return String(normalizeEmpresa(empresa) || 'general')
        .replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
        .replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
}
// Preset de marca para presentaciones de FNDN Systems and Software.
// Se aplica solo mientras la empresa no tenga una fila guardada en Configuración.
const VALIDATION_EMPRESA_PRESET_FNDN = Object.assign({
    orgName: 'FNDN Systems and Software',
    numberingPrefix: 'FNDN',
}, BRANDING_PRESETS.fndn || {});
const VALIDATION_EMPRESA_PRESET_SUED = Object.assign({
    orgName: 'Laboratorios Sued, S.R.L.',
    numberingPrefix: 'VAL',
}, BRANDING_PRESETS.laboratoriosSued || {});
function _valEmpresaPreset(empresa) {
    if (empresa === undefined || empresa === null) return null;
    const key = normalizeEmpresa(empresa) || 'general';
    if (key === 'general' || key === 'fndn' || /^fndn[-_](?:systems?)(?:[-_](?:and[-_])?)?software$/.test(key)) {
        return VALIDATION_EMPRESA_PRESET_FNDN;
    }
    if (/^(?:(?:laboratorios?|lab)[-_])?sued(?:[-_]*s[-_]?r[-_]?l)?$/.test(key)) {
        return VALIDATION_EMPRESA_PRESET_SUED;
    }
    return null;
}
function _valCompletarPreset(base, empresa) {
    const preset = _valEmpresaPreset(empresa);
    if (!preset) return base;
    if (!base.logoHeader && preset.logoHeader) base.logoHeader = preset.logoHeader;
    if (!base.logoPortada && preset.logoPortada) base.logoPortada = preset.logoPortada;
    if (!base.orgName || base.orgName === VALIDATION_SETTINGS_DEFAULT.orgName) base.orgName = preset.orgName;
    if (!base.numberingPrefix || base.numberingPrefix === VALIDATION_SETTINGS_DEFAULT.numberingPrefix) {
        base.numberingPrefix = preset.numberingPrefix;
    }
    return base;
}
function _valEmpresaDefaults(empresa) {
    const preset = _valEmpresaPreset(empresa);
    if (preset) return Object.assign({}, VALIDATION_SETTINGS_DEFAULT, preset);
    const base = Object.assign({}, VALIDATION_SETTINGS_DEFAULT);
    base.orgName = _valEmpresaLabel(empresa);
    return base;
}
// Agrega el registro de protocolos en memoria. Se usa en ambos stores para
// que el contrato del reporte sea idéntico (PG y JSON local).
function _valReport(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const bucket = (keyFn) => {
        const map = new Map();
        list.forEach((r) => {
            const k = keyFn(r);
            if (k == null || k === '') return;
            map.set(k, (map.get(k) || 0) + 1);
        });
        return Array.from(map, ([key, total]) => ({ key, total }))
            .sort((a, b) => b.total - a.total || String(a.key).localeCompare(String(b.key)));
    };
    const entityMap = new Map();
    list.forEach((r) => {
        if (!r.entity) return;
        const k = String(r.category || '') + '\u0000' + String(r.entity);
        entityMap.set(k, (entityMap.get(k) || 0) + 1);
    });
    const byDay = bucket((r) => String(r.created_at || '').slice(0, 10))
        .sort((a, b) => a.key.localeCompare(b.key));
    return {
        total: list.length,
        byPhase: bucket((r) => r.phase).map((x) => ({ phase: x.key, total: x.total })),
        byCategory: bucket((r) => r.category).map((x) => ({ category: x.key, total: x.total })),
        byEntity: Array.from(entityMap, ([k, total]) => {
            const parts = k.split('\u0000');
            return { category: parts[0], entity: parts[1], total };
        }).sort((a, b) => b.total - a.total || a.entity.localeCompare(b.entity)),
        byUser: bucket((r) => r.username).map((x) => ({ username: x.key, total: x.total })),
        byDay: byDay.map((x) => ({ day: x.key, total: x.total })),
    };
}

// ───── FASE 1 — Bandeja de firmas: lógica compartida PG/local ─────
// Secuencia fija: prepared (elabora, cualquiera) → reviewed (revisa,
// distinto al preparador) → approved (coordinador/supervisor/gerente).
// Admin firma todo ("campo libre") salvo la regla de persona distinta.
const SIGN_ORDER = ['prepared', 'reviewed', 'approved'];
const APPROVER_ROLES = ['coordinador', 'supervisor', 'gerente'];

// Proyección de listado sin `html`: la bandeja no necesita el documento
// (~1 MB con JPEGs) y transferirlo por fila saturaba la conexión BD→Node.
// El detalle (getSignSession) sigue usando SELECT * porque sí lo requiere.
const SIGN_LIST_COLUMNS = [
    'id', 'doc_hash', 'name', 'signatures', 'status', 'version',
    'created_by', 'assigned_reviewer', 'assigned_approver',
    'rejected_by', 'rejected_reason', 'rejected_at',
    'reopened_by', 'reopened_reason', 'reopened_at',
    'sentback_by', 'sentback_to', 'sentback_reason', 'sentback_at',
    'deleted_by', 'deleted_reason', 'deleted_at',
    'dismissed_by', 'created_at', 'updated_at',
].join(', ');

function _signNextRole(signatures) {
    const sigs = signatures || {};
    for (const r of SIGN_ORDER) {
        if (!sigs[r] || !sigs[r].signed) return r;
    }
    return null; // completa
}

function _signStatusFor(signatures) {
    const next = _signNextRole(signatures);
    if (!next) return 'complete';
    const any = SIGN_ORDER.some((r) => signatures && signatures[r] && signatures[r].signed);
    return any ? 'partial' : 'pending';
}

// user = { username, role }. Retorna { ok:true, next } o { error, code }.
// codes: complete | out-of-order | wrong-role | wrong-assignee | same-person
function _signEligibility(session, role, user) {
    const sigs = session.signatures || {};
    const next = _signNextRole(sigs);
    if (!next) return { error: 'Sesión ya completa', code: 'complete' };
    if (role !== next) return { error: 'Fuera de orden: toca firmar "' + next + '"', code: 'out-of-order' };
    const isAdmin = user.role === 'admin';
    if (role === 'approved' && !isAdmin && APPROVER_ROLES.indexOf(user.role) === -1) {
        return { error: 'Aprobar requiere coordinador, supervisor o gerente', code: 'wrong-role' };
    }
    if (role === 'reviewed') {
        const prep = sigs.prepared;
        if (prep && prep.username && prep.username === user.username) {
            return { error: 'El revisor debe ser distinto al preparador', code: 'same-person' };
        }
        if (!isAdmin && session.assigned_reviewer && session.assigned_reviewer !== user.username) {
            return { error: 'Revisión asignada a otro usuario', code: 'wrong-assignee' };
        }
    }
    if (role === 'approved' && !isAdmin && session.assigned_approver && session.assigned_approver !== user.username) {
        return { error: 'Aprobación asignada a otro usuario', code: 'wrong-assignee' };
    }
    return { ok: true, next };
}

function _signDocHash(html) {
    return crypto.createHash('sha256').update(String(html || ''), 'utf8').digest('hex');
}

// Opción A — elegibilidad de devolución (compartido PG/local): puede
// devolver quien firmó un rol posterior a `to`, quien tiene el turno actual
// (devuelve en vez de firmar) o un admin. Códigos: bad-target | forbidden.
function _sendbackEligible(session, toRole, actor) {
    const sigs = (session && session.signatures) || {};
    const idx = SIGN_ORDER.indexOf(toRole);
    if (idx < 0 || !sigs[toRole] || !sigs[toRole].signed) {
        return { error: 'Destino inválido: debe ser un rol ya firmado', code: 'bad-target' };
    }
    if (actor.role === 'admin') return { ok: true };
    const laterByActor = SIGN_ORDER.slice(idx + 1)
        .some((r) => sigs[r] && sigs[r].signed && sigs[r].username === actor.username);
    if (laterByActor) return { ok: true };
    const next = _signNextRole(sigs);
    if (next && idx < SIGN_ORDER.indexOf(next)) {
        const elig = _signEligibility(session, next, actor);
        if (!elig.error) return { ok: true };
    }
    return { error: 'Solo quien debe firmar ahora, quien firmó después (o un admin) puede devolver', code: 'forbidden' };
}

// LOTE A — Purga por retención (compartido PG/local): solo complete/
// rejected/deleted viejas por updated_at. Jamás toca pending/partial
// (la expiración de abiertas es aparte: _purgeOpenExpired, soft-delete).
// Las lápidas purgan con el plazo de rechazadas.
function _purgeEligible(sessions, retentionDays, rejectedDays, nowMs) {
    const rMs = Math.max(parseInt(retentionDays) || 182, 1) * 86400000;
    const jMs = Math.max(parseInt(rejectedDays) || 90, 1) * 86400000;
    return sessions.filter(function(s) {
        const age = nowMs - new Date(s.updated_at || s.created_at || 0).getTime();
        if (s.status === 'complete') return age > rMs;
        if (s.status === 'rejected' || s.status === 'deleted') return age > jMs;
        return false;
    });
}

// Expiración de abiertas olvidadas (plan control reportes): pending/partial
// sin actividad por expireOpenDays → canceladas (borrado suave con motivo,
// nunca físico). Se ejecuta en la purga, con el mismo gate de dryRun.
function _purgeOpenExpired(sessions, expireOpenDays, nowMs) {
    const xMs = Math.max(parseInt(expireOpenDays) || 90, 1) * 86400000;
    return sessions.filter(function(s) {
        if (s.status === 'complete' || s.status === 'rejected' || s.status === 'deleted') return false;
        const age = nowMs - new Date(s.updated_at || s.created_at || 0).getTime();
        return age > xMs;
    });
}

function _purgeMeta(t) {
    return { id: t.id, name: t.name, doc_hash: t.doc_hash, status: t.status, created_by: t.created_by, created_at: t.created_at, updated_at: t.updated_at };
}

function build() {
    if (USE_PG) return buildPostgres();
    console.log('📦 DATABASE_URL no definido — usando store JSON local (dev)');
    return buildLocalStore();
}

// ───── PostgreSQL backend ─────
function buildPostgres() {
    const { Pool } = require('pg');

    // DB_SSL=disable permite un Postgres LOCAL sin TLS (dev). En producción
    // (Supabase/Fly) el TLS sigue activo por defecto; DB_SSL_INSECURE=1 acepta
    // certificados no verificados (solo dev).
    const sslDisabled = String(process.env.DB_SSL || '').toLowerCase() === 'disable';
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: sslDisabled ? false : { rejectUnauthorized: process.env.DB_SSL_INSECURE === '1' ? false : true },
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
        console.error('❌ Error inesperado en cliente inactivo del pool:', err.message);
    });

    async function run(sql, params = []) {
        const client = await pool.connect();
        try {
            const result = await client.query(sql, params);
            return { rows: result.rows, rowCount: result.rowCount, lastID: result.rows[0]?.id || null };
        } finally { client.release(); }
    }

    async function get(sql, params = []) { const r = await run(sql, params); return r.rows[0] || null; }
    async function all(sql, params = []) { const r = await run(sql, params); return r.rows; }

    // Transacción con client dedicado. Necesaria para el lock de la cadena de
    // auditoría (pg_advisory_xact_lock): un mutex en JS no protege si Fly
    // levanta más de una instancia del backend.
    async function withTransaction(fn) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const out = await fn(client);
            await client.query('COMMIT');
            return out;
        } catch (err) {
            try { await client.query('ROLLBACK'); } catch (_e) {}
            throw err;
        } finally {
            client.release();
        }
    }

    async function initDatabase() {
        await run(`CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user', active INTEGER NOT NULL DEFAULT 1,
            created_by TEXT, created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            last_login TEXT, login_count INTEGER DEFAULT 0,
            nombre TEXT, apellido TEXT, email TEXT, telefono TEXT, avatar TEXT,
            updated_at TEXT, password_temp INTEGER DEFAULT 0,
            signature_code TEXT, cargo TEXT
        )`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_temp INTEGER DEFAULT 0`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS signature_code TEXT`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS cargo TEXT`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret TEXT`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled INTEGER DEFAULT 0`);
        // Base para multiempresa: clave de empresa por usuario. Aún no aísla
        // datos; se usará para filtros/RLS en una fase posterior.
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS empresa TEXT NOT NULL DEFAULT 'general'`);
        await run(`CREATE INDEX IF NOT EXISTS idx_users_empresa ON users (empresa)`);
        await run(`CREATE TABLE IF NOT EXISTS webauthn_credentials (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL,
            credential_id TEXT UNIQUE NOT NULL, public_key TEXT NOT NULL,
            counter BIGINT NOT NULL DEFAULT 0, transports TEXT, device_name TEXT,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            last_used_at TEXT
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_username ON webauthn_credentials (username)`);
        await run(`CREATE TABLE IF NOT EXISTS webauthn_challenges (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL, challenge TEXT NOT NULL,
            type TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_lookup ON webauthn_challenges (username, type, expires_at DESC)`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS signature TEXT`);
        await run(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_ip_masked TEXT`);
        await run(`CREATE INDEX IF NOT EXISTS idx_users_signature_code ON users (signature_code)`);
        // LOTE E: códigos únicos (sin el índice, dos usuarios con el mismo
        // código hacen que siempre verifique el primero). No-fatal por si hay
        // duplicados legacy: se valida en app y se avisa en log.
        try {
            await run(`CREATE UNIQUE INDEX IF NOT EXISTS uq_users_signature_code ON users (signature_code) WHERE signature_code IS NOT NULL AND signature_code <> ''`);
        } catch (e) {
            console.warn('⚠️ Hay códigos de firma duplicados en BD; no se creó el índice único. Normalízalos y reinicia.');
        }
        await run(`UPDATE users SET email = username WHERE email IS NULL OR email = ''`);
        await run(`CREATE TABLE IF NOT EXISTS audit_log (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL, action TEXT NOT NULL,
            success INTEGER NOT NULL DEFAULT 1, ip TEXT, user_agent TEXT,
            module TEXT, details TEXT, duration_ms INTEGER,
            timestamp TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        await run(`ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS prev_hash TEXT`);
        await run(`ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS row_hash TEXT`);
        await run(`CREATE INDEX IF NOT EXISTS idx_users_username ON users (username)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log (timestamp DESC)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_audit_log_username ON audit_log (username)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_audit_log_module ON audit_log (module)`);
        await run(`CREATE TABLE IF NOT EXISTS token_blacklist (
            id SERIAL PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_token_blacklist_hash ON token_blacklist (token_hash)`);
        await run(`CREATE TABLE IF NOT EXISTS trusted_devices (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL, fingerprint_hash TEXT NOT NULL,
            device_name TEXT, browser TEXT, os TEXT, screen_res TEXT, timezone TEXT,
            trusted INTEGER NOT NULL DEFAULT 0,
            last_seen TEXT, created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            UNIQUE(username, fingerprint_hash)
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_trusted_devices_username ON trusted_devices (username)`);
        await run(`CREATE TABLE IF NOT EXISTS data_snapshots (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL, sheet_id TEXT,
            data_hash TEXT NOT NULL, snapshot_json TEXT NOT NULL,
            source_file TEXT, row_count INTEGER, col_count INTEGER,
            checksum TEXT,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            ip TEXT, user_agent TEXT
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_data_snapshots_username ON data_snapshots (username)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_data_snapshots_created ON data_snapshots (created_at DESC)`);
        // FASE 1 — Borradores del módulo de validaciones (por usuario y entidad).
        // Aditivo: no toca tablas existentes. data = JSONB con el formulario.
        await run(`CREATE TABLE IF NOT EXISTS validation_drafts (
            id SERIAL PRIMARY KEY, username TEXT NOT NULL, category TEXT NOT NULL,
            entity TEXT NOT NULL, data JSONB NOT NULL DEFAULT '{}'::jsonb,
            updated_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            UNIQUE(username, category, entity)
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_validation_drafts_user ON validation_drafts (username, category)`);
        // FASE 2 — Registro inmutable de protocolos emitidos. Solo INSERT/SELECT.
        await run(`CREATE TABLE IF NOT EXISTS validation_protocols (
            id SERIAL PRIMARY KEY, category TEXT NOT NULL, entity TEXT NOT NULL,
            phase TEXT NOT NULL, code TEXT, version TEXT, filename TEXT NOT NULL,
            sha256 TEXT UNIQUE NOT NULL, username TEXT NOT NULL, details JSONB,
            file_data BYTEA NOT NULL,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD\"T\"HH24:MI:SS')
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_validation_protocols_lookup ON validation_protocols (category, entity, phase, created_at DESC)`);
        // FASE 4 — Ajustes del área de Validaciones (una fila "global").
        // Aditivo: no toca tablas existentes. data = JSONB con los ajustes.
        await run(`CREATE TABLE IF NOT EXISTS validation_settings (
            id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb,
            updated_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        // FASE 1 — Configuración de despliegue (CORS, cookie, WebAuthn, ML).
        // Env = default; esta fila = override aplicado desde el panel admin.
        await run(`CREATE TABLE IF NOT EXISTS deployment_settings (
            id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb,
            updated_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        // FASE 1 — Bandeja de firmas secuenciales: el reporte en proceso vive
        // en servidor (no viaja como archivo). signatures = JSONB con los 3
        // roles {prepared,reviewed,approved}; version = concurrencia optimista.
        await run(`CREATE TABLE IF NOT EXISTS report_signatures (
            id SERIAL PRIMARY KEY, doc_hash TEXT NOT NULL, name TEXT NOT NULL,
            html TEXT NOT NULL, signatures TEXT NOT NULL DEFAULT '{}',
            status TEXT NOT NULL DEFAULT 'pending',
            version INTEGER NOT NULL DEFAULT 1,
            created_by TEXT NOT NULL,
            assigned_reviewer TEXT, assigned_approver TEXT,
            created_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
            updated_at TEXT DEFAULT to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
        )`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_status ON report_signatures (status)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_reviewer ON report_signatures (assigned_reviewer)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_approver ON report_signatures (assigned_approver)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_creator ON report_signatures (created_by)`);
        // Índices compuestos para las consultas calientes de bandeja/cupo/purga.
        // Antes solo había índices de una columna: status+id, created_by+status+id
        // y status+deleted_at caían a escaneo. GIN acelera el descarte por usuario.
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_status_id ON report_signatures (status, id DESC)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_creator_status_id ON report_signatures (created_by, status, id)`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS rejected_by TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS rejected_reason TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS rejected_at TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS dismissed_by TEXT[] NOT NULL DEFAULT '{}'`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS reopened_by TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS reopened_reason TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS reopened_at TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS sentback_by TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS sentback_to TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS sentback_reason TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS sentback_at TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS deleted_by TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS deleted_reason TEXT`);
        await run(`ALTER TABLE report_signatures ADD COLUMN IF NOT EXISTS deleted_at TEXT`);
        // Índices que dependen de columnas añadidas con ALTER: van al final para
        // que un arranque sobre una BD antigua (sin dismissed_by/deleted_at) no falle.
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_status_deleted_at ON report_signatures (status, deleted_at)`);
        await run(`CREATE INDEX IF NOT EXISTS idx_report_signatures_dismissed_by ON report_signatures USING GIN (dismissed_by)`);
        console.log('✅ Tablas verificadas en PostgreSQL');
        await _migrateAuditHashes();
    }

    async function createInitialAdmin() {
        const existing = await get('SELECT id FROM users WHERE username = $1', [process.env.ADMIN_USERNAME]);
        if (existing) return;
        const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
        const empresa = normalizeEmpresa(process.env.ADMIN_EMPRESA) || 'general';
        await run(`INSERT INTO users (username, password, role, created_by, empresa) VALUES ($1,$2,'admin','system',$3)`, [process.env.ADMIN_USERNAME, hash, empresa]);
        console.log(`✅ Admin inicial creado: ${process.env.ADMIN_USERNAME} (empresa: ${empresa})`);
    }

    async function getUserByUsername(username) { return get('SELECT * FROM users WHERE username = $1 AND active = 1', [username]); }
    async function getUserBySignatureCode(code) { return get('SELECT * FROM users WHERE signature_code = $1 AND active = 1', [code]); }

    // LOTE E: ¿código en uso por OTRO usuario?
    async function isSignatureCodeTaken(signatureCode, excludeUsername) {
        if (!signatureCode || !String(signatureCode).trim()) return false;
        const row = await get(
            'SELECT username FROM users WHERE signature_code = $1 AND username <> $2 LIMIT 1',
            [String(signatureCode).trim(), excludeUsername || '']
        );
        return !!row;
    }

    async function createUser({ username, password, role = 'user', nombre, apellido, email, telefono, signatureCode, signature, cargo, empresa, createdBy, passwordTemp }) {
        const hash = await bcrypt.hash(password, 12);
        const ptemp = passwordTemp ? 1 : 0;
        const empresaKey = normalizeEmpresa(empresa) || 'general';
        try {
            const result = await run(
                `INSERT INTO users (username,password,role,nombre,apellido,email,telefono,signature_code,signature,cargo,created_by,password_temp,empresa) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
                [username, hash, role, nombre||null, apellido||null, email||username, telefono||null, signatureCode||null, signature||null, cargo||null, createdBy, ptemp, empresaKey]
            );
            return { ok: true, id: result.lastID, empresa: empresaKey };
        } catch (err) {
            if (err.code === '23505') return { ok: false, error: 'El usuario ya existe' };
            return { ok: false, error: err.message };
        }
    }

    async function updateLastLogin(username, maskedIp) {
        await run(`UPDATE users SET last_login=to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'), login_count=login_count+1, last_ip_masked=COALESCE($2, last_ip_masked) WHERE username=$1`, [username, maskedIp || null]);
    }

    async function getAllUsers(limit = 50, offset = 0) {
        return all('SELECT id,username,role,active,created_at,last_login,login_count,last_ip_masked,nombre,apellido,email,telefono,avatar,updated_at,totp_enabled,password_temp,signature_code,cargo,signature,empresa FROM users ORDER BY id ASC LIMIT $1 OFFSET $2', [limit, offset]);
    }

    // FASE 2 — lista pública para selects de asignación (sin secretos:
    // sin password, totp, signature_code). Cualquier autenticado.
    async function getUsersList() {
        return all("SELECT username,nombre,apellido,cargo,role,empresa FROM users WHERE active = 1 ORDER BY username ASC");
    }

    async function countUsers() {
        const row = await get('SELECT COUNT(*)::int AS total FROM users');
        return row ? row.total : 0;
    }

    async function toggleUserActive(id, active) { await run('UPDATE users SET active=$1 WHERE id=$2', [active, id]); }

    async function changePassword(username, newPassword) {
        const hash = await bcrypt.hash(newPassword, 12);
        await run('UPDATE users SET password=$1, password_temp=0 WHERE username=$2', [hash, username]);
    }

    async function setPasswordTemp(username, value) { await run('UPDATE users SET password_temp=$1 WHERE username=$2', [value ? 1 : 0, username]); }

    // FIX borrado colateral: update PARCIAL — solo toca campos provistos.
    // undefined = conservar (COALESCE); '' provisto = limpiar (NULL).
    // (Antes era sobreescritura total: fijar el código tras un reset borraba
    // nombre/apellido/email/teléfono/cargo/firma.)
    async function updateUserProfile(username, { nombre, apellido, email, telefono, cargo, signatureCode, signature }) {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        await run(`UPDATE users SET nombre=COALESCE($1,nombre),apellido=COALESCE($2,apellido),email=COALESCE($3,email),telefono=COALESCE($4,telefono),cargo=COALESCE($5,cargo),signature_code=COALESCE($6,signature_code),signature=COALESCE($7,signature),updated_at=$8 WHERE username=$9`,
            [nombre ?? null, apellido ?? null, email ?? null, telefono ?? null, cargo||null, signatureCode||null, signature||null, now, username]);
    }

    async function updateUserProfileById(id, { nombre, apellido, email, telefono, cargo, signatureCode, signature, empresa }) {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        await run(`UPDATE users SET nombre=COALESCE($1,nombre),apellido=COALESCE($2,apellido),email=COALESCE($3,email),telefono=COALESCE($4,telefono),cargo=COALESCE($5,cargo),signature_code=COALESCE($6,signature_code),signature=COALESCE($7,signature),empresa=COALESCE($8,empresa),updated_at=$9 WHERE id=$10`,
            [nombre ?? null, apellido ?? null, email ?? null, telefono ?? null, cargo||null, signatureCode||null, signature||null, empresa ?? null, now, id]);
    }

    async function changeRole(id, role) { await run('UPDATE users SET role=$1 WHERE id=$2', [role, id]); }

    function _computeRowHash(prevHash, data) {
        const h = crypto.createHash('sha256');
        h.update(prevHash || '');
        h.update(data.username || '');
        h.update(data.action || '');
        h.update(String(data.success ?? 1));
        h.update(data.ip || '');
        h.update(data.userAgent || '');
        h.update(data.module || '');
        h.update(data.details || '');
        h.update(String(data.durationMs ?? ''));
        h.update(data.timestamp || '');
        return h.digest('hex');
    }

    async function _getLastRowHash() {
        const row = await get('SELECT row_hash FROM audit_log ORDER BY id DESC LIMIT 1');
        return row ? row.row_hash : null;
    }
    async function _getLastRowHashTx(client) {
        const r = await client.query('SELECT row_hash FROM audit_log ORDER BY id DESC LIMIT 1');
        return r.rows[0] ? r.rows[0].row_hash : null;
    }

    async function logAccess({ username, action, success, ip, userAgent }) {
        // FASE 4 — normalizar success ANTES de hashear: se hasheaba el
        // booleano ('true') pero se guardaba 1 → verify recomputaba '1'
        // y la cadena se rompía en la primera fila (detectado por smoke E2E).
        const ok = success ? 1 : 0;
        await withTransaction(async (client) => {
            await client.query("SELECT pg_advisory_xact_lock(hashtext('audit_log'))");
            const prevHash = await _getLastRowHashTx(client);
            const timestamp = new Date().toISOString();
            const data = { username, action, success: ok, ip, userAgent, module: 'LOGIN', details: '', durationMs: '', timestamp };
            const rowHash = _computeRowHash(prevHash, data);
            await client.query(
                `INSERT INTO audit_log (username,action,success,ip,user_agent,module,timestamp,prev_hash,row_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
                [username, action, ok, ip, userAgent, 'LOGIN', timestamp, prevHash, rowHash]
            );
        });
    }

    async function logAuditEvent({ username, action, success, ip, userAgent, module, details, durationMs }) {
        // details puede llegar como objeto (recomendado) o como string ya
        // serializado por el caller. Serializar solo objetos evita la doble
        // codificación que dejaba la auditoría como JSON escapado ilegible.
        const detailsJson = details == null || details === ''
            ? null
            : (typeof details === 'string' ? details : JSON.stringify(details));
        await withTransaction(async (client) => {
            // Lock de transacción: serializa la cadena incluso con varias
            // instancias del backend (Fly). Sin esto, dos INSERT concurrentes
            // leen el mismo prev_hash y bifurcan la cadena.
            await client.query("SELECT pg_advisory_xact_lock(hashtext('audit_log'))");
            const prevHash = await _getLastRowHashTx(client);
            const timestamp = new Date().toISOString();
            const ok = success !== false ? 1 : 0;
            const data = { username, action, success: ok, ip, userAgent, module: module || '', details: detailsJson || '', durationMs: durationMs || '', timestamp };
            const rowHash = _computeRowHash(prevHash, data);
            await client.query(
                `INSERT INTO audit_log (username,action,success,ip,user_agent,module,details,duration_ms,timestamp,prev_hash,row_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
                [username, action, ok, ip, userAgent, module || null, detailsJson, durationMs || null, timestamp, prevHash, rowHash]
            );
        });
    }

    // ── Consulta de auditoría con filtros (servidor) ──
    function _auditFrom(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) + 'T00:00:00.000Z' : String(v); }
    function _auditTo(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) + 'T23:59:59.999Z' : String(v); }
    function _auditWhere(filters, startIdx) {
        const f = filters || {};
        const clauses = [];
        const params = [];
        let n = startIdx || 1;
        if (f.module) {
            const m = String(f.module);
            const aliases = m === 'FIRMAS' ? ['FIRMAS', 'FIRMA']
                : m === 'REPORTES' ? ['REPORTES', 'REPORTE']
                : [m];
            if (aliases.length > 1) {
                clauses.push(`COALESCE(NULLIF(module,''),'SYSTEM') = ANY($${n++})`);
                params.push(aliases);
            } else {
                clauses.push(`COALESCE(NULLIF(module,''),'SYSTEM') = $${n++}`);
                params.push(m);
            }
        }
        if (f.action) { clauses.push(`POSITION(lower($${n++}) IN lower(action)) > 0`); params.push(String(f.action)); }
        if (f.username) { clauses.push(`POSITION(lower($${n++}) IN lower(username)) > 0`); params.push(String(f.username)); }
        if (f.from) { clauses.push(`timestamp >= $${n++}`); params.push(_auditFrom(f.from)); }
        if (f.to) { clauses.push(`timestamp <= $${n++}`); params.push(_auditTo(f.to)); }
        if (f.success !== undefined && f.success !== null && f.success !== '') {
            clauses.push(`success = $${n++}`); params.push(Number(f.success) ? 1 : 0);
        }
        return { sql: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params: params };
    }

    async function getAuditLog(limit = 100, offset = 0, filters = {}) {
        const lim = Math.min(Math.max(parseInt(limit) || 100, 1), 500);
        const off = Math.max(parseInt(offset) || 0, 0);
        const w = _auditWhere(filters, 1);
        const base = w.params.length;
        return all(
            `SELECT * FROM audit_log${w.sql} ORDER BY id DESC LIMIT $${base + 1} OFFSET $${base + 2}`,
            w.params.concat([lim, off])
        );
    }

    async function countAuditLog(filters = {}) {
        const w = _auditWhere(filters, 1);
        const row = await get(`SELECT COUNT(*)::int AS n FROM audit_log${w.sql}`, w.params);
        return row ? row.n : 0;
    }

    async function getAuditStats(tzOffset = 0) {
        const off = Math.max(-840, Math.min(840, parseInt(tzOffset) || 0));
        const now = new Date();
        const today = now.toISOString().slice(0, 10) + 'T00:00:00.000Z';
        const last7 = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10) + 'T00:00:00.000Z';
        // Consultas independientes: en paralelo (no tocan la cadena de hash).
        const [totals, mods, days] = await Promise.all([
            get(
                `SELECT COUNT(*)::int AS total,
                        COUNT(*) FILTER (WHERE success = 0)::int AS failures,
                        COUNT(*) FILTER (WHERE timestamp >= $1)::int AS today,
                        COUNT(*) FILTER (WHERE timestamp >= $2)::int AS week
                 FROM audit_log`,
                [today, last7]
            ),
            all(`SELECT CASE
                    WHEN COALESCE(NULLIF(module,''),'SYSTEM') IN ('FIRMA','FIRMAS') THEN 'FIRMAS'
                    WHEN COALESCE(NULLIF(module,''),'SYSTEM') IN ('REPORTE','REPORTES') THEN 'REPORTES'
                    ELSE COALESCE(NULLIF(module,''),'SYSTEM') END AS module,
                 COUNT(*)::int AS n
                 FROM audit_log GROUP BY 1 ORDER BY n DESC`),
            all(`SELECT to_char((timestamp::timestamp - ($2::int * interval '1 minute')), 'YYYY-MM-DD') AS date, COUNT(*)::int AS n FROM audit_log WHERE timestamp >= $1 GROUP BY 1 ORDER BY 1`, [last7, off])
        ]);
        const t = totals || { total: 0, failures: 0, today: 0, week: 0 };
        return {
            total: t.total || 0,
            failures: t.failures || 0,
            today: t.today || 0,
            week: t.week || 0,
            byModule: mods,
            byDay: days,
        };
    }

    // OPT-6: verificación de cadena con ventana opcional { tail: N }.
    // Sin opciones = cadena completa (comportamiento original). Con tail se
    // verifican los últimos N eslabones con rigor criptográfico completo:
    // se lee UN eslabón extra como ancla (su row_hash es el prev_hash real
    // del primer eslabón de la ventana). Si no hay extra, la ventana cubre
    // desde el génesis. Útil cuando audit_log crece y el full-scan bloquea.
    async function verifyAuditChain(options = {}) {
        const tail = Math.min(Math.max(parseInt(options.tail) || 0, 0), 5000);
        let rows, total = null, anchored = true, expectedHash = null;
        if (tail > 0) {
            const countRow = await get('SELECT COUNT(*)::int AS total FROM audit_log');
            total = countRow ? countRow.total : 0;
            const raw = await all('SELECT * FROM audit_log ORDER BY id DESC LIMIT $1', [tail + 1]);
            raw.reverse();
            if (raw.length > tail) {
                expectedHash = raw[0].row_hash; // ancla: hash real del predecesor
                rows = raw.slice(1);
                anchored = true;
            } else {
                rows = raw; // cubre desde el génesis
                expectedHash = null;
                anchored = true;
            }
        } else {
            rows = await all('SELECT * FROM audit_log ORDER BY id ASC');
            expectedHash = null;
        }
        let checked = 0;
        for (const row of rows) {
            const data = {
                username: row.username,
                action: row.action,
                success: row.success,
                ip: row.ip,
                userAgent: row.user_agent,
                module: row.module,
                details: row.details,
                durationMs: row.duration_ms,
                timestamp: row.timestamp,
            };
            const computedHash = _computeRowHash(expectedHash, data);
            if (computedHash !== row.row_hash) {
                return { valid: false, checked, brokenAt: row.id, reason: 'row_hash mismatch' };
            }
            if (row.prev_hash !== expectedHash) {
                return { valid: false, checked, brokenAt: row.id, reason: 'prev_hash mismatch' };
            }
            expectedHash = computedHash;
            checked++;
        }
        const out = { valid: true, checked, lastHash: expectedHash };
        if (tail > 0) { out.partial = true; out.total = total; out.anchored = anchored; }
        return out;
    }

    async function _migrateAuditHashes() {
        const rows = await all('SELECT * FROM audit_log WHERE row_hash IS NULL ORDER BY id ASC');
        if (!rows.length) return;
        console.log(`🔗 Migrando ${rows.length} registros de auditoría sin hash...`);
        let expectedHash = null;
        for (const row of rows) {
            const data = {
                username: row.username,
                action: row.action,
                success: row.success,
                ip: row.ip,
                userAgent: row.user_agent,
                module: row.module,
                details: row.details,
                durationMs: row.duration_ms,
                timestamp: row.timestamp,
            };
            const computedHash = _computeRowHash(expectedHash, data);
            await run('UPDATE audit_log SET prev_hash=$1, row_hash=$2 WHERE id=$3', [expectedHash, computedHash, row.id]);
            expectedHash = computedHash;
        }
        console.log(`✅ ${rows.length} registros migrados. Último hash: ${expectedHash}`);
    }

    async function blacklistToken(token) {
        if (!token) return;
        const h = hashToken(token);
        try {
            await run('INSERT INTO token_blacklist (token_hash) VALUES ($1) ON CONFLICT DO NOTHING', [h]);
        } catch (err) {
            console.error('❌ Error al añadir token a blacklist (token seguirá válido hasta expirar):', err.message);
        }
    }

    async function isTokenBlacklisted(token) {
        if (!token) return false;
        const h = hashToken(token);
        const row = await get('SELECT id FROM token_blacklist WHERE token_hash = $1', [h]);
        return !!row;
    }

    async function cleanExpiredBlacklist() {
        await run(`DELETE FROM token_blacklist WHERE created_at < to_char(now() - interval '24 hours','YYYY-MM-DD"T"HH24:MI:SS')`);
    }

    // ── Device Checks (§ 11.10(h)) ─────────
    async function registerDevice(username, fingerprintHash, info) {
        var now = new Date().toISOString();
        await run(`INSERT INTO trusted_devices (username, fingerprint_hash, device_name, browser, os, screen_res, timezone, last_seen, created_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            ON CONFLICT (username, fingerprint_hash)
            DO UPDATE SET last_seen=$8, device_name=COALESCE(trusted_devices.device_name, $3),
                browser=COALESCE(trusted_devices.browser, $4), os=COALESCE(trusted_devices.os, $5)`,
            [username, fingerprintHash, info.device_name || null, info.browser || null,
             info.os || null, info.screen_res || null, info.timezone || null, now, now]);
    }

    async function isDeviceTrusted(username, fingerprintHash) {
        var row = await get('SELECT trusted FROM trusted_devices WHERE username=$1 AND fingerprint_hash=$2', [username, fingerprintHash]);
        return row ? row.trusted === 1 : false;
    }

    // OPT-6: paginación (antes sin LIMIT: full-scan en cada listado)
    async function getUserDevices(username, limit = 100, offset = 0) {
        limit = Math.min(Math.max(parseInt(limit) || 100, 1), 500);
        offset = Math.max(parseInt(offset) || 0, 0);
        return all('SELECT * FROM trusted_devices WHERE username=$1 ORDER BY trusted DESC, last_seen DESC LIMIT $2 OFFSET $3', [username, limit, offset]);
    }

    async function getAllDevices(limit = 100, offset = 0) {
        limit = Math.min(Math.max(parseInt(limit) || 100, 1), 500);
        offset = Math.max(parseInt(offset) || 0, 0);
        return all('SELECT * FROM trusted_devices ORDER BY trusted DESC, last_seen DESC LIMIT $1 OFFSET $2', [limit, offset]);
    }

    async function countDevices() {
        const row = await get('SELECT COUNT(*)::int AS total FROM trusted_devices');
        return row ? row.total : 0;
    }

    async function countUserDevices(username) {
        const row = await get('SELECT COUNT(*)::int AS total FROM trusted_devices WHERE username=$1', [username]);
        return row ? row.total : 0;
    }

    async function setDeviceTrust(id, trusted) {
        await run('UPDATE trusted_devices SET trusted=$1 WHERE id=$2', [trusted ? 1 : 0, id]);
    }

    async function removeDevice(id) {
        await run('DELETE FROM trusted_devices WHERE id=$1', [id]);
    }

    // ── 2FA (TOTP) ────────────────────────────
    async function getUserById(id) {
        return get('SELECT * FROM users WHERE id = $1', [id]);
    }

    async function save2FASecret(username, secret) {
        await run('UPDATE users SET totp_secret = $1 WHERE username = $2', [secret, username]);
    }

    async function get2FASecret(username) {
        const u = await get('SELECT totp_secret FROM users WHERE username = $1', [username]);
        return u ? u.totp_secret : null;
    }

    async function enable2FA(username) {
        await run('UPDATE users SET totp_enabled = 1 WHERE username = $1', [username]);
    }

    async function disable2FA(username) {
        await run('UPDATE users SET totp_secret = NULL, totp_enabled = 0 WHERE username = $1', [username]);
    }

    async function has2FAEnabled(username) {
        const u = await get('SELECT totp_enabled FROM users WHERE username = $1', [username]);
        return u ? u.totp_enabled === 1 : false;
    }

    // ── WORM - Data Snapshots ──────────────────
    async function createSnapshot({ username, sheetId, dataHash, snapshotJson, sourceFile, rowCount, colCount, checksum, ip, userAgent }) {
        const result = await run(
            `INSERT INTO data_snapshots (username, sheet_id, data_hash, snapshot_json, source_file, row_count, col_count, checksum, ip, user_agent)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
            [username, sheetId||null, dataHash, snapshotJson, sourceFile||null, rowCount||null, colCount||null, checksum||null, ip||null, userAgent||null]
        );
        await logAuditEvent({
            username, action: 'SNAPSHOT_CREATE', success: 1,
            ip: ip||'', userAgent: userAgent||'',
            module: 'DATA', details: JSON.stringify({ snapshotId: result.lastID, sheetId: sheetId||null, rowCount: rowCount||null })
        });
        return { ok: true, id: result.lastID };
    }

    // OPT-6: offset para paginar (antes solo limit)
    async function getSnapshots(username, limit = 20, offset = 0) {
        limit = Math.min(Math.max(parseInt(limit) || 20, 1), 100);
        offset = Math.max(parseInt(offset) || 0, 0);
        if (username) {
            return all('SELECT id, username, sheet_id, data_hash, source_file, row_count, col_count, created_at FROM data_snapshots WHERE username = $1 ORDER BY id DESC LIMIT $2 OFFSET $3', [username, limit, offset]);
        }
        return all('SELECT id, username, sheet_id, data_hash, source_file, row_count, col_count, created_at FROM data_snapshots ORDER BY id DESC LIMIT $1 OFFSET $2', [limit, offset]);
    }

    async function getSnapshotById(id) {
        return get('SELECT * FROM data_snapshots WHERE id = $1', [id]);
    }

    // ── FASE 1 — Borradores de validaciones (PG) ─────────────────
    async function saveValidationDraft({ username, category, entity, data }) {
        return get(
            `INSERT INTO validation_drafts (username, category, entity, data, updated_at)
             VALUES ($1,$2,$3,$4::jsonb,to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'))
             ON CONFLICT (username, category, entity)
             DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
             RETURNING id, username, category, entity, data, updated_at`,
            [username, category, entity, JSON.stringify(data || {})]
        );
    }

    async function getValidationDraft({ username, category, entity }) {
        return get(
            'SELECT id, username, category, entity, data, updated_at FROM validation_drafts WHERE username = $1 AND category = $2 AND entity = $3',
            [username, category, entity]
        );
    }

    // ── FASE 2 — Registro inmutable de protocolos (PG) ───────────
    async function saveValidationProtocol({ category, entity, phase, code, version, filename, sha256, username, details, fileData }) {
        const row = await get(
            `INSERT INTO validation_protocols
                (category, entity, phase, code, version, filename, sha256, username, details, file_data)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
             ON CONFLICT (sha256) DO NOTHING
             RETURNING id, category, entity, phase, code, version, filename, sha256, username, details, created_at`,
            [category, entity, phase, code || null, version || null, filename, sha256, username, JSON.stringify(details || {}), fileData]
        );
        if (row) return Object.assign({}, row, { created: true });
        const existing = await get(
            `SELECT id, category, entity, phase, code, version, filename, sha256, username, details, created_at
             FROM validation_protocols WHERE sha256 = $1`, [sha256]
        );
        if (!existing) return null;
        // Mismo archivo regenerado con el nombre nuevo: el binario y el SHA no
        // cambian, solo se normaliza el nombre visible del registro.
        if (existing.filename !== filename) {
            const renamed = await get(
                `UPDATE validation_protocols
                 SET filename = $2,
                     details = jsonb_set(COALESCE(details, '{}'::jsonb), '{filename}', to_jsonb($2::text))
                 WHERE sha256 = $1
                 RETURNING id, category, entity, phase, code, version, filename, sha256, username, details, created_at`,
                [sha256, filename]
            );
            return Object.assign({}, renamed || existing, {
                created: false, renamed: true, previousFilename: existing.filename,
            });
        }
        return Object.assign({}, existing, { created: false });
    }
    async function listValidationProtocols({ category, entity, phase, limit, offset } = {}) {
        const where = [];
        const params = [];
        const add = (sql, value) => { params.push(value); where.push(sql.replace('?', '$' + params.length)); };
        if (category) add('category=?', category);
        if (entity) add('entity=?', entity);
        if (phase) add('phase=?', phase);
        const lim = Math.max(1, Math.min(100, Number(limit) || 50));
        const off = Math.max(0, Number(offset) || 0);
        params.push(lim); const limPos = '$' + params.length;
        params.push(off); const offPos = '$' + params.length;
        return all(
            `SELECT id, category, entity, phase, code, version, filename, sha256, username, details, created_at
             FROM validation_protocols ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
             ORDER BY id DESC LIMIT ${limPos} OFFSET ${offPos}`, params
        );
    }
    async function countValidationProtocols({ category, entity, phase } = {}) {
        const where = [];
        const params = [];
        const add = (sql, value) => { params.push(value); where.push(sql.replace('?', '$' + params.length)); };
        if (category) add('category=?', category);
        if (entity) add('entity=?', entity);
        if (phase) add('phase=?', phase);
        const row = await get(`SELECT COUNT(*)::int AS total FROM validation_protocols ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`, params);
        return row ? row.total : 0;
    }
    async function getValidationProtocol(id) {
        return get('SELECT * FROM validation_protocols WHERE id = $1', [id]);
    }

    // ── FASE 4 — Ajustes y reportes (PG) ─────────────────────────
    async function getValidationSettings(empresa) {
        const id = _valSettingsKey(empresa);
        const row = await get('SELECT data FROM validation_settings WHERE id = $1', [id]);
        if (!row && empresa !== undefined && empresa !== null) return _valEmpresaDefaults(empresa);
        return _valCompletarPreset(
            Object.assign({}, VALIDATION_SETTINGS_DEFAULT, row && row.data ? row.data : {}),
            empresa
        );
    }
    async function saveValidationSettings(empresa, data) {
        if (data === undefined) { data = empresa; empresa = undefined; }
        const id = _valSettingsKey(empresa);
        const row = await get(
            `INSERT INTO validation_settings (id, data, updated_at)
             VALUES ($2, $1::jsonb, to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'))
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
             RETURNING data`,
            [JSON.stringify(data || {}), id]
        );
        return Object.assign({}, VALIDATION_SETTINGS_DEFAULT, row && row.data ? row.data : {});
    }
    async function getValidationReport() {
        const rows = await all('SELECT category, entity, phase, username, created_at FROM validation_protocols');
        return _valReport(rows);
    }

    // ── FASE 1 — Configuración de despliegue (PG) ────────────────
    async function getDeploymentSettings() {
        const row = await get('SELECT data FROM deployment_settings WHERE id = $1', ['global']);
        return row && row.data ? row.data : {};
    }
    async function saveDeploymentSettings(data) {
        const row = await get(
            `INSERT INTO deployment_settings (id, data, updated_at)
             VALUES ('global', $1::jsonb, to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'))
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
             RETURNING data`,
            [JSON.stringify(data || {})]
        );
        return row && row.data ? row.data : {};
    }

    // ── FASE 1 — Bandeja de firmas (PG) ──────────────────────────
    function _parseSignRow(row) {
        if (!row) return null;
        let sigs = {};
        try { sigs = JSON.parse(row.signatures || '{}'); } catch (e) { sigs = {}; }
        return {
            id: row.id, doc_hash: row.doc_hash, name: row.name, html: row.html,
            signatures: sigs, status: row.status, version: row.version,
            created_by: row.created_by,
            assigned_reviewer: row.assigned_reviewer, assigned_approver: row.assigned_approver,
            rejected_by: row.rejected_by || null, rejected_reason: row.rejected_reason || null,
            rejected_at: row.rejected_at || null,
            reopened_by: row.reopened_by || null, reopened_reason: row.reopened_reason || null,
            reopened_at: row.reopened_at || null,
            sentback_by: row.sentback_by || null, sentback_to: row.sentback_to || null,
            sentback_reason: row.sentback_reason || null, sentback_at: row.sentback_at || null,
            deleted_by: row.deleted_by || null, deleted_reason: row.deleted_reason || null,
            deleted_at: row.deleted_at || null,
            dismissed_by: row.dismissed_by || [],
            created_at: row.created_at, updated_at: row.updated_at,
            next_role: _signNextRole(sigs),
        };
    }

    async function createSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature }) {
        // Segregación de funciones: nadie puede asignarse a sí mismo como
        // revisor/aprobador al publicar (revisor distinto al preparador).
        if (assignedReviewer && assignedReviewer === createdBy) {
            return { error: 'No puedes asignarte a ti mismo como revisor', code: 'self-assignment' };
        }
        if (assignedApprover && assignedApprover === createdBy) {
            return { error: 'No puedes asignarte a ti mismo como aprobador', code: 'self-assignment' };
        }
        const docHash = _signDocHash(html);
        // El creador firma prepared al publicar: su username queda registrado.
        const sigs = { prepared: Object.assign({ signed: true, username: createdBy }, preparedSignature || {}) };
        const status = _signStatusFor(sigs);
        const rows = await all(
            `INSERT INTO report_signatures (doc_hash, name, html, signatures, status, version, created_by, assigned_reviewer, assigned_approver)
             VALUES ($1,$2,$3,$4,$5,1,$6,$7,$8) RETURNING *`,
            [docHash, name, html, JSON.stringify(sigs), status, createdBy, assignedReviewer || null, assignedApprover || null]
        );
        return _parseSignRow(rows[0]);
    }

    async function getSignSession(id) {
        // FIX: parsear la fila (signatures viene TEXT en PG; sin parseo el
        // frontend recibe un string, session.signatures.prepared es undefined
        // y la apertura muestra todo vacío — solo fallaba contra Supabase).
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        return _parseSignRow(row);
    }

    // Metadatos para el polling de la vista de firma. Mismo contrato de
    // autorización que el detalle (created_by / assigned_*), pero SIN `html`:
    // el polling solo compara `version` y así no transfiere el documento
    // completo (~300 KB) cada 30 s desde Supabase.
    async function getSignSessionMeta(id) {
        const row = await get(`SELECT ${SIGN_LIST_COLUMNS} FROM report_signatures WHERE id = $1`, [id]);
        const meta = _parseSignRow(row);
        if (meta) delete meta.html;
        return meta;
    }

    // Reinicio de firma: solo el ÚLTIMO rol firmado, solo quien lo firmó.
    // Override admin ("apertura"): puede reiniciar CUALQUIER rol; si no es
    // el último, invalida en cascada los posteriores (si no, quedaría la
    // incoherencia prohibida: firmas sin su base). Todo auditado.
    async function unsignSessionStep({ id, role, username, userRole, expectedVersion }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'rejected') {
            return { error: 'La sesión fue rechazada', code: 'rejected' };
        }
        // Registro cerrado e inmutable (21 CFR 11): ni el firmante ni el admin
        // pueden reiniciar una sesión completa y verificada.
        if (session.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede reiniciar', code: 'complete' };
        }
        if (session.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        const sigs = session.signatures || {};
        const signedRoles = SIGN_ORDER.filter((r) => sigs[r] && sigs[r].signed);
        const last = signedRoles[signedRoles.length - 1] || null;
        if (!last) return { error: 'No hay firmas que reiniciar', code: 'nothing-signed' };
        const isAdmin = userRole === 'admin';
        let cascaded = [];
        if (role !== last && !isAdmin) {
            return { error: 'Solo se puede reiniciar la última firma ("' + last + '")', code: 'not-last' };
        }
        if (!isAdmin && sigs[role].username !== username) {
            return { error: 'Solo quien firmó puede reiniciar esta firma', code: 'wrong-person' };
        }
        if (session.version !== expectedVersion) {
            return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const fresh = Object.assign({}, sigs);
        delete fresh[role];
        if (isAdmin && role !== last) {
            // Cascada admin: todo lo posterior al rol reiniciado se invalida
            const idx = SIGN_ORDER.indexOf(role);
            SIGN_ORDER.slice(idx + 1).forEach(function(r) {
                if (fresh[r] && fresh[r].signed) cascaded.push(r);
                delete fresh[r];
            });
        }
        const status = _signStatusFor(fresh);
        const updated = await all(
            `UPDATE report_signatures SET signatures = $1, status = $2, version = version + 1,
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $3 AND version = $4 RETURNING *`,
            [JSON.stringify(fresh), status, id, expectedVersion]
        );
        if (!updated.length) {
            return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const out = _parseSignRow(updated[0]);
        if (cascaded.length) out.admin_cascade = cascaded;
        return out;
    }

    // Descartar de MIS pendientes (preferencia de vista por usuario).
    // No afecta a nadie más; el creador la sigue viendo en Mías.
    async function dismissSignSession({ id, username }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        // Lápidas sí se pueden descartar (limpiar el aviso); completas/rechazadas no.
        if (session.status === 'complete' || session.status === 'rejected') {
            return { error: 'La sesión ya no está pendiente', code: 'not-pending' };
        }
        const updated = await all(
            `UPDATE report_signatures SET
             dismissed_by = CASE WHEN COALESCE(dismissed_by, '{}') @> ARRAY[$1::text]
                                 THEN dismissed_by
                                 ELSE COALESCE(dismissed_by, '{}') || $1::text END,
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $2 RETURNING *`,
            [username, id]
        );
        return _parseSignRow(updated[0]);
    }

    async function purgeSignSessions({ retentionDays = 182, rejectedDays = 90, expireOpenDays = 90, dryRun = true, limit = 200, _now } = {}) {
        limit = Math.min(Math.max(parseInt(limit) || 200, 1), 1000);
        const nowMs = _now || Date.now();
        const rows = await all(
            `SELECT id, name, doc_hash, status, created_by, created_at, updated_at
             FROM report_signatures WHERE status IN ('complete','rejected','deleted')
             ORDER BY id ASC LIMIT $1`,
            [limit]
        );
        const targets = _purgeEligible(rows, retentionDays, rejectedDays, nowMs);
        const openRows = await all(
            `SELECT id, name, doc_hash, status, created_by, created_at, updated_at
             FROM report_signatures WHERE status NOT IN ('complete','rejected','deleted')
             ORDER BY id ASC LIMIT $1`,
            [limit]
        );
        const expired = _purgeOpenExpired(openRows, expireOpenDays, nowMs);
        if (dryRun) {
            return {
                dryRun: true, candidates: targets.map(_purgeMeta), count: targets.length,
                expiredCandidates: expired.map(_purgeMeta), expiredCount: expired.length,
            };
        }
        const deleted = [];
        for (const t of targets) {
            await run('DELETE FROM report_signatures WHERE id = $1', [t.id]);
            deleted.push(_purgeMeta(t));
        }
        const expiredDone = [];
        for (const x of expired) {
            const reason = 'Expirada por antigüedad (sin firmar por más de ' + expireOpenDays + ' días)';
            await run(
                `UPDATE report_signatures SET status = 'deleted', version = version + 1,
                 deleted_by = 'system', deleted_reason = $1,
                 deleted_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
                 updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
                 WHERE id = $2`,
                [reason, x.id]
            );
            expiredDone.push(_purgeMeta(x));
        }
        return { dryRun: false, deleted, count: deleted.length, expired: expiredDone, expiredCount: expiredDone.length };
    }

    // Borrado suave (Opción A): solo rechazadas o completas, solo creador o
    // admin, con motivo obligatorio. La fila queda como lápida visible N días
    // en bandeja (aviso al revisor) en vez de desaparecer con un 404 mudo.
    // (La auditoría conserva SIGN_SESSION_REJECT/DELETE como rastro.)
    // Cupo de reportes EN FIRMA por usuario (plan control reportes): sesiones
    // abiertas del creador, la más antigua primero. El endpoint decide cancelar.
    async function signQuotaInfo(username) {
        return all(
            `SELECT id, name, created_at FROM report_signatures
             WHERE created_by = $1 AND status NOT IN ('complete','rejected','deleted')
             ORDER BY id ASC`,
            [username]
        );
    }

    async function deleteSignSession({ id, username, userRole, reason, allowOpen }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'deleted') {
            // Lápida (cancelada): solo admin y con motivo → borrado físico.
            // La auditoría conserva SIGN_SESSION_DELETE como rastro.
            if (userRole !== 'admin') return { error: 'La sesión ya está eliminada', code: 'not-deletable' };
            if (!String(reason || '').trim()) {
                return { error: 'El motivo de eliminación es obligatorio', code: 'reason-required' };
            }
            await run('DELETE FROM report_signatures WHERE id = $1', [id]);
            return Object.assign({}, session, {
                hardDeleted: true,
                deleted_by: username,
                deleted_reason: String(reason).trim().slice(0, 500),
            });
        }
        // allowOpen: cancelación de abiertas por cupo (solo endpoint). Admin: cualquier estado.
        if (!allowOpen && userRole !== 'admin' && session.status !== 'rejected' && session.status !== 'complete') {
            return { error: 'Solo se pueden eliminar sesiones rechazadas o completas', code: 'not-deletable' };
        }
        if (userRole !== 'admin' && session.created_by !== username) {
            return { error: 'Solo el creador o un admin', code: 'forbidden' };
        }
        if (!String(reason || '').trim()) {
            return { error: 'El motivo de eliminación es obligatorio', code: 'reason-required' };
        }
        const updated = await all(
            `UPDATE report_signatures SET status = 'deleted', version = version + 1,
             deleted_by = $1, deleted_reason = $2, deleted_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $3 RETURNING *`,
            [username, String(reason).trim().slice(0, 500), id]
        );
        return _parseSignRow(updated[0]);
    }

    // Opción A — re-revisión: aviso de borrado visible N días en bandeja.
    const AVISO_BORRADO_DIAS = 7;

    // Opción A — re-revisión: reabrir una sesión rechazada para corregir y
    // volver a firmar. Conserva las firmas existentes y el rechazo como
    // historia (rejected_* queda + reopened_* nuevo). Todo auditado.
    async function reopenSignSession({ id, username, userRole, reason, expectedVersion }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede reabrir', code: 'complete' };
        }
        if (session.status !== 'rejected') {
            return { error: 'Solo se pueden reabrir sesiones rechazadas', code: 'not-rejected' };
        }
        const involved = userRole === 'admin' || session.created_by === username ||
            session.assigned_reviewer === username || session.assigned_approver === username;
        if (!involved) return { error: 'No autorizado', code: 'forbidden' };
        if (!String(reason || '').trim()) {
            return { error: 'El motivo de reapertura es obligatorio', code: 'reason-required' };
        }
        if (session.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const updated = await all(
            `UPDATE report_signatures SET status = $1, version = version + 1,
             reopened_by = $2, reopened_reason = $3, reopened_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $4 AND version = $5 RETURNING *`,
            [_signStatusFor(session.signatures), username, String(reason).trim().slice(0, 500), id, expectedVersion]
        );
        if (!updated.length) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        return _parseSignRow(updated[0]);
    }

    // Opción A — devolución al rol anterior: quien firmó un rol posterior (o
    // admin) devuelve a `toRole` con comentario; se invalidan `toRole` y
    // posteriores (reinicio desde ese punto). Todo auditado.
    async function sendbackSignSession({ id, toRole, username, userRole, reason, expectedVersion }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede devolver', code: 'complete' };
        }
        if (session.status === 'rejected' || session.status === 'deleted') {
            return { error: 'La sesión no está en revisión', code: 'not-pending' };
        }
        const sigs = session.signatures || {};
        const idx = SIGN_ORDER.indexOf(toRole);
        const perm = _sendbackEligible(session, toRole, { username, role: userRole });
        if (perm.error) return perm;
        if (!String(reason || '').trim()) {
            return { error: 'El comentario de devolución es obligatorio', code: 'reason-required' };
        }
        if (session.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const invalidated = SIGN_ORDER.slice(idx).filter((r) => sigs[r] && sigs[r].signed);
        const fresh = Object.assign({}, sigs);
        SIGN_ORDER.slice(idx).forEach((r) => { delete fresh[r]; });
        const updated = await all(
            `UPDATE report_signatures SET signatures = $1, status = $2, version = version + 1,
             sentback_by = $3, sentback_to = $4, sentback_reason = $5, sentback_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS'),
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $6 AND version = $7 RETURNING *`,
            [JSON.stringify(fresh), _signStatusFor(fresh), username, toRole, String(reason).trim().slice(0, 500), id, expectedVersion]
        );
        if (!updated.length) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const out = _parseSignRow(updated[0]);
        out.invalidated = invalidated;
        return out;
    }

    // Opción A — enmienda de contenido: solo el creador (o admin), solo en
    // pending/partial (una rechazada se reabre primero). Renueva prepared del
    // creador e invalida reviewed/approved. Auditado con hash antes/después.
    async function amendSignSession({ id, html, username, userRole, expectedVersion }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede enmendar', code: 'complete' };
        }
        if (session.status === 'rejected' || session.status === 'deleted') {
            return { error: 'La sesión no admite enmiendas en su estado', code: 'not-pending' };
        }
        const isAdmin = userRole === 'admin';
        if (!isAdmin && session.created_by !== username) {
            return { error: 'Solo el creador puede enmendar el contenido', code: 'forbidden' };
        }
        if (!String(html || '').trim()) {
            return { error: 'Contenido vacío', code: 'empty-html' };
        }
        if (session.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const prev = session.signatures.prepared || {};
        const fresh = {
            prepared: Object.assign({}, prev, {
                signed: true, username: session.created_by,
                signed_at: new Date().toISOString(), amended: true,
            }),
        };
        const updated = await all(
            `UPDATE report_signatures SET html = $1, doc_hash = $2, signatures = $3, status = $4, version = version + 1,
             updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $5 AND version = $6 RETURNING *`,
            [String(html), _signDocHash(html), JSON.stringify(fresh), _signStatusFor(fresh), id, expectedVersion]
        );
        if (!updated.length) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const out = _parseSignRow(updated[0]);
        out.prev_hash = session.doc_hash;
        return out;
    }

    // Rechazo: solo creador, asignados o admin; nunca sobre completa.
    // No borra: marca rejected (auditable) y sale de pendientes.
    async function rejectSignSession({ id, username, userRole, reason }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'complete') {
            return { error: 'La sesión ya está completa', code: 'complete' };
        }
        if (session.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        if (session.status === 'rejected') {
            return { error: 'La sesión ya fue rechazada', code: 'already-rejected' };
        }
        const involved = userRole === 'admin' || session.created_by === username ||
            session.assigned_reviewer === username || session.assigned_approver === username;
        if (!involved) return { error: 'No autorizado', code: 'forbidden' };
        const updated = await all(
            `UPDATE report_signatures SET status = 'rejected', version = version + 1,
             rejected_by = $1, rejected_reason = $2, rejected_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
             WHERE id = $3 RETURNING *`,
            [username, (reason || '').trim().slice(0, 500) || null, id]
        );
        return _parseSignRow(updated[0]);
    }

    // FASE 3 — importar un .html cargado a mano. Guards: el archivo no
    // puede traer reviewed/approved (no verificables en servidor) y el
    // prepared incrustado debe coincidir con quien publica (verificado).
    // embedded = extractEmbeddedSignatures(html) calculado en servidor.
    async function importSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature, embedded }) {
        const emb = embedded || {};
        if ((emb.reviewed && emb.reviewed.signed) || (emb.approved && emb.approved.signed)) {
            return { error: 'El archivo ya trae firmas de revisión/aprobación no verificables; reinícialas o publícalo como respaldo', code: 'advanced-signatures' };
        }
        const verifiedName = String((preparedSignature && preparedSignature.nombre) || '').trim().toLowerCase();
        const embeddedName = String((emb.prepared && emb.prepared.name) || '').trim().toLowerCase();
        if (emb.prepared && emb.prepared.signed && embeddedName !== verifiedName) {
            return { error: 'El elaborador del archivo no coincide con tu identidad verificada', code: 'preparer-mismatch' };
        }
        return createSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature });
    }

    async function listSignSessions({ scope, username, limit = 50, offset = 0 }) {
        limit = Math.min(Math.max(parseInt(limit) || 50, 1), 200);
        offset = Math.max(parseInt(offset) || 0, 0);
        let rows;
        if (scope === 'all') {
            // Vista admin "Todas": historial completo sin filtros de elegibilidad.
            rows = await all(
                `SELECT ${SIGN_LIST_COLUMNS} FROM report_signatures ORDER BY id DESC LIMIT $1 OFFSET $2`,
                [limit, offset]
            );
        } else if (scope === 'mine') {
            rows = await all(
                `SELECT ${SIGN_LIST_COLUMNS} FROM report_signatures WHERE created_by = $1 ORDER BY id DESC LIMIT $2 OFFSET $3`,
                [username, limit, offset]
            );
        } else {
            // pending: ni completas ni rechazadas ni descartadas por mí;
            // el filtro fino (asignado/elegible) lo hace el endpoint con el rol.
            // Opción A: las lápidas recientes (N días) siguen visibles para los
            // involucrados como aviso (quién la eliminó y por qué).
            rows = await all(
                `SELECT ${SIGN_LIST_COLUMNS} FROM report_signatures
                 WHERE (status NOT IN ('complete','rejected','deleted')
                        AND NOT (COALESCE(dismissed_by, '{}') @> ARRAY[$1::text]))
                    OR (status = 'deleted'
                        AND deleted_at > to_char(now() - interval '7 days','YYYY-MM-DD"T"HH24:MI:SS')
                        AND (created_by = $1 OR assigned_reviewer = $1 OR assigned_approver = $1)
                        AND NOT (COALESCE(dismissed_by, '{}') @> ARRAY[$1::text]))
                 ORDER BY id DESC LIMIT $2 OFFSET $3`,
                [username || '', limit, offset]
            );
        }
        return rows.map(_parseSignRow);
    }

    // Conteo para el badge. all/mine los resuelve SQL (antes se contaba
    // sessions.length y quedaba topado al limit). pending requiere la
    // elegibilidad por rol, que es JS: el endpoint lo cuenta con filas ligeras.
    async function countSignSessions({ scope, username }) {
        if (scope === 'all') {
            const row = await get('SELECT COUNT(*)::int AS total FROM report_signatures');
            return row ? row.total : 0;
        }
        if (scope === 'mine') {
            const row = await get('SELECT COUNT(*)::int AS total FROM report_signatures WHERE created_by = $1', [username || '']);
            return row ? row.total : 0;
        }
        return null;
    }

    // Aplica una firma con concurrencia optimista (version). Retorna la
    // sesión actualizada o un objeto { error, code }. newAssignee reasigna
    // el siguiente rol (el revisor puede fijar/cambiar el aprobador).
    async function signSessionStep({ id, role, username, userRole, signature, expectedVersion, newAssignee }) {
        const row = await get('SELECT * FROM report_signatures WHERE id = $1', [id]);
        if (!row) return { error: 'Sesión no encontrada', code: 'not-found' };
        const session = _parseSignRow(row);
        if (session.status === 'rejected') {
            return { error: 'La sesión fue rechazada', code: 'rejected' };
        }
        if (session.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        if (session.version !== expectedVersion) {
            return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        const elig = _signEligibility(
            { signatures: session.signatures, assigned_reviewer: session.assigned_reviewer, assigned_approver: session.assigned_approver },
            role, { username, role: userRole }
        );
        if (!elig.error) {
            const sigs = Object.assign({}, session.signatures);
            sigs[role] = Object.assign({ signed: true, username, signed_at: new Date().toISOString() }, signature || {});
            let assigneeR = session.assigned_reviewer, assigneeA = session.assigned_approver;
            if (newAssignee !== undefined && newAssignee !== null && newAssignee !== '') {
                if (role === 'prepared') assigneeR = newAssignee;
                else assigneeA = newAssignee;
            }
            const status = _signStatusFor(sigs);
            const updated = await all(
                `UPDATE report_signatures SET signatures = $1, status = $2, version = version + 1,
                 assigned_reviewer = $3, assigned_approver = $4, updated_at = to_char(now(),'YYYY-MM-DD"T"HH24:MI:SS')
                 WHERE id = $5 AND version = $6 RETURNING *`,
                [JSON.stringify(sigs), status, assigneeR, assigneeA, id, expectedVersion]
            );
            if (!updated.length) {
                return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
            }
            return _parseSignRow(updated[0]);
        }
        return elig;
    }

    // ── WebAuthn / passkeys ────────────────────
    async function saveWebAuthnChallenge(username, challenge, type, ttlSeconds = 300) {
        const expires = new Date(Date.now() + ttlSeconds * 1000).toISOString();
        await run('INSERT INTO webauthn_challenges (username, challenge, type, expires_at) VALUES ($1,$2,$3,$4)',
            [username, challenge, type, expires]);
    }
    async function consumeWebAuthnChallenge(username, type) {
        const now = new Date().toISOString();
        // UPDATE atómico: dos peticiones concurrentes no pueden consumir el
        // mismo challenge (la segunda no encuentra fila y devuelve null).
        const row = await get(
            `UPDATE webauthn_challenges SET used_at=$1
             WHERE id = (
                 SELECT id FROM webauthn_challenges
                 WHERE username=$2 AND type=$3 AND used_at IS NULL AND expires_at > $1
                 ORDER BY id DESC LIMIT 1
                 FOR UPDATE SKIP LOCKED
             )
             RETURNING challenge`, [now, username, type]);
        return row ? row.challenge : null;
    }
    async function getWebAuthnCredentials(username) {
        return all('SELECT id, username, credential_id, public_key, counter, transports, device_name, created_at, last_used_at FROM webauthn_credentials WHERE username=$1 ORDER BY id DESC', [username]);
    }
    async function getWebAuthnCredential(credentialId) {
        return get('SELECT * FROM webauthn_credentials WHERE credential_id=$1', [credentialId]);
    }
    async function addWebAuthnCredential({ username, credentialId, publicKey, counter = 0, transports = null, deviceName = null }) {
        const row = await get(
            `INSERT INTO webauthn_credentials (username, credential_id, public_key, counter, transports, device_name)
             VALUES ($1,$2,$3,$4,$5,$6)
             ON CONFLICT (credential_id) DO UPDATE SET public_key=EXCLUDED.public_key, counter=EXCLUDED.counter, device_name=EXCLUDED.device_name
             RETURNING id`, [username, credentialId, publicKey, counter, transports, deviceName]);
        return row ? row.id : null;
    }
    async function updateWebAuthnCounter(credentialId, counter) {
        await run('UPDATE webauthn_credentials SET counter=$1, last_used_at=$2 WHERE credential_id=$3',
            [counter, new Date().toISOString(), credentialId]);
    }
    async function removeWebAuthnCredential(username, credentialId) {
        await run('DELETE FROM webauthn_credentials WHERE username=$1 AND credential_id=$2', [username, credentialId]);
    }

    return { run, get, all, initDatabase, createInitialAdmin, getUserByUsername, getUserBySignatureCode, isSignatureCodeTaken, getUserById, createUser, updateLastLogin, getAllUsers, getUsersList, countUsers, toggleUserActive, changePassword, setPasswordTemp, updateUserProfile, updateUserProfileById, changeRole, logAccess, logAuditEvent, getAuditLog, countAuditLog, getAuditStats, verifyAuditChain, blacklistToken, isTokenBlacklisted, cleanExpiredBlacklist, registerDevice, isDeviceTrusted, getUserDevices, getAllDevices, countDevices, countUserDevices, setDeviceTrust, removeDevice, save2FASecret, get2FASecret, enable2FA, disable2FA, has2FAEnabled, saveWebAuthnChallenge, consumeWebAuthnChallenge, getWebAuthnCredentials, getWebAuthnCredential, addWebAuthnCredential, updateWebAuthnCounter, removeWebAuthnCredential, createSnapshot, getSnapshots, getSnapshotById, saveValidationDraft, getValidationDraft, saveValidationProtocol, listValidationProtocols, countValidationProtocols, getValidationProtocol, getValidationSettings, saveValidationSettings, getValidationReport, getDeploymentSettings, saveDeploymentSettings, createSignSession, getSignSession, getSignSessionMeta, listSignSessions, countSignSessions, signQuotaInfo, signSessionStep, importSignSession, rejectSignSession, reopenSignSession, sendbackSignSession, amendSignSession, deleteSignSession, unsignSessionStep, dismissSignSession, purgeSignSessions };}

// ───── Local JSON store ─────
function buildLocalStore() {
    // DB_FILE permite aislar el store en tests (store temporal por archivo)
    // sin tocar backend/data.json. En dev/prod sigue siendo data.json.
    const DATA_FILE = process.env.DB_FILE
        ? path.resolve(process.env.DB_FILE)
        : path.join(__dirname, 'data.json');
    try { fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true }); } catch { /* best effort */ }
    let state = { users: [], audit_log: [], nextUserId: 1, nextAuditId: 1 };

    function load() {
        try { state = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
        catch { save(); }
    }
    function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8'); }
    load();
    if (!state.webauthn_credentials) state.webauthn_credentials = [];
    if (!state.webauthn_challenges) state.webauthn_challenges = [];
    let _empresaBackfill = false;
    state.users.forEach(function (u) {
        if (!u.empresa) { u.empresa = 'general'; _empresaBackfill = true; }
    });
    if (_empresaBackfill) save();

    const run = async () => { throw new Error('raw SQL no soportado en modo local'); };
    const get = async () => { throw new Error('raw SQL no soportado en modo local'); };
    const all = async () => { throw new Error('raw SQL no soportado en modo local'); };

    async function initDatabase() {
        if (!state.users.length) console.log('✅ Store local listo');
        await _migrateAuditHashes();
    }

    function _migrateAuditHashes() {
        const rows = state.audit_log.filter(r => !r.row_hash).sort((a, b) => a.id - b.id);
        if (!rows.length) return;
        console.log(`🔗 Migrando ${rows.length} registros de auditoría sin hash (local)...`);
        let expectedHash = null;
        for (const row of rows) {
            const data = {
                username: row.username,
                action: row.action,
                success: row.success,
                ip: row.ip,
                userAgent: row.user_agent,
                module: row.module,
                details: row.details,
                durationMs: row.duration_ms,
                timestamp: row.timestamp,
            };
            const computedHash = _computeRowHash(expectedHash, data);
            row.prev_hash = expectedHash;
            row.row_hash = computedHash;
            expectedHash = computedHash;
        }
        save();
        console.log(`✅ ${rows.length} registros migrados (local). Último hash: ${expectedHash}`);
    }

    async function createInitialAdmin() {
        const username = process.env.ADMIN_USERNAME || 'admin';
        if (state.users.find(u => u.username === username)) return;
        const adminPass = process.env.ADMIN_PASSWORD;
        if (!adminPass) {
            console.error('❌ ADMIN_PASSWORD environment variable is required for initial admin creation');
            process.exit(1);
        }
        const hash = await bcrypt.hash(adminPass, 12);
        state.users.push({
            id: state.nextUserId++, username, password: hash, role: 'admin', active: 1,
            created_by: 'system', created_at: new Date().toISOString(),
            last_login: null, login_count: 0, nombre: null, apellido: null,
            email: username, telefono: null, avatar: null, updated_at: null,
            password_temp: 0, signature_code: null, signature: null, cargo: null,
            last_ip_masked: null, empresa: normalizeEmpresa(process.env.ADMIN_EMPRESA) || 'general',
        });
        save();
        console.log(`✅ Admin local creado: ${username}`);
    }

    function findUser(username) { return state.users.find(u => u.username === username && u.active === 1) || null; }
    function findById(id) { return state.users.find(u => u.id === Number(id)) || null; }

    async function getUserByUsername(username) { return findUser(username); }
    async function getUserBySignatureCode(code) { return state.users.find(u => u.signature_code === code && u.active === 1) || null; }

    // LOTE E: mirror local
    async function isSignatureCodeTaken(signatureCode, excludeUsername) {
        if (!signatureCode || !String(signatureCode).trim()) return false;
        const code = String(signatureCode).trim();
        return state.users.some(function(u) { return u.signature_code === code && u.username !== excludeUsername; });
    }

    async function createUser({ username, password, role = 'user', nombre, apellido, email, telefono, signatureCode, signature, cargo, empresa, createdBy, passwordTemp }) {
        if (state.users.find(u => u.username === username)) return { ok: false, error: 'El usuario ya existe' };
        const hash = await bcrypt.hash(password, 12);
        const empresaKey = normalizeEmpresa(empresa) || 'general';
        const user = {
            id: state.nextUserId++, username, password: hash, role, active: 1,
            created_by: createdBy || 'system', created_at: new Date().toISOString(),
            last_login: null, login_count: 0, nombre: nombre||null, apellido: apellido||null,
            email: email||username, telefono: telefono||null, avatar: null, updated_at: null,
            password_temp: passwordTemp ? 1 : 0, signature_code: signatureCode||null, signature: signature||null, cargo: cargo||null,
            last_ip_masked: null, empresa: empresaKey,
        };
        state.users.push(user); save();
        return { ok: true, id: user.id, empresa: empresaKey };
    }

    async function updateLastLogin(username, maskedIp) {
        const u = findUser(username);
        if (!u) return;
        u.last_login = new Date().toISOString();
        u.login_count = (u.login_count || 0) + 1;
        if (maskedIp) u.last_ip_masked = maskedIp;
        save();
    }

    async function getAllUsers(limit = 50, offset = 0) { return state.users.map(({ password, ...u }) => u).slice(offset, offset + limit); }

    // FASE 2 — mirror local (sin password, totp_secret ni signature_code)
    async function getUsersList() {
        return state.users
            .filter(function(u) { return u.active === 1; })
            .map(function(u) { return { username: u.username, nombre: u.nombre, apellido: u.apellido, cargo: u.cargo, role: u.role, empresa: u.empresa || 'general' }; })
            .sort(function(a, b) { return a.username < b.username ? -1 : 1; });
    }
    async function countUsers() { return state.users.length; }
    async function toggleUserActive(id, active) { const u = findById(id); if (u) { u.active = active; save(); } }

    async function changePassword(username, newPassword) {
        const u = findUser(username);
        if (!u) return;
        u.password = await bcrypt.hash(newPassword, 12);
        u.password_temp = 0;
        save();
    }

    async function setPasswordTemp(username, value) { const u = findUser(username); if (u) { u.password_temp = value ? 1 : 0; save(); } }

    // FIX borrado colateral (mirror PG): solo campos provistos (undefined = conservar).
    async function updateUserProfile(username, { nombre, apellido, email, telefono, cargo, signatureCode, signature }) {
        const u = findUser(username);
        if (!u) return;
        const patch = { updated_at: new Date().toISOString() };
        if (nombre !== undefined) patch.nombre = nombre;
        if (apellido !== undefined) patch.apellido = apellido;
        if (email !== undefined) patch.email = email;
        if (telefono !== undefined) patch.telefono = telefono;
        if (cargo !== undefined) patch.cargo = cargo || null;
        if (signatureCode !== undefined) patch.signature_code = signatureCode || null;
        if (signature !== undefined) patch.signature = signature || null;
        Object.assign(u, patch);
        save();
    }

    async function updateUserProfileById(id, { nombre, apellido, email, telefono, cargo, signatureCode, signature, empresa }) {
        const u = findById(id);
        if (!u) return;
        const patch = { updated_at: new Date().toISOString() };
        if (nombre !== undefined) patch.nombre = nombre;
        if (apellido !== undefined) patch.apellido = apellido;
        if (email !== undefined) patch.email = email;
        if (telefono !== undefined) patch.telefono = telefono;
        if (cargo !== undefined) patch.cargo = cargo || null;
        if (signatureCode !== undefined) patch.signature_code = signatureCode || null;
        if (signature !== undefined) patch.signature = signature || null;
        if (empresa !== undefined) patch.empresa = normalizeEmpresa(empresa) || 'general';
        Object.assign(u, patch);
        save();
    }

    async function changeRole(id, role) { const u = findById(id); if (u) { u.role = role; save(); } }

    function _computeRowHash(prevHash, data) {
        const h = crypto.createHash('sha256');
        h.update(prevHash || '');
        h.update(data.username || '');
        h.update(data.action || '');
        h.update(String(data.success ?? 1));
        h.update(data.ip || '');
        h.update(data.userAgent || '');
        h.update(data.module || '');
        h.update(data.details || '');
        h.update(String(data.durationMs ?? ''));
        h.update(data.timestamp || '');
        return h.digest('hex');
    }

    function _getLastRowHash() {
        const last = state.audit_log[state.audit_log.length - 1];
        return last ? last.row_hash : null;
    }

    // Mutex de la cadena para el store local (mono-proceso).
    let _auditChain = Promise.resolve();
    function _serializedAudit(fn) {
        const p = _auditChain.then(fn, fn);
        _auditChain = p.then(() => {}, () => {});
        return p;
    }

    async function logAccess(args) {
        return _serializedAudit(async () => {
            const { username, action, success, ip, userAgent } = args;
            const prevHash = _getLastRowHash();
            const timestamp = new Date().toISOString();
            // FASE 4 — mirror PG: normalizar success antes de hashear.
            const ok = success ? 1 : 0;
            const data = { username, action, success: ok, ip, userAgent, module: 'LOGIN', details: '', durationMs: '', timestamp };
            const rowHash = _computeRowHash(prevHash, data);
            state.audit_log.push({ id: state.nextAuditId++, username, action, success: ok, ip, user_agent: userAgent, module: 'LOGIN', details: null, duration_ms: null, timestamp, prev_hash: prevHash, row_hash: rowHash });
            save();
        });
    }

    async function logAuditEvent(args) {
        return _serializedAudit(async () => {
            const { username, action, success, ip, userAgent, module, details, durationMs } = args;
            const prevHash = _getLastRowHash();
            const timestamp = new Date().toISOString();
            // details puede llegar como objeto (recomendado) o como string ya
            // serializado por el caller. Serializar solo objetos evita la doble
            // codificación que dejaba la auditoría como JSON escapado ilegible.
            const detailsJson = details == null || details === ''
                ? null
                : (typeof details === 'string' ? details : JSON.stringify(details));
            const ok = success !== false ? 1 : 0;
            const data = { username, action, success: ok, ip, userAgent, module: module||'', details: detailsJson||'', durationMs: durationMs||'', timestamp };
            const rowHash = _computeRowHash(prevHash, data);
            state.audit_log.push({ id: state.nextAuditId++, username, action, success: ok, ip, user_agent: userAgent, module: module||null, details: detailsJson, duration_ms: durationMs||null, timestamp, prev_hash: prevHash, row_hash: rowHash });
            save();
        });
    }

    // ── Consulta con filtros (paridad con PG) ──
    function _auditFrom(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) + 'T00:00:00.000Z' : String(v); }
    function _auditTo(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) + 'T23:59:59.999Z' : String(v); }
    function _auditFiltered(filters) {
        const f = filters || {};
        const from = f.from ? _auditFrom(f.from) : null;
        const to = f.to ? _auditTo(f.to) : null;
        const success = (f.success !== undefined && f.success !== null && f.success !== '') ? (Number(f.success) ? 1 : 0) : null;
        const modAliases = f.module
            ? (String(f.module) === 'FIRMAS' ? ['FIRMAS', 'FIRMA']
                : String(f.module) === 'REPORTES' ? ['REPORTES', 'REPORTE']
                : [String(f.module)])
            : null;
        return state.audit_log.filter(function (l) {
            if (modAliases && modAliases.indexOf(String(l.module || 'SYSTEM')) === -1) return false;
            if (f.action && String(l.action || '').toLowerCase().indexOf(String(f.action).toLowerCase()) === -1) return false;
            if (f.username && String(l.username || '').toLowerCase().indexOf(String(f.username).toLowerCase()) === -1) return false;
            if (from && String(l.timestamp || '') < from) return false;
            if (to && String(l.timestamp || '') > to) return false;
            if (success !== null && Number(l.success) !== success) return false;
            return true;
        });
    }

    // OPT-6: offset (el endpoint ya enviaba offset y el store local lo ignoraba)
    async function getAuditLog(limit = 100, offset = 0, filters = {}) {
        limit = Math.min(Math.max(parseInt(limit) || 100, 1), 500);
        offset = Math.max(parseInt(offset) || 0, 0);
        return _auditFiltered(filters).slice().reverse().slice(offset, offset + limit);
    }

    async function countAuditLog(filters = {}) {
        return _auditFiltered(filters).length;
    }

    async function getAuditStats(tzOffset = 0) {
        const off = Math.max(-840, Math.min(840, parseInt(tzOffset) || 0));
        const dayOf = function (value) {
            const raw = String(value || '');
            if (!off) return raw.slice(0, 10);
            const d = new Date(raw.endsWith('Z') ? raw : raw + 'Z');
            if (isNaN(d.getTime())) return '';
            return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
        };
        const now = new Date();
        const today = dayOf(now.toISOString());
        const last7 = dayOf(new Date(now.getTime() - 6 * 86400000).toISOString());
        const byModule = {};
        const byDay = {};
        let total = 0, failures = 0, todayCount = 0, weekCount = 0;
        state.audit_log.forEach(function (l) {
            total++;
            if (Number(l.success) === 0) failures++;
            const day = dayOf(l.timestamp);
            if (day === today) todayCount++;
            if (day >= last7) {
                weekCount++;
                byDay[day] = (byDay[day] || 0) + 1;
            }
            let m = l.module || 'SYSTEM';
            if (m === 'FIRMA') m = 'FIRMAS';
            else if (m === 'REPORTE') m = 'REPORTES';
            byModule[m] = (byModule[m] || 0) + 1;
        });
        return {
            total: total,
            failures: failures,
            today: todayCount,
            week: weekCount,
            byModule: Object.keys(byModule).map(function (m) { return { module: m, n: byModule[m] }; })
                .sort(function (a, b) { return b.n - a.n; }),
            byDay: Object.keys(byDay).sort().map(function (d) { return { date: d, n: byDay[d] }; }),
        };
    }

    // OPT-6: mirror de la impl PG — ventana con eslabón ancla
    async function verifyAuditChain(options = {}) {
        const tail = Math.min(Math.max(parseInt(options.tail) || 0, 0), 5000);
        const sorted = [...state.audit_log].sort((a, b) => a.id - b.id);
        const total = sorted.length;
        let rows, expectedHash = null;
        if (tail > 0) {
            const raw = sorted.slice(-(tail + 1));
            if (raw.length > tail) {
                expectedHash = raw[0].row_hash; // ancla: hash real del predecesor
                rows = raw.slice(1);
            } else {
                rows = raw; // cubre desde el génesis
                expectedHash = null;
            }
        } else {
            rows = sorted;
            expectedHash = null;
        }
        let checked = 0;
        for (const row of rows) {
            const data = {
                username: row.username,
                action: row.action,
                success: row.success,
                ip: row.ip,
                userAgent: row.user_agent,
                module: row.module,
                details: row.details,
                durationMs: row.duration_ms,
                timestamp: row.timestamp,
            };
            const computedHash = _computeRowHash(expectedHash, data);
            if (computedHash !== row.row_hash) {
                return { valid: false, checked, brokenAt: row.id, reason: 'row_hash mismatch' };
            }
            if (row.prev_hash !== expectedHash) {
                return { valid: false, checked, brokenAt: row.id, reason: 'prev_hash mismatch' };
            }
            expectedHash = computedHash;
            checked++;
        }
        const out = { valid: true, checked, lastHash: expectedHash };
        if (tail > 0) { out.partial = true; out.total = total; out.anchored = true; }
        return out;
    }

    async function blacklistToken(token) {
        if (!token) return;
        const h = hashToken(token);
        if (!state.token_blacklist) state.token_blacklist = [];
        if (!state.token_blacklist.find(e => e.token_hash === h)) {
            state.token_blacklist.push({ token_hash: h, created_at: new Date().toISOString() });
            save();
        }
    }

    async function isTokenBlacklisted(token) {
        if (!token) return false;
        const h = hashToken(token);
        return (state.token_blacklist || []).some(e => e.token_hash === h);
    }

    async function cleanExpiredBlacklist() {
        if (!state.token_blacklist) return;
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        state.token_blacklist = state.token_blacklist.filter(e => new Date(e.created_at).getTime() > cutoff);
        save();
    }

    // ── Device Checks (§ 11.10(h)) ─────────
    if (!state.trusted_devices) state.trusted_devices = [];

    async function registerDevice(username, fingerprintHash, info) {
        var now = new Date().toISOString();
        var existing = state.trusted_devices.find(function(d) { return d.username === username && d.fingerprint_hash === fingerprintHash; });
        if (existing) {
            existing.last_seen = now;
            if (!existing.device_name && info.device_name) existing.device_name = info.device_name;
            if (!existing.browser && info.browser) existing.browser = info.browser;
            if (!existing.os && info.os) existing.os = info.os;
            if (!existing.screen_res && info.screen_res) existing.screen_res = info.screen_res;
            if (!existing.timezone && info.timezone) existing.timezone = info.timezone;
        } else {
            state.trusted_devices.push({
                id: state.trusted_devices.length + 1,
                username: username,
                fingerprint_hash: fingerprintHash,
                device_name: info.device_name || null,
                browser: info.browser || null,
                os: info.os || null,
                screen_res: info.screen_res || null,
                timezone: info.timezone || null,
                trusted: 0,
                last_seen: now,
                created_at: now,
            });
        }
        save();
    }

    async function isDeviceTrusted(username, fingerprintHash) {
        var d = state.trusted_devices.find(function(d) { return d.username === username && d.fingerprint_hash === fingerprintHash; });
        return d ? d.trusted === 1 : false;
    }

    // OPT-6: paginación mirror de la impl PG
    function _pageDevices(list, limit, offset) {
        limit = Math.min(Math.max(parseInt(limit) || 100, 1), 500);
        offset = Math.max(parseInt(offset) || 0, 0);
        return list
            .sort(function(a, b) { return (b.trusted - a.trusted) || (new Date(b.last_seen) - new Date(a.last_seen)); })
            .slice(offset, offset + limit);
    }

    async function getUserDevices(username, limit = 100, offset = 0) {
        return _pageDevices(state.trusted_devices.filter(function(d) { return d.username === username; }), limit, offset);
    }

    async function getAllDevices(limit = 100, offset = 0) {
        return _pageDevices(state.trusted_devices.slice(), limit, offset);
    }

    async function countDevices() { return state.trusted_devices.length; }

    async function countUserDevices(username) {
        return state.trusted_devices.filter(function(d) { return d.username === username; }).length;
    }

    async function setDeviceTrust(id, trusted) {
        var d = state.trusted_devices.find(function(d) { return d.id === id; });
        if (d) { d.trusted = trusted ? 1 : 0; save(); }
    }

    async function removeDevice(id) {
        state.trusted_devices = state.trusted_devices.filter(function(d) { return d.id !== id; });
        save();
    }

    // ── 2FA (TOTP) ────────────────────────────
    async function getUserById(id) { return state.users.find(function(u) { return u.id === id; }) || null; }

    async function save2FASecret(username, secret) {
        var u = findUser(username);
        if (u) { u.totp_secret = secret; save(); }
    }

    async function get2FASecret(username) {
        var u = findUser(username);
        return u ? u.totp_secret : null;
    }

    async function enable2FA(username) {
        var u = findUser(username);
        if (u) { u.totp_enabled = 1; save(); }
    }

    async function disable2FA(username) {
        var u = findUser(username);
        if (u) { u.totp_secret = null; u.totp_enabled = 0; save(); }
    }

    async function has2FAEnabled(username) {
        var u = findUser(username);
        return u ? u.totp_enabled === 1 : false;
    }

    // ── WebAuthn / passkeys (mirror local) ─────
    async function saveWebAuthnChallenge(username, challenge, type, ttlSeconds) {
        var now = Date.now();
        state.webauthn_challenges.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            username: username, challenge: challenge, type: type,
            expires_at: new Date(now + (ttlSeconds || 300) * 1000).toISOString(),
            used_at: null, created_at: new Date(now).toISOString(),
        });
        save();
    }
    async function consumeWebAuthnChallenge(username, type) {
        var now = new Date().toISOString();
        var row = state.webauthn_challenges
            .filter(function(c) { return c.username === username && c.type === type && !c.used_at && c.expires_at > now; })
            .sort(function(a, b) { return b.id - a.id; })[0];
        if (!row) return null;
        row.used_at = now;
        save();
        return row.challenge;
    }
    async function getWebAuthnCredentials(username) {
        return state.webauthn_credentials.filter(function(c) { return c.username === username; });
    }
    async function getWebAuthnCredential(credentialId) {
        return state.webauthn_credentials.find(function(c) { return c.credential_id === credentialId; }) || null;
    }
    async function addWebAuthnCredential(cred) {
        var existing = state.webauthn_credentials.find(function(c) { return c.credential_id === cred.credentialId; });
        if (existing) {
            existing.public_key = cred.publicKey;
            existing.counter = cred.counter || 0;
            existing.device_name = cred.deviceName || existing.device_name;
        } else {
            state.webauthn_credentials.push({
                id: Date.now() + Math.floor(Math.random() * 1000),
                username: cred.username, credential_id: cred.credentialId,
                public_key: cred.publicKey, counter: cred.counter || 0,
                transports: cred.transports || null, device_name: cred.deviceName || null,
                created_at: new Date().toISOString(), last_used_at: null,
            });
        }
        save();
    }
    async function updateWebAuthnCounter(credentialId, counter) {
        var c = state.webauthn_credentials.find(function(x) { return x.credential_id === credentialId; });
        if (c) { c.counter = counter; c.last_used_at = new Date().toISOString(); save(); }
    }
    async function removeWebAuthnCredential(username, credentialId) {
        state.webauthn_credentials = state.webauthn_credentials.filter(function(c) {
            return !(c.username === username && c.credential_id === credentialId);
        });
        save();
    }

    // ── WORM - Data Snapshots ──────────────────
    if (!state.data_snapshots) state.data_snapshots = [];
    var _snapshotIdCounter = state.data_snapshots.length > 0 ? Math.max.apply(null, state.data_snapshots.map(function(s) { return s.id; })) + 1 : 1;

    async function createSnapshot({ username, sheetId, dataHash, snapshotJson, sourceFile, rowCount, colCount, checksum, ip, userAgent }) {
        var snapshot = {
            id: _snapshotIdCounter++, username: username, sheet_id: sheetId||null,
            data_hash: dataHash, snapshot_json: snapshotJson,
            source_file: sourceFile||null, row_count: rowCount||null, col_count: colCount||null,
            checksum: checksum||null, ip: ip||null, user_agent: userAgent||null,
            created_at: new Date().toISOString(),
        };
        state.data_snapshots.push(snapshot);
        save();
        // Paridad con PG: auditar vía logAuditEvent para no romper verifyAuditChain
        // (antes se insertaba fila manual con prev_hash/row_hash nulos → cadena inválida).
        await logAuditEvent({ username: username, action: 'SNAPSHOT_CREATE', success: 1,
            ip: ip||'', userAgent: userAgent||'', module: 'DATA',
            details: JSON.stringify({ snapshotId: snapshot.id, sheetId: sheetId||null }) });
        return { ok: true, id: snapshot.id };
    }

    async function getSnapshots(username, limit, offset) {
        limit = Math.min(Math.max(parseInt(limit) || 20, 1), 100);
        offset = Math.max(parseInt(offset) || 0, 0);
        var list = state.data_snapshots.filter(function(s) { return username ? s.username === username : true; });
        return list.sort(function(a, b) { return b.id - a.id; }).slice(offset, offset + limit);
    }

    async function getSnapshotById(id) {
        return state.data_snapshots.find(function(s) { return s.id === id; }) || null;
    }

    // ── FASE 1 — Borradores de validaciones (local) ──────────────
    if (!state.validation_drafts) state.validation_drafts = [];
    var _draftIdCounter = state.validation_drafts.length > 0
        ? Math.max.apply(null, state.validation_drafts.map(function (d) { return d.id; })) + 1 : 1;
    if (!state.validation_protocols) state.validation_protocols = [];
    var _protocolIdCounter = state.validation_protocols.length > 0
        ? Math.max.apply(null, state.validation_protocols.map(function (p) { return p.id; })) + 1 : 1;

    async function saveValidationDraft({ username, category, entity, data }) {
        var now = new Date().toISOString();
        var row = state.validation_drafts.find(function (d) {
            return d.username === username && d.category === category && d.entity === entity;
        });
        if (row) {
            row.data = data || {};
            row.updated_at = now;
        } else {
            row = { id: _draftIdCounter++, username: username, category: category, entity: entity, data: data || {}, updated_at: now };
            state.validation_drafts.push(row);
        }
        save();
        return { id: row.id, username: row.username, category: row.category, entity: row.entity, data: row.data, updated_at: row.updated_at };
    }

    async function getValidationDraft({ username, category, entity }) {
        return state.validation_drafts.find(function (d) {
            return d.username === username && d.category === category && d.entity === entity;
        }) || null;
    }

    // ── FASE 2 — Registro inmutable de protocolos (local) ────────
    async function saveValidationProtocol({ category, entity, phase, code, version, filename, sha256, username, details, fileData }) {
        var found = state.validation_protocols.find(function (p) { return p.sha256 === sha256; });
        if (found) {
            var base = { id: found.id, category: found.category, entity: found.entity, phase: found.phase, code: found.code, version: found.version, filename: found.filename, sha256: found.sha256, username: found.username, details: found.details, created_at: found.created_at, created: false };
            if (found.filename !== filename) {
                base.previousFilename = found.filename;
                found.filename = filename;
                found.details = Object.assign({}, found.details, { filename: filename });
                base.filename = filename;
                base.details = found.details;
                base.renamed = true;
                save();
            }
            return base;
        }
        var row = {
            id: _protocolIdCounter++, category: category, entity: entity, phase: phase,
            code: code || null, version: version || null, filename: filename, sha256: sha256,
            username: username, details: details || {},
            file_data: Buffer.from(fileData).toString('base64'),
            created_at: new Date().toISOString()
        };
        state.validation_protocols.push(row);
        save();
        return { id: row.id, category: row.category, entity: row.entity, phase: row.phase, code: row.code, version: row.version, filename: row.filename, sha256: row.sha256, username: row.username, details: row.details, created_at: row.created_at, created: true };
    }
    async function listValidationProtocols({ category, entity, phase, limit, offset } = {}) {
        var rows = state.validation_protocols.filter(function (p) {
            return (!category || p.category === category)
                && (!entity || p.entity === entity)
                && (!phase || p.phase === phase);
        });
        rows = rows.slice().sort(function (a, b) { return b.id - a.id; });
        var lim = Math.max(1, Math.min(100, Number(limit) || 50));
        var off = Math.max(0, Number(offset) || 0);
        return rows.slice(off, off + lim).map(function (p) {
            return { id: p.id, category: p.category, entity: p.entity, phase: p.phase, code: p.code, version: p.version, filename: p.filename, sha256: p.sha256, username: p.username, details: p.details, created_at: p.created_at };
        });
    }
    async function countValidationProtocols({ category, entity, phase } = {}) {
        return state.validation_protocols.filter(function (p) {
            return (!category || p.category === category)
                && (!entity || p.entity === entity)
                && (!phase || p.phase === phase);
        }).length;
    }
    async function getValidationProtocol(id) {
        return state.validation_protocols.find(function (p) { return p.id === Number(id); }) || null;
    }

    // ── FASE 4 — Ajustes y reportes (local, mirror PG) ───────────
    if (!state.validation_settings) state.validation_settings = {};
    async function getValidationSettings(empresa) {
        const id = _valSettingsKey(empresa);
        const row = state.validation_settings[id];
        if (!row && empresa !== undefined && empresa !== null) return _valEmpresaDefaults(empresa);
        return _valCompletarPreset(Object.assign({}, VALIDATION_SETTINGS_DEFAULT, row || {}), empresa);
    }
    async function saveValidationSettings(empresa, data) {
        if (data === undefined) { data = empresa; empresa = undefined; }
        const id = _valSettingsKey(empresa);
        state.validation_settings[id] = data || {};
        save();
        return Object.assign({}, VALIDATION_SETTINGS_DEFAULT, state.validation_settings[id]);
    }
    async function getValidationReport() {
        return _valReport(state.validation_protocols);
    }

    // ── FASE 1 — Configuración de despliegue (local, mirror PG) ──
    if (!state.deployment_settings) state.deployment_settings = {};
    async function getDeploymentSettings() {
        return state.deployment_settings.global || {};
    }
    async function saveDeploymentSettings(data) {
        state.deployment_settings.global = data || {};
        save();
        return state.deployment_settings.global;
    }

    // Mirror local de unsignSessionStep (con cascada admin)
    async function unsignSessionStep({ id, role, username, userRole, expectedVersion }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'rejected') {
            return { error: 'La sesión fue rechazada', code: 'rejected' };
        }
        // Registro cerrado e inmutable (mirror PG).
        if (s.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede reiniciar', code: 'complete' };
        }
        if (s.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        var signedRoles = SIGN_ORDER.filter(function(r) { return s.signatures[r] && s.signatures[r].signed; });
        var last = signedRoles[signedRoles.length - 1] || null;
        if (!last) return { error: 'No hay firmas que reiniciar', code: 'nothing-signed' };
        var isAdmin = userRole === 'admin';
        var cascaded = [];
        if (role !== last && !isAdmin) {
            return { error: 'Solo se puede reiniciar la última firma ("' + last + '")', code: 'not-last' };
        }
        if (!isAdmin && s.signatures[role].username !== username) {
            return { error: 'Solo quien firmó puede reiniciar esta firma', code: 'wrong-person' };
        }
        if (s.version !== expectedVersion) {
            return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        delete s.signatures[role];
        if (isAdmin && role !== last) {
            var idx = SIGN_ORDER.indexOf(role);
            SIGN_ORDER.slice(idx + 1).forEach(function(r) {
                if (s.signatures[r] && s.signatures[r].signed) cascaded.push(r);
                delete s.signatures[r];
            });
        }
        s.status = _signStatusFor(s.signatures);
        s.version += 1;
        s.updated_at = new Date().toISOString();
        save();
        var out = _localSignView(s);
        if (cascaded.length) out.admin_cascade = cascaded;
        return out;
    }

    // Mirror local de purgeSignSessions (retención + expiración de abiertas)
    async function purgeSignSessions({ retentionDays = 182, rejectedDays = 90, expireOpenDays = 90, dryRun = true, limit = 200, _now } = {}) {
        limit = Math.min(Math.max(parseInt(limit) || 200, 1), 1000);
        var nowMs = _now || Date.now();
        var cands = state.report_signatures
            .filter(function(s) { return s.status === 'complete' || s.status === 'rejected' || s.status === 'deleted'; })
            .sort(function(a, b) { return a.id - b.id; })
            .slice(0, limit);
        var targets = _purgeEligible(cands, retentionDays, rejectedDays, nowMs);
        var openCands = state.report_signatures
            .filter(function(s) { return s.status !== 'complete' && s.status !== 'rejected' && s.status !== 'deleted'; })
            .sort(function(a, b) { return a.id - b.id; })
            .slice(0, limit);
        var expired = _purgeOpenExpired(openCands, expireOpenDays, nowMs);
        if (dryRun) {
            return {
                dryRun: true, candidates: targets.map(_purgeMeta), count: targets.length,
                expiredCandidates: expired.map(_purgeMeta), expiredCount: expired.length,
            };
        }
        var ids = {};
        targets.forEach(function(t) { ids[t.id] = true; });
        state.report_signatures = state.report_signatures.filter(function(s) { return !ids[s.id]; });
        var reason = 'Expirada por antigüedad (sin firmar por más de ' + expireOpenDays + ' días)';
        var expiredDone = [];
        expired.forEach(function(x) {
            var s = state.report_signatures.find(function(y) { return y.id === x.id; });
            if (!s) return;
            s.status = 'deleted';
            s.version += 1;
            s.deleted_by = 'system';
            s.deleted_reason = reason;
            s.deleted_at = new Date().toISOString();
            s.updated_at = new Date().toISOString();
            expiredDone.push(_purgeMeta(s));
        });
        save();
        return { dryRun: false, deleted: targets.map(_purgeMeta), count: targets.length, expired: expiredDone, expiredCount: expiredDone.length };
    }

    // Mirror local del cupo en firma (plan control reportes)
    async function signQuotaInfo(username) {
        return state.report_signatures
            .filter(function(s) {
                return s.created_by === username && s.status !== 'complete' && s.status !== 'rejected' && s.status !== 'deleted';
            })
            .sort(function(a, b) { return a.id - b.id; })
            .map(function(s) { return { id: s.id, name: s.name, created_at: s.created_at }; });
    }

    // Mirror local de deleteSignSession (borrado suave Opción A)
    async function deleteSignSession({ id, username, userRole, reason, allowOpen }) {
        var idx = -1;
        for (var i = 0; i < state.report_signatures.length; i++) {
            if (state.report_signatures[i].id === id) { idx = i; break; }
        }
        if (idx === -1) return { error: 'Sesión no encontrada', code: 'not-found' };
        var s = state.report_signatures[idx];
        if (s.status === 'deleted') {
            // Lápida (cancelada): solo admin y con motivo → borrado físico.
            if (userRole !== 'admin') return { error: 'La sesión ya está eliminada', code: 'not-deletable' };
            if (!String(reason || '').trim()) {
                return { error: 'El motivo de eliminación es obligatorio', code: 'reason-required' };
            }
            var removed = _localSignView(s);
            state.report_signatures.splice(idx, 1);
            save();
            return Object.assign({}, removed, {
                hardDeleted: true,
                deleted_by: username,
                deleted_reason: String(reason).trim().slice(0, 500),
            });
        }
        // allowOpen: cancelación de abiertas por cupo (solo endpoint). Admin: cualquier estado.
        if (!allowOpen && userRole !== 'admin' && s.status !== 'rejected' && s.status !== 'complete') {
            return { error: 'Solo se pueden eliminar sesiones rechazadas o completas', code: 'not-deletable' };
        }
        if (userRole !== 'admin' && s.created_by !== username) {
            return { error: 'Solo el creador o un admin', code: 'forbidden' };
        }
        if (!String(reason || '').trim()) {
            return { error: 'El motivo de eliminación es obligatorio', code: 'reason-required' };
        }
        s.status = 'deleted';
        s.version += 1;
        s.deleted_by = username;
        s.deleted_reason = String(reason).trim().slice(0, 500);
        s.deleted_at = new Date().toISOString();
        s.updated_at = new Date().toISOString();
        save();
        return _localSignView(s);
    }

    // Mirror local de reopenSignSession
    async function reopenSignSession({ id, username, userRole, reason, expectedVersion }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede reabrir', code: 'complete' };
        }
        if (s.status !== 'rejected') {
            return { error: 'Solo se pueden reabrir sesiones rechazadas', code: 'not-rejected' };
        }
        var involved = userRole === 'admin' || s.created_by === username ||
            s.assigned_reviewer === username || s.assigned_approver === username;
        if (!involved) return { error: 'No autorizado', code: 'forbidden' };
        if (!String(reason || '').trim()) {
            return { error: 'El motivo de reapertura es obligatorio', code: 'reason-required' };
        }
        if (s.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        s.status = _signStatusFor(s.signatures);
        s.version += 1;
        s.reopened_by = username;
        s.reopened_reason = String(reason).trim().slice(0, 500);
        s.reopened_at = new Date().toISOString();
        s.updated_at = new Date().toISOString();
        save();
        return _localSignView(s);
    }

    // Mirror local de sendbackSignSession
    async function sendbackSignSession({ id, toRole, username, userRole, reason, expectedVersion }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede devolver', code: 'complete' };
        }
        if (s.status === 'rejected' || s.status === 'deleted') {
            return { error: 'La sesión no está en revisión', code: 'not-pending' };
        }
        var sigs = s.signatures || {};
        var idx = SIGN_ORDER.indexOf(toRole);
        var perm = _sendbackEligible(s, toRole, { username: username, role: userRole });
        if (perm.error) return perm;
        if (!String(reason || '').trim()) {
            return { error: 'El comentario de devolución es obligatorio', code: 'reason-required' };
        }
        if (s.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        var invalidated = SIGN_ORDER.slice(idx).filter(function(r) { return sigs[r] && sigs[r].signed; });
        SIGN_ORDER.slice(idx).forEach(function(r) { delete sigs[r]; });
        s.status = _signStatusFor(sigs);
        s.version += 1;
        s.sentback_by = username;
        s.sentback_to = toRole;
        s.sentback_reason = String(reason).trim().slice(0, 500);
        s.sentback_at = new Date().toISOString();
        s.updated_at = new Date().toISOString();
        save();
        var out = _localSignView(s);
        out.invalidated = invalidated;
        return out;
    }

    // Mirror local de amendSignSession
    async function amendSignSession({ id, html, username, userRole, expectedVersion }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'complete') {
            return { error: 'La sesión está completa y verificada; no se puede enmendar', code: 'complete' };
        }
        if (s.status === 'rejected' || s.status === 'deleted') {
            return { error: 'La sesión no admite enmiendas en su estado', code: 'not-pending' };
        }
        var isAdmin = userRole === 'admin';
        if (!isAdmin && s.created_by !== username) {
            return { error: 'Solo el creador puede enmendar el contenido', code: 'forbidden' };
        }
        if (!String(html || '').trim()) {
            return { error: 'Contenido vacío', code: 'empty-html' };
        }
        if (s.version !== expectedVersion) {
            return { error: 'Otro usuario actuó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        var prev = s.signatures.prepared || {};
        var prevHash = s.doc_hash;
        s.html = String(html);
        s.doc_hash = _signDocHash(html);
        var renewed = Object.assign({}, prev, {
            signed: true, username: s.created_by,
            signed_at: new Date().toISOString(), amended: true,
        });
        s.signatures = { prepared: renewed };
        s.status = _signStatusFor(s.signatures);
        s.version += 1;
        s.updated_at = new Date().toISOString();
        save();
        var out2 = _localSignView(s);
        out2.prev_hash = prevHash;
        return out2;
    }

    // FASE 3 — mirror local de importSignSession
    async function importSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature, embedded }) {
        const emb = embedded || {};
        if ((emb.reviewed && emb.reviewed.signed) || (emb.approved && emb.approved.signed)) {
            return { error: 'El archivo ya trae firmas de revisión/aprobación no verificables; reinícialas o publícalo como respaldo', code: 'advanced-signatures' };
        }
        const verifiedName = String((preparedSignature && preparedSignature.nombre) || '').trim().toLowerCase();
        const embeddedName = String((emb.prepared && emb.prepared.name) || '').trim().toLowerCase();
        if (emb.prepared && emb.prepared.signed && embeddedName !== verifiedName) {
            return { error: 'El elaborador del archivo no coincide con tu identidad verificada', code: 'preparer-mismatch' };
        }
        return createSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature });
    }

    // ── FASE 1 — Bandeja de firmas (local, mirror PG) ──────────
    if (!state.report_signatures) state.report_signatures = [];
    var _signIdCounter = state.report_signatures.length > 0
        ? Math.max.apply(null, state.report_signatures.map(function(s) { return s.id; })) + 1 : 1;

    function _localSignView(s) {
        return {
            id: s.id, doc_hash: s.doc_hash, name: s.name, html: s.html,
            signatures: s.signatures, status: s.status, version: s.version,
            created_by: s.created_by,
            assigned_reviewer: s.assigned_reviewer, assigned_approver: s.assigned_approver,
            rejected_by: s.rejected_by || null, rejected_reason: s.rejected_reason || null,
            rejected_at: s.rejected_at || null,
            reopened_by: s.reopened_by || null, reopened_reason: s.reopened_reason || null,
            reopened_at: s.reopened_at || null,
            sentback_by: s.sentback_by || null, sentback_to: s.sentback_to || null,
            sentback_reason: s.sentback_reason || null, sentback_at: s.sentback_at || null,
            deleted_by: s.deleted_by || null, deleted_reason: s.deleted_reason || null,
            deleted_at: s.deleted_at || null,
            dismissed_by: s.dismissed_by || [],
            created_at: s.created_at, updated_at: s.updated_at,
            next_role: _signNextRole(s.signatures),
        };
    }

    async function dismissSignSession({ id, username }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'complete' || s.status === 'rejected') {
            return { error: 'La sesión ya no está pendiente', code: 'not-pending' };
        }
        if (!Array.isArray(s.dismissed_by)) s.dismissed_by = [];
        if (s.dismissed_by.indexOf(username) === -1) s.dismissed_by.push(username);
        s.updated_at = new Date().toISOString();
        save();
        return _localSignView(s);
    }

    async function rejectSignSession({ id, username, userRole, reason }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'complete') {
            return { error: 'La sesión ya está completa', code: 'complete' };
        }
        if (s.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        if (s.status === 'rejected') {
            return { error: 'La sesión ya fue rechazada', code: 'already-rejected' };
        }
        var involved = userRole === 'admin' || s.created_by === username ||
            s.assigned_reviewer === username || s.assigned_approver === username;
        if (!involved) return { error: 'No autorizado', code: 'forbidden' };
        s.status = 'rejected';
        s.version += 1;
        s.rejected_by = username;
        s.rejected_reason = String(reason || '').trim().slice(0, 500) || null;
        s.rejected_at = new Date().toISOString();
        s.updated_at = new Date().toISOString();
        save();
        return _localSignView(s);
    }

    async function createSignSession({ name, html, createdBy, assignedReviewer, assignedApprover, preparedSignature }) {
        // Segregación de funciones (mirror PG): sin auto-asignación.
        if (assignedReviewer && assignedReviewer === createdBy) {
            return { error: 'No puedes asignarte a ti mismo como revisor', code: 'self-assignment' };
        }
        if (assignedApprover && assignedApprover === createdBy) {
            return { error: 'No puedes asignarte a ti mismo como aprobador', code: 'self-assignment' };
        }
        // El creador firma prepared al publicar (mirror PG).
        var sigs = { prepared: Object.assign({ signed: true, username: createdBy }, preparedSignature || {}) };
        var session = {
            id: _signIdCounter++, doc_hash: _signDocHash(html), name: name, html: html,
            signatures: sigs, status: _signStatusFor(sigs), version: 1,
            created_by: createdBy,
            assigned_reviewer: assignedReviewer || null, assigned_approver: assignedApprover || null,
            created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        };
        state.report_signatures.push(session);
        save();
        return _localSignView(session);
    }

    async function getSignSession(id) {
        var s = state.report_signatures.find(function(x) { return x.id === id; }) || null;
        return s ? _localSignView(s) : null;
    }

    // Mirror local del polling ligero: metadatos sin `html`.
    async function getSignSessionMeta(id) {
        var s = state.report_signatures.find(function(x) { return x.id === id; }) || null;
        if (!s) return null;
        var v = _localSignView(s);
        delete v.html;
        return v;
    }

    async function listSignSessions({ scope, username, limit = 50, offset = 0 }) {
        limit = Math.min(Math.max(parseInt(limit) || 50, 1), 200);
        offset = Math.max(parseInt(offset) || 0, 0);
        var dismissed = function(s) { return (s.dismissed_by || []).indexOf(username) !== -1; };
        var involved = function(s) {
            return s.created_by === username || s.assigned_reviewer === username || s.assigned_approver === username;
        };
        // Aviso de borrado: lápidas recientes visibles para los involucrados.
        var cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
        var list = state.report_signatures.filter(function(s) {
            if (scope === 'all') return true; // vista admin (Todas)
            if (scope === 'mine') return s.created_by === username;
            if (s.status === 'deleted') {
                return involved(s) && String(s.deleted_at || '') > cutoff && !dismissed(s);
            }
            return s.status !== 'complete' && s.status !== 'rejected' && !dismissed(s);
        });
        return list.sort(function(a, b) { return b.id - a.id; })
            .slice(offset, offset + limit)
            .map(function(s) {
                // Mirror del listado PG: sin html (solo el detalle lo trae).
                var v = _localSignView(s);
                delete v.html;
                return v;
            });
    }

    // Mirror local del conteo (all/mine); pending lo cuenta el endpoint.
    async function countSignSessions({ scope, username }) {
        if (scope === 'all') return state.report_signatures.length;
        if (scope === 'mine') {
            return state.report_signatures.filter(function(s) { return s.created_by === username; }).length;
        }
        return null;
    }

    async function signSessionStep({ id, role, username, userRole, signature, expectedVersion, newAssignee }) {
        var s = state.report_signatures.find(function(x) { return x.id === id; });
        if (!s) return { error: 'Sesión no encontrada', code: 'not-found' };
        if (s.status === 'rejected') {
            return { error: 'La sesión fue rechazada', code: 'rejected' };
        }
        if (s.status === 'deleted') {
            return { error: 'La sesión fue eliminada', code: 'deleted' };
        }
        if (s.version !== expectedVersion) {
            return { error: 'Otro usuario firmó entremedio; recarga e intenta de nuevo', code: 'stale-version' };
        }
        var elig = _signEligibility(
            { signatures: s.signatures, assigned_reviewer: s.assigned_reviewer, assigned_approver: s.assigned_approver },
            role, { username: username, role: userRole }
        );
        if (elig.error) return elig;
        s.signatures[role] = Object.assign({ signed: true, username: username, signed_at: new Date().toISOString() }, signature || {});
        if (newAssignee !== undefined && newAssignee !== null && newAssignee !== '') {
            if (role === 'prepared') s.assigned_reviewer = newAssignee;
            else s.assigned_approver = newAssignee;
        }
        s.status = _signStatusFor(s.signatures);
        s.version += 1;
        s.updated_at = new Date().toISOString();
        save();
        return _localSignView(s);
    }

    return { run, get, all, initDatabase, createInitialAdmin, getUserByUsername, getUserBySignatureCode, isSignatureCodeTaken, getUserById, createUser, updateLastLogin, getAllUsers, getUsersList, countUsers, toggleUserActive, changePassword, setPasswordTemp, updateUserProfile, updateUserProfileById, changeRole, logAccess, logAuditEvent, getAuditLog, countAuditLog, getAuditStats, verifyAuditChain, blacklistToken, isTokenBlacklisted, cleanExpiredBlacklist, registerDevice, isDeviceTrusted, getUserDevices, getAllDevices, countDevices, countUserDevices, setDeviceTrust, removeDevice, save2FASecret, get2FASecret, enable2FA, disable2FA, has2FAEnabled, saveWebAuthnChallenge, consumeWebAuthnChallenge, getWebAuthnCredentials, getWebAuthnCredential, addWebAuthnCredential, updateWebAuthnCounter, removeWebAuthnCredential, createSnapshot, getSnapshots, getSnapshotById, saveValidationDraft, getValidationDraft, saveValidationProtocol, listValidationProtocols, countValidationProtocols, getValidationProtocol, getValidationSettings, saveValidationSettings, getValidationReport, getDeploymentSettings, saveDeploymentSettings, createSignSession, getSignSession, getSignSessionMeta, listSignSessions, countSignSessions, signQuotaInfo, signSessionStep, importSignSession, rejectSignSession, reopenSignSession, sendbackSignSession, amendSignSession, deleteSignSession, unsignSessionStep, dismissSignSession, purgeSignSessions };}

const impl = build();
module.exports = {
    initDatabase:        (...a) => impl.initDatabase(...a),
    createInitialAdmin:  (...a) => impl.createInitialAdmin(...a),
    getUserByUsername:   (...a) => impl.getUserByUsername(...a),
    getUserBySignatureCode: (...a) => impl.getUserBySignatureCode(...a),
    isSignatureCodeTaken:    (...a) => impl.isSignatureCodeTaken(...a),
    createUser:          (...a) => impl.createUser(...a),
    updateLastLogin:     (...a) => impl.updateLastLogin(...a),
    getAllUsers:         (...a) => impl.getAllUsers(...a),
    getUsersList:        (...a) => impl.getUsersList(...a),
    countUsers:         (...a) => impl.countUsers(...a),
    toggleUserActive:    (...a) => impl.toggleUserActive(...a),
    changePassword:      (...a) => impl.changePassword(...a),
    setPasswordTemp:     (...a) => impl.setPasswordTemp(...a),
    updateUserProfile:   (...a) => impl.updateUserProfile(...a),
    updateUserProfileById: (...a) => impl.updateUserProfileById(...a),
    changeRole:          (...a) => impl.changeRole(...a),
    logAccess:           (...a) => impl.logAccess(...a),
    logAuditEvent:       (...a) => impl.logAuditEvent(...a),
    getAuditLog:         (...a) => impl.getAuditLog(...a),
    countAuditLog:       (...a) => impl.countAuditLog(...a),
    getAuditStats:       (...a) => impl.getAuditStats(...a),
    verifyAuditChain:    (...a) => impl.verifyAuditChain(...a),
    blacklistToken:      (...a) => impl.blacklistToken(...a),
    isTokenBlacklisted:  (...a) => impl.isTokenBlacklisted(...a),
    cleanExpiredBlacklist: (...a) => impl.cleanExpiredBlacklist(...a),
    registerDevice:       (...a) => impl.registerDevice(...a),
    isDeviceTrusted:      (...a) => impl.isDeviceTrusted(...a),
    getUserDevices:       (...a) => impl.getUserDevices(...a),
    getAllDevices:        (...a) => impl.getAllDevices(...a),
    countDevices:         (...a) => impl.countDevices(...a),
    countUserDevices:     (...a) => impl.countUserDevices(...a),
    setDeviceTrust:       (...a) => impl.setDeviceTrust(...a),
    removeDevice:         (...a) => impl.removeDevice(...a),
    getUserById:          (...a) => impl.getUserById(...a),
    save2FASecret:        (...a) => impl.save2FASecret(...a),
    get2FASecret:         (...a) => impl.get2FASecret(...a),
    enable2FA:            (...a) => impl.enable2FA(...a),
    disable2FA:           (...a) => impl.disable2FA(...a),
    has2FAEnabled:        (...a) => impl.has2FAEnabled(...a),
    saveWebAuthnChallenge: (...a) => impl.saveWebAuthnChallenge(...a),
    consumeWebAuthnChallenge: (...a) => impl.consumeWebAuthnChallenge(...a),
    getWebAuthnCredentials: (...a) => impl.getWebAuthnCredentials(...a),
    getWebAuthnCredential: (...a) => impl.getWebAuthnCredential(...a),
    addWebAuthnCredential: (...a) => impl.addWebAuthnCredential(...a),
    updateWebAuthnCounter: (...a) => impl.updateWebAuthnCounter(...a),
    removeWebAuthnCredential: (...a) => impl.removeWebAuthnCredential(...a),
    createSnapshot:       (...a) => impl.createSnapshot(...a),
    getSnapshots:         (...a) => impl.getSnapshots(...a),
    createSignSession:    (...a) => impl.createSignSession(...a),
    getSignSession:       (...a) => impl.getSignSession(...a),
    getSignSessionMeta:   (...a) => impl.getSignSessionMeta(...a),
    listSignSessions:     (...a) => impl.listSignSessions(...a),
    countSignSessions:    (...a) => impl.countSignSessions(...a),
    signQuotaInfo:        (...a) => impl.signQuotaInfo(...a),
    signSessionStep:      (...a) => impl.signSessionStep(...a),
    importSignSession:     (...a) => impl.importSignSession(...a),
    rejectSignSession:      (...a) => impl.rejectSignSession(...a),
    reopenSignSession:      (...a) => impl.reopenSignSession(...a),
    sendbackSignSession:    (...a) => impl.sendbackSignSession(...a),
    amendSignSession:       (...a) => impl.amendSignSession(...a),
    deleteSignSession:      (...a) => impl.deleteSignSession(...a),
    unsignSessionStep:     (...a) => impl.unsignSessionStep(...a),
    dismissSignSession:     (...a) => impl.dismissSignSession(...a),
    purgeSignSessions:      (...a) => impl.purgeSignSessions(...a),
    getSnapshotById:      (...a) => impl.getSnapshotById(...a),
    saveValidationDraft:  (...a) => impl.saveValidationDraft(...a),
    getValidationDraft:   (...a) => impl.getValidationDraft(...a),
    saveValidationProtocol: (...a) => impl.saveValidationProtocol(...a),
    listValidationProtocols: (...a) => impl.listValidationProtocols(...a),
    countValidationProtocols: (...a) => impl.countValidationProtocols(...a),
    getValidationProtocol: (...a) => impl.getValidationProtocol(...a),
    getValidationSettings: (...a) => impl.getValidationSettings(...a),
    saveValidationSettings: (...a) => impl.saveValidationSettings(...a),
    getValidationReport:  (...a) => impl.getValidationReport(...a),
    getDeploymentSettings: (...a) => impl.getDeploymentSettings(...a),
    saveDeploymentSettings: (...a) => impl.saveDeploymentSettings(...a),
    run:                  (...a) => impl.run(...a),
    all:                 (...a) => impl.all(...a),
    get:                 (...a) => impl.get(...a),
};
