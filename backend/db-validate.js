'use strict';

// Validación de una base PostgreSQL candidata antes de migrar.
// Solo lee: SELECT 1 + conteo de tablas. No escribe ni cambia la conexión actual.
const { Client } = require('pg');

function isPostgresUrl(raw) {
    try {
        const u = new URL(String(raw || '').trim());
        return u.protocol === 'postgres:' || u.protocol === 'postgresql:';
    } catch (e) {
        return false;
    }
}

async function checkDatabase(raw, opts) {
    opts = opts || {};
    const timeoutMs = Math.min(Math.max(parseInt(opts.timeoutMs) || 5000, 1000), 15000);
    if (!isPostgresUrl(raw)) {
        return { ok: false, error: 'La URL debe ser postgres:// o postgresql://' };
    }
    const sslDisabled = String(process.env.DB_SSL || '').toLowerCase() === 'disable';
    const client = new Client({
        connectionString: String(raw).trim(),
        ssl: sslDisabled ? false : { rejectUnauthorized: process.env.DB_SSL_INSECURE === '1' ? false : true },
        connectionTimeoutMillis: timeoutMs,
    });
    const started = Date.now();
    try {
        await client.connect();
        await client.query('SELECT 1');
        const r = await client.query(
            "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'"
        );
        return { ok: true, tables: r.rows[0] ? r.rows[0].n : 0, latencyMs: Date.now() - started };
    } catch (e) {
        return { ok: false, error: e && e.message ? e.message : 'No se pudo conectar', latencyMs: Date.now() - started };
    } finally {
        try { await client.end(); } catch (e) { /* best effort */ }
    }
}

module.exports = { isPostgresUrl, checkDatabase };
