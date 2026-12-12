'use strict';
// Configuración de despliegue: normalización, precedencia y persistencia.
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const cfg = require('../deployment-config');

const BASE = {
    corsOrigins: ['https://app.example.com'],
    cookieSameSite: 'none',
    webauthnRpId: 'example.com',
    webauthnOrigins: ['https://app.example.com'],
    mlServiceUrl: 'https://ml.example.com',
};

beforeEach(() => {
    cfg.reset();
});
afterEach(() => {
    cfg.reset();
});

test('normaliza orígenes y URL del ML sin ruta', () => {
    const { value, errors } = cfg.normalizeConfig({
        corsOrigins: ['https://app.example.com/', 'https://app.example.com'],
        mlServiceUrl: 'https://ml.example.com/',
        cookieSameSite: 'LAX',
        webauthnRpId: 'EXAMPLE.COM',
        webauthnOrigins: ['https://app.example.com/'],
    }, BASE);
    assert.deepEqual(errors, []);
    assert.deepEqual(value.corsOrigins, ['https://app.example.com']);
    assert.equal(value.mlServiceUrl, 'https://ml.example.com');
    assert.equal(value.cookieSameSite, 'lax');
    assert.equal(value.webauthnRpId, 'example.com');
    assert.deepEqual(value.webauthnOrigins, ['https://app.example.com']);
});

test('rechaza CORS con ruta, sameSite inválido y RP con esquema', () => {
    const { errors } = cfg.normalizeConfig({
        corsOrigins: ['https://app.example.com/login'],
        cookieSameSite: 'cross-site',
        webauthnRpId: 'https://example.com',
    }, BASE);
    assert.equal(errors.length, 3);
});

test('el origen WebAuthn debe pertenecer al RP ID', () => {
    const { errors } = cfg.normalizeConfig({
        webauthnOrigins: ['https://otro.example.net'],
    }, BASE);
    assert.ok(errors.some((e) => e.includes('no pertenece')));
});

test('pick solo conserva claves de despliegue', () => {
    assert.deepEqual(cfg.pick({ corsOrigins: [], databaseUrl: 'x', foo: 1 }), { corsOrigins: [] });
});

test('load mezcla env + tabla y save persiste solo claves permitidas', async () => {
    const calls = [];
    const db = {
        getDeploymentSettings: async () => ({ corsOrigins: ['https://app.example.com'], cookieSameSite: 'lax', databaseUrl: 'no-guardar' }),
        saveDeploymentSettings: async (data) => { calls.push(data); return data; },
    };
    await cfg.load(db);
    assert.deepEqual(cfg.get().corsOrigins, ['https://app.example.com']);
    assert.equal(cfg.get().cookieSameSite, 'lax');
    assert.equal(cfg.get().webauthnRpId, process.env.WEBAUTHN_RP_ID || 'localhost');

    await cfg.save(db, { corsOrigins: ['https://nuevo.example.com'], databaseUrl: 'x' });
    assert.deepEqual(calls[0], { corsOrigins: ['https://nuevo.example.com'] });
    assert.deepEqual(cfg.get().corsOrigins, ['https://nuevo.example.com']);
});

test('un valor guardado inválido no rompe el arranque: cae al env', async () => {
    const db = { getDeploymentSettings: async () => ({ cookieSameSite: 'invalido' }) };
    await cfg.load(db);
    assert.equal(cfg.get().cookieSameSite, (process.env.COOKIE_SAMESITE || 'none').toLowerCase());
});
