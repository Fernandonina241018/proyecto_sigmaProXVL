'use strict';
// Fase 3: helpers y flujo de migración con clientes/spawn simulados.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { stripPassword, sameDatabase, redact, checkTools, migrate } = require('../db-migrate');

function fakeSpawn() {
    const child = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {};
    setImmediate(() => child.emit('close', 0));
    return child;
}

function fakeClient({ tables, counts }) {
    return {
        connect: async () => {},
        end: async () => {},
        query: async (sql) => {
            if (/information_schema\.tables/.test(sql)) {
                return { rows: tables.map((t) => ({ table_name: t })) };
            }
            const m = sql.match(/FROM "([^"]+)"/);
            const table = m ? m[1] : '';
            return { rows: [{ n: counts[table] || 0 }] };
        },
    };
}

const fakeFs = {
    mkdtempSync: () => '/tmp/sigma-migrate-test',
    rmSync: () => {},
};

test('stripPassword quita la clave y conserva query', () => {
    const out = stripPassword('postgresql://user:secret@host:5432/db?sslmode=require');
    assert.equal(out.password, 'secret');
    assert.ok(!out.url.includes('secret'));
    assert.ok(out.url.includes('sslmode=require'));
});

test('sameDatabase compara host, puerto y base', () => {
    assert.equal(sameDatabase('postgres://u:p@host:5432/db', 'postgresql://x:y@host/db'), true);
    assert.equal(sameDatabase('postgres://u:p@host:5432/db', 'postgres://u:p@host:5432/otra'), false);
    assert.equal(sameDatabase('postgres://u:p@host:5432/db', 'postgres://u:p@otro:5432/db'), false);
});

test('redact oculta credenciales en stderr', () => {
    assert.equal(redact('error postgres://u:secret@host/db'), 'error postgres://***@host/db');
});

test('checkTools reporta faltantes', () => {
    const ok = checkTools((cmd) => ({ status: 0 }));
    assert.deepEqual(ok, { ok: true, missing: [] });
    const bad = checkTools((cmd) => ({ status: cmd === 'psql' ? 1 : 0 }));
    assert.deepEqual(bad, { ok: false, missing: ['psql'] });
});

test('migrate copia y verifica conteos', async () => {
    let targetCalls = 0;
    const clientFactory = (url) => {
        if (url.includes('source')) return fakeClient({ tables: ['users'], counts: { users: 2 } });
        targetCalls++;
        return targetCalls === 1
            ? fakeClient({ tables: [], counts: {} })
            : fakeClient({ tables: ['users'], counts: { users: 2 } });
    };
    const out = await migrate({
        sourceUrl: 'postgres://u:p@source:5432/db',
        targetUrl: 'postgres://u:p@target:5432/db',
        clientFactory,
        spawnFn: fakeSpawn,
        fs: fakeFs,
    });
    assert.equal(out.ok, true);
    assert.equal(out.rows, 2);
    assert.deepEqual(out.tables, { users: 2 });
});

test('migrate rechaza destino no vacío', async () => {
    const clientFactory = (url) => url.includes('source')
        ? fakeClient({ tables: ['users'], counts: { users: 2 } })
        : fakeClient({ tables: ['users'], counts: { users: 2 } });
    await assert.rejects(
        migrate({ sourceUrl: 'postgres://u:p@source/db', targetUrl: 'postgres://u:p@target/db', clientFactory, spawnFn: fakeSpawn, fs: fakeFs }),
        /destino no está vacío/
    );
});

test('migrate detecta conteos distintos', async () => {
    let targetCalls = 0;
    const clientFactory = (url) => {
        if (url.includes('source')) return fakeClient({ tables: ['users'], counts: { users: 2 } });
        targetCalls++;
        return targetCalls === 1
            ? fakeClient({ tables: [], counts: {} })
            : fakeClient({ tables: ['users'], counts: { users: 1 } });
    };
    await assert.rejects(
        migrate({ sourceUrl: 'postgres://u:p@source/db', targetUrl: 'postgres://u:p@target/db', clientFactory, spawnFn: fakeSpawn, fs: fakeFs }),
        /Conteos distintos/
    );
});

test('migrate rechaza la misma base y URLs inválidas', async () => {
    await assert.rejects(
        migrate({ sourceUrl: 'postgres://u:p@host/db', targetUrl: 'postgres://u:p@host/db', spawnFn: fakeSpawn, fs: fakeFs }),
        /misma base/
    );
    await assert.rejects(
        migrate({ sourceUrl: 'https://host/db', targetUrl: 'postgres://u:p@host/db', spawnFn: fakeSpawn, fs: fakeFs }),
        /postgres/
    );
});
