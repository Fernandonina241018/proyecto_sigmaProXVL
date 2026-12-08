// Timeout por área: 15 min en Validaciones, 5 min en el resto.
// Salida del módulo al expirar (hide + clearArea + login).
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { describe, test, expect, vi, beforeEach } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');
const SRC = readFileSync(join(core, 'auth.js'), 'utf-8');

function loadAuth(area) {
  const store = {};
  const els = {};
  const sandbox = {
    console,
    API_URL: '',
    Date: globalThis.Date,
    setTimeout: (...a) => globalThis.setTimeout(...a),
    clearTimeout: (...a) => globalThis.clearTimeout(...a),
    setInterval: (...a) => globalThis.setInterval(...a),
    clearInterval: (...a) => globalThis.clearInterval(...a),
    sessionStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    document: {
      getElementById: (id) => els[id] || null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: () => {
        const el = { id: '', className: '', innerHTML: '', style: {}, appendChild: () => {} };
        return el;
      },
      body: { appendChild: (el) => { els[el.id] = el; } },
      fullscreenElement: null,
      exitFullscreen: vi.fn(() => Promise.resolve()),
    },
    AreaSelect: { getArea: () => area, clearArea: vi.fn() },
    Validaciones: { hide: vi.fn() },
    fetch: () => Promise.reject(new Error('sin red')),
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox);
  const Auth = vm.runInContext('Auth', sandbox);
  return { sb: sandbox, store, Auth, els };
}

describe('timeout por área', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test('15 min en validaciones, 5 min en estadística', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00'));
    const { store, Auth } = loadAuth('validaciones');
    store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: new Date('2026-09-30T12:00:30').getTime() });
    Auth.keepAlive();
    expect(JSON.parse(store.auth_session).expiresAt).toBe(new Date('2026-09-30T12:15:00').getTime());

    const e2 = loadAuth('estadistica');
    e2.store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: new Date('2026-09-30T12:00:30').getTime() });
    e2.Auth.keepAlive();
    expect(JSON.parse(e2.store.auth_session).expiresAt).toBe(new Date('2026-09-30T12:05:00').getTime());
  });

  test('una sesión ya vencida no revive al volver a la pestaña', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00'));
    const { store, Auth } = loadAuth('validaciones');
    store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: Date.now() - 60000 });
    // El DOM mínimo del test no puede pintar el login v2; lo que importa es
    // que la sesión muerta se borre en vez de extenderse.
    try { Auth.keepAlive(); } catch (_e) {}
    expect(store.auth_session).toBeUndefined();
    expect(Auth.isAuthenticated()).toBeFalsy();
  });

  test('expire(): el token muerto cierra la sesión una sola vez', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00'));
    const { store, Auth } = loadAuth('validaciones');
    store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: Date.now() + 60000 });
    // El DOM mínimo no pinta el login v2; importa que la sesión se borre.
    try { Auth.expire(); } catch (_e) {}
    expect(store.auth_session).toBeUndefined();
    try { Auth.expire(); } catch (_e) {} // segunda petición en vuelo: no-op
    expect(store.auth_session).toBeUndefined();
  });

  test('expirar sale de pantalla completa antes de mostrar el login', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00'));
    const { Auth, sb, store } = loadAuth('estadistica');
    store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: Date.now() + 60000 });
    sb.document.fullscreenElement = { id: 'firmaPreview' };
    try { Auth.expire(); } catch (_e) {}
    expect(sb.document.exitFullscreen).toHaveBeenCalledTimes(1);
  });

  test('el aviso de expiración vive fuera del login y se muestra antes de expirar', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00'));
    const { store, Auth, els } = loadAuth('estadistica');
    store.auth_session = JSON.stringify({ username: 'a', role: 'admin', expiresAt: new Date('2026-09-30T12:00:30').getTime() });
    Auth.keepAlive();
    expect(els['auth-timeout-warn']).toBeUndefined();

    vi.advanceTimersByTime(4 * 60 * 1000 + 1000);
    const warn = els['auth-timeout-warn'];
    expect(warn).toBeTruthy();
    expect(warn.style.opacity).toBe('1');

    Auth.keepAlive();
    expect(warn.style.opacity).toBe('0');
  });

  test('configuración y salida del módulo en el código', () => {
    expect(SRC).toContain('VALIDACIONES_TIMEOUT_MS: 15 * 60 * 1000');
    expect(SRC).toContain("AreaSelect.getArea() === 'validaciones'");
    expect(SRC).toContain('_salirDeValidaciones');
    expect(SRC).toContain('Validaciones.hide');
    expect(SRC).toContain('AreaSelect.clearArea');
    expect(SRC).toContain("addEventListener('sigma-area'");
    // _expireSession sale del módulo antes de mostrar el login
    const iExp = SRC.indexOf('function _expireSession');
    const iSalir = SRC.indexOf('_salirDeValidaciones(); _clearSession(); showLogin');
    expect(iExp).toBeGreaterThan(-1);
    expect(iSalir).toBeGreaterThan(iExp);
  });
});
