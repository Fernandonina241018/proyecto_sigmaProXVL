'use strict';

// Fase 3 — Migración lógica de PostgreSQL: pg_dump → psql → verificación.
// Solo copia; no cambia la conexión activa ni escribe en el origen.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Client } = require('pg');
const { isPostgresUrl } = require('./db-validate');

function stripPassword(raw) {
    try {
        const u = new URL(String(raw || '').trim());
        const password = u.password;
        u.password = '';
        return { url: u.toString(), password };
    } catch (e) {
        return { url: String(raw || ''), password: '' };
    }
}

function sameDatabase(a, b) {
    try {
        const ua = new URL(String(a || '').trim());
        const ub = new URL(String(b || '').trim());
        const pa = ua.port || '5432';
        const pb = ub.port || '5432';
        return ua.hostname === ub.hostname && pa === pb && ua.pathname === ub.pathname;
    } catch (e) {
        return false;
    }
}

function redact(text) {
    return String(text || '').replace(/postgres(?:ql)?:\/\/[^\s@]+@/gi, 'postgres://***@');
}

function checkTools(spawnSyncFn) {
    const run = spawnSyncFn || spawnSync;
    const missing = [];
    for (const cmd of ['pg_dump', 'psql']) {
        const r = run(cmd, ['--version'], { encoding: 'utf8' });
        if (!r || r.error || r.status !== 0) missing.push(cmd);
    }
    return { ok: missing.length === 0, missing };
}

function _ssl() {
    const disabled = String(process.env.DB_SSL || '').toLowerCase() === 'disable';
    return disabled ? false : { rejectUnauthorized: process.env.DB_SSL_INSECURE === '1' ? false : true };
}

function _clientFactory(url) {
    return new Client({
        connectionString: String(url || '').trim(),
        ssl: _ssl(),
        connectionTimeoutMillis: 5000,
    });
}

async function _withClient(factory, url, fn) {
    const client = factory(url);
    try {
        await client.connect();
        return await fn(client);
    } finally {
        try { await client.end(); } catch (e) { /* best effort */ }
    }
}

async function _tables(client) {
    const r = await client.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name"
    );
    return r.rows.map((x) => x.table_name);
}

async function _counts(client, tables) {
    const out = {};
    for (const table of tables) {
        const safe = String(table).replace(/"/g, '""');
        const r = await client.query('SELECT count(*)::int AS n FROM "' + safe + '"');
        out[table] = r.rows[0] ? r.rows[0].n : 0;
    }
    return out;
}

function _runCommand(spawnFn, cmd, args, env, timeoutMs) {
    return new Promise((resolve, reject) => {
        let child;
        try {
            child = spawnFn(cmd, args, {
                env: Object.assign({}, process.env, env),
                stdio: ['ignore', 'ignore', 'pipe'],
            });
        } catch (e) {
            reject(new Error(cmd + ' no disponible: ' + e.message));
            return;
        }
        let stderr = '';
        let settled = false;
        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            try { child.kill('SIGKILL'); } catch (e) { /* best effort */ }
            reject(new Error(cmd + ' excedió el tiempo límite'));
        }, timeoutMs);
        child.stderr.on('data', (d) => {
            stderr += d.toString();
            if (stderr.length > 4000) stderr = stderr.slice(-4000);
        });
        child.on('error', (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(new Error(cmd + ' no disponible: ' + err.message));
        });
        child.on('close', (code) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (code === 0) resolve();
            else reject(new Error(cmd + ' falló (código ' + code + '): ' + redact(stderr.trim())));
        });
    });
}

async function migrate(opts) {
    opts = opts || {};
    const sourceUrl = String(opts.sourceUrl || '').trim();
    const targetUrl = String(opts.targetUrl || '').trim();
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : function () {};
    const clientFactory = opts.clientFactory || _clientFactory;
    const spawnFn = opts.spawnFn || spawn;
    const fsImpl = opts.fs || fs;
    const timeoutMs = Math.min(Math.max(parseInt(opts.timeoutMs) || 15 * 60 * 1000, 10000), 60 * 60 * 1000);

    if (!isPostgresUrl(sourceUrl) || !isPostgresUrl(targetUrl)) {
        throw new Error('Origen y destino deben ser URLs postgres:// o postgresql://');
    }
    if (sameDatabase(sourceUrl, targetUrl)) {
        throw new Error('El destino no puede ser la misma base que el origen');
    }

    const started = Date.now();
    onProgress('checking', 'Comprobando origen y destino');
    const tables = await _withClient(clientFactory, sourceUrl, _tables);
    if (!tables.length) throw new Error('El origen no tiene tablas para migrar');
    const targetTables = await _withClient(clientFactory, targetUrl, _tables);
    if (targetTables.length) {
        throw new Error('El destino no está vacío (' + targetTables.length + ' tablas). Usa una base nueva.');
    }

    const dir = fsImpl.mkdtempSync(path.join(os.tmpdir(), 'sigma-migrate-'));
    const dumpFile = path.join(dir, 'dump.sql');
    const src = stripPassword(sourceUrl);
    const dst = stripPassword(targetUrl);
    try {
        onProgress('dumping', 'Copiando el origen (pg_dump)');
        await _runCommand(spawnFn, 'pg_dump', [
            '--dbname=' + src.url,
            '--no-owner',
            '--no-privileges',
            '--format=plain',
            '--file=' + dumpFile,
        ], { PGPASSWORD: src.password }, timeoutMs);

        onProgress('restoring', 'Restaurando en el destino (psql)');
        await _runCommand(spawnFn, 'psql', [
            '--dbname=' + dst.url,
            '-v', 'ON_ERROR_STOP=1',
            '--file=' + dumpFile,
        ], { PGPASSWORD: dst.password }, timeoutMs);

        onProgress('verifying', 'Comparando tablas y filas');
        const sourceCounts = await _withClient(clientFactory, sourceUrl, (c) => _counts(c, tables));
        const targetCounts = await _withClient(clientFactory, targetUrl, (c) => _counts(c, tables));
        const mismatches = tables.filter((t) => sourceCounts[t] !== targetCounts[t]);
        if (mismatches.length) {
            const err = new Error('Conteos distintos en: ' + mismatches.join(', '));
            err.mismatches = mismatches.map((t) => ({ table: t, source: sourceCounts[t], target: targetCounts[t] }));
            throw err;
        }
        return {
            ok: true,
            tables: sourceCounts,
            rows: Object.keys(sourceCounts).reduce((n, k) => n + sourceCounts[k], 0),
            durationMs: Date.now() - started,
        };
    } finally {
        try { fsImpl.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* best effort */ }
    }
}

module.exports = { stripPassword, sameDatabase, redact, checkTools, migrate, isPostgresUrl };
