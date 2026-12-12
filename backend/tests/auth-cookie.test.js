'use strict';
// Cookie de sesión: la beta sigue en SameSite=None; el día de la migración
// a un solo origen se cambia por env sin tocar código.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cookieSameSite, cookieBase, cookieOptions } = require('../auth-cookie');

test('sin COOKIE_SAMESITE mantiene la beta cross-origen (none)', () => {
    assert.equal(cookieSameSite({}), 'none');
    assert.equal(cookieSameSite(undefined), 'none');
});

test('acepta lax y strict para single-origin', () => {
    assert.equal(cookieSameSite({ COOKIE_SAMESITE: 'lax' }), 'lax');
    assert.equal(cookieSameSite({ COOKIE_SAMESITE: 'STRICT' }), 'strict');
});

test('un valor inválido cae a none sin romper la sesión', () => {
    assert.equal(cookieSameSite({ COOKIE_SAMESITE: 'cross-site' }), 'none');
});

test('el override del panel manda sobre el env', () => {
    assert.equal(cookieSameSite({ COOKIE_SAMESITE: 'none' }, 'lax'), 'lax');
    assert.equal(cookieOptions({ COOKIE_SAMESITE: 'none' }, 'strict').sameSite, 'strict');
});

test('la cookie conserva httpOnly/secure y la expiración de 8 h', () => {
    const base = cookieBase({ COOKIE_SAMESITE: 'lax' });
    assert.deepEqual(base, { httpOnly: true, secure: true, sameSite: 'lax' });
    const opts = cookieOptions({ COOKIE_SAMESITE: 'strict' });
    assert.equal(opts.sameSite, 'strict');
    assert.equal(opts.maxAge, 8 * 60 * 60 * 1000);
    assert.equal(opts.httpOnly, true);
    assert.equal(opts.secure, true);
    assert.equal('maxAge' in base, false, 'clearCookie no debe heredar maxAge');
});
