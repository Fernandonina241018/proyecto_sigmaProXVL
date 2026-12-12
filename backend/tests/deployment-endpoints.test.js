'use strict';
// Fase 1: los endpoints de configuración de despliegue son solo admin y el
// apply no acepta databaseUrl (la migración real va por runbook).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SERVER = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

test('los tres endpoints existen y exigen admin', () => {
    assert.match(SERVER, /app\.get\('\/api\/admin\/deployment',\s*requireAuth,\s*requireAdmin/);
    assert.match(SERVER, /app\.post\('\/api\/admin\/deployment\/validate',\s*requireAuth,\s*requireAdmin/);
    assert.match(SERVER, /app\.post\('\/api\/admin\/deployment\/apply',\s*requireAuth,\s*requireAdmin/);
});

test('la migración de datos es admin-only y tiene estado', () => {
    assert.match(SERVER, /app\.post\('\/api\/admin\/deployment\/migrate',\s*requireAuth,\s*requireAdmin/);
    assert.match(SERVER, /app\.get\('\/api\/admin\/deployment\/migrate\/:id',\s*requireAuth,\s*requireAdmin/);
    assert.match(SERVER, /DEPLOYMENT_MIGRATION_STARTED/);
    assert.match(SERVER, /DEPLOYMENT_MIGRATION_FINISHED/);
});

test('apply rechaza databaseUrl y remite a la migración', () => {
    assert.match(SERVER, /databaseUrl no se aplica en Fase 1/);
    assert.match(SERVER, /restartRequired:\s*true/);
});

test('CORS, cookie, WebAuthn y ML consumen deploymentConfig', () => {
    assert.match(SERVER, /deploymentConfig\.get\(\)\.corsOrigins/);
    assert.match(SERVER, /cookieOptions\(process\.env,\s*deploymentConfig\.get\(\)\.cookieSameSite\)/);
    assert.match(SERVER, /function webauthnRpId\(\)\s*\{\s*return deploymentConfig\.get\(\)\.webauthnRpId/);
    assert.match(SERVER, /target:\s*\(\)\s*=>\s*deploymentConfig\.get\(\)\.mlServiceUrl/);
});
