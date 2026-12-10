'use strict';

// Opciones de la cookie de sesión.
// `COOKIE_SAMESITE=none` mantiene la beta cross-origen (GitHub Pages → Fly).
// Al servir frontend y backend bajo el mismo origen, usar `lax` o `strict`.
const SAME_SITE = ['none', 'lax', 'strict'];

function cookieSameSite(env) {
    const v = String((env && env.COOKIE_SAMESITE) || 'none').toLowerCase();
    return SAME_SITE.includes(v) ? v : 'none';
}

function cookieBase(env) {
    return { httpOnly: true, secure: true, sameSite: cookieSameSite(env) };
}

function cookieOptions(env) {
    return Object.assign(cookieBase(env), { maxAge: 8 * 60 * 60 * 1000 });
}

module.exports = { cookieSameSite, cookieBase, cookieOptions };
