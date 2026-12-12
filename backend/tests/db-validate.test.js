'use strict';
// Validación de una DB candidata: solo formato y conexión, sin escribir.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isPostgresUrl, checkDatabase } = require('../db-validate');

test('acepta postgres:// y postgresql://', () => {
    assert.equal(isPostgresUrl('postgres://u:p@localhost:5432/db'), true);
    assert.equal(isPostgresUrl('postgresql://u:p@localhost:5432/db'), true);
});

test('rechaza otros esquemas y URLs inválidas', () => {
    assert.equal(isPostgresUrl('mysql://u:p@localhost/db'), false);
    assert.equal(isPostgresUrl('https://localhost/db'), false);
    assert.equal(isPostgresUrl('no-es-url'), false);
    assert.equal(isPostgresUrl(''), false);
});

test('una URL no PostgreSQL no intenta conectar', async () => {
    const out = await checkDatabase('https://localhost/db');
    assert.equal(out.ok, false);
    assert.match(out.error, /postgres/);
});
