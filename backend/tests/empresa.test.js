'use strict';
// Clave de empresa: normalización para usarla como tenant en el futuro.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEmpresa } = require('../empresa');

test('vacío o ausente usa general', () => {
    assert.equal(normalizeEmpresa(''), 'general');
    assert.equal(normalizeEmpresa(null), 'general');
    assert.equal(normalizeEmpresa(undefined), 'general');
});

test('normaliza a slug estable', () => {
    assert.equal(normalizeEmpresa('Laboratorio Ñandú'), 'laboratorio-nandu');
    assert.equal(normalizeEmpresa('  LAB_A  '), 'lab_a');
    assert.equal(normalizeEmpresa('empresa--x'), 'empresa--x');
});

test('rechaza valores sin caracteres utilizables', () => {
    assert.equal(normalizeEmpresa('!!!'), null);
    assert.equal(normalizeEmpresa('---'), null);
});

test('limita la longitud a 64', () => {
    assert.equal(normalizeEmpresa('a'.repeat(80)).length, 64);
});
