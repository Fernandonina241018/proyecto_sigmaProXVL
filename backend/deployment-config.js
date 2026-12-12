'use strict';

// Configuración de despliegue editable desde el panel admin.
// Precedencia: env (default) < deployment_settings (override persistido).
// Los cambios se aplican en memoria al guardar; no requieren reinicio.

const SAME_SITE = ['none', 'lax', 'strict'];
const KEYS = ['corsOrigins', 'cookieSameSite', 'webauthnRpId', 'webauthnOrigins', 'mlServiceUrl'];

function envDefaults() {
    const cors = String(process.env.CORS_ORIGINS ||
        'https://fernandonina241018.github.io,http://127.0.0.1:5500,http://localhost:5500,http://localhost:3000')
        .split(',').map((s) => s.trim()).filter(Boolean);
    const wa = String(process.env.WEBAUTHN_ORIGIN || 'http://localhost:8000')
        .split(',').map((s) => s.trim()).filter(Boolean);
    return {
        corsOrigins: cors,
        cookieSameSite: String(process.env.COOKIE_SAMESITE || 'none').toLowerCase(),
        webauthnRpId: process.env.WEBAUTHN_RP_ID || 'localhost',
        webauthnOrigins: wa,
        mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
    };
}

function _urlOrigin(raw) {
    try {
        const u = new URL(String(raw || '').trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
        if (u.pathname !== '/' || u.search || u.hash) return null;
        return u.origin;
    } catch (e) {
        return null;
    }
}

function _rpId(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(s)) return null;
    if (s.includes('..')) return null;
    return s;
}

function _list(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return value.split(',');
    return null;
}

function _origins(value, label, errors) {
    const list = _list(value);
    if (!list) { errors.push(label + ' debe ser una lista de orígenes'); return null; }
    const out = [];
    const seen = new Set();
    let invalid = 0;
    for (const raw of list) {
        const s = String(raw || '').trim();
        if (!s) continue;
        const origin = _urlOrigin(s);
        if (!origin) { errors.push(label + ': origen inválido "' + s + '"'); invalid++; continue; }
        if (!seen.has(origin)) { seen.add(origin); out.push(origin); }
    }
    if (!out.length && !invalid) { errors.push(label + ' requiere al menos un origen'); return null; }
    return out.length ? out : null;
}

// Normaliza solo las claves presentes. Devuelve value con lo válido y errors.
function normalizeConfig(input, base) {
    const src = input && typeof input === 'object' ? input : {};
    const current = Object.assign({}, base || envDefaults());
    const value = {};
    const errors = [];

    if (Object.prototype.hasOwnProperty.call(src, 'corsOrigins')) {
        const v = _origins(src.corsOrigins, 'corsOrigins', errors);
        if (v) value.corsOrigins = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, 'cookieSameSite')) {
        const v = String(src.cookieSameSite || '').toLowerCase();
        if (!SAME_SITE.includes(v)) errors.push('cookieSameSite debe ser none, lax o strict');
        else value.cookieSameSite = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, 'webauthnRpId')) {
        const v = _rpId(src.webauthnRpId);
        if (!v) errors.push('webauthnRpId debe ser un dominio sin esquema ni puerto');
        else value.webauthnRpId = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, 'webauthnOrigins')) {
        const v = _origins(src.webauthnOrigins, 'webauthnOrigins', errors);
        if (v) value.webauthnOrigins = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, 'mlServiceUrl')) {
        const v = _urlOrigin(src.mlServiceUrl);
        if (!v) errors.push('mlServiceUrl debe ser una URL http(s) sin ruta');
        else value.mlServiceUrl = v;
    }

    const effective = Object.assign({}, current, value);
    if (effective.webauthnRpId && Array.isArray(effective.webauthnOrigins)) {
        for (const origin of effective.webauthnOrigins) {
            const host = new URL(origin).hostname.toLowerCase();
            const rp = String(effective.webauthnRpId).toLowerCase();
            if (host !== rp && !host.endsWith('.' + rp)) {
                errors.push('webauthnOrigins: ' + host + ' no pertenece a ' + rp);
            }
        }
    }

    return { value, errors };
}

function pick(input) {
    const out = {};
    if (!input || typeof input !== 'object') return out;
    for (const key of KEYS) {
        if (Object.prototype.hasOwnProperty.call(input, key)) out[key] = input[key];
    }
    return out;
}

let _current = null;

function get() {
    if (!_current) _current = envDefaults();
    return _current;
}

function reset() {
    _current = null;
}

async function load(db) {
    const stored = pick(await db.getDeploymentSettings());
    const { value } = normalizeConfig(stored, envDefaults());
    _current = Object.assign(envDefaults(), value);
    return _current;
}

function applyLocal(data) {
    _current = Object.assign(envDefaults(), pick(data));
    return _current;
}

async function save(db, data) {
    const clean = pick(data);
    const saved = await db.saveDeploymentSettings(clean);
    applyLocal(saved);
    return get();
}

module.exports = {
    SAME_SITE, KEYS, envDefaults, normalizeConfig, pick,
    get, reset, load, applyLocal, save,
};
