// Configuración de despliegue: una sola URL de backend, con override previo
// y fallback seguro para no dejar la beta sin API si config.js no carga.
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { describe, test, expect } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const configSrc = readFileSync(join(root, 'js', 'core', 'config.js'), 'utf-8');
const utilsSrc = readFileSync(join(root, 'js', 'core', 'utils.js'), 'utf-8');

function loadConfig(hostname, override) {
  const window = { location: { hostname }, SIGMA_CONFIG: override };
  const sandbox = { window, console };
  vm.createContext(sandbox);
  vm.runInContext(configSrc, sandbox);
  return window.SIGMA_CONFIG;
}

function loadApiUrl(hostname, cfg) {
  const window = { location: { hostname }, SIGMA_CONFIG: cfg, __cargarScript: () => {} };
  const sandbox = {
    window,
    console,
    location: { search: '' },
    document: { querySelector: () => null, createElement: () => ({}) },
    setTimeout,
    clearTimeout,
    AbortController,
    fetch: async () => ({ ok: false }),
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(utilsSrc, sandbox);
  return vm.runInContext('API_URL', sandbox);
}

describe('config de API', () => {
  test('local usa localhost:3000', () => {
    expect(loadConfig('localhost').API_URL).toBe('http://localhost:3000');
    expect(loadConfig('127.0.0.1').API_URL).toBe('http://localhost:3000');
  });

  test('producción mantiene el backend actual de la beta', () => {
    expect(loadConfig('fernandonina241018.github.io').API_URL)
      .toBe('https://sigmaproxvl-backend.fly.dev');
  });

  test('un override previo del hosting manda', () => {
    expect(loadConfig('app.ejemplo.com', { API_URL: 'https://api.ejemplo.com' }).API_URL)
      .toBe('https://api.ejemplo.com');
  });

  test('utils.js consume la URL de config.js', () => {
    expect(loadApiUrl('app.ejemplo.com', { API_URL: 'https://api.ejemplo.com' }))
      .toBe('https://api.ejemplo.com');
  });

  test('si config.js falta, utils.js conserva el fallback de la beta', () => {
    expect(loadApiUrl('fernandonina241018.github.io', undefined))
      .toBe('https://sigmaproxvl-backend.fly.dev');
    expect(loadApiUrl('localhost', undefined)).toBe('http://localhost:3000');
  });
});
