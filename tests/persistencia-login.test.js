// Persistencia de página/hoja activa por usuario entre logins.
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { describe, test, expect } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');

function loadHarness() {
  const store = {};
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    Auth: { getSession: () => ({ username: 'u' }) },
    showToast: () => {},
    updateAnalisisDatasetBadge: () => {},
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(core, 'StorageScope.js'), 'utf-8'), sandbox);
  vm.runInContext(readFileSync(join(core, 'indexx-globals.js'), 'utf-8'), sandbox);
  return { sandbox, store };
}

describe('persistencia de página y hoja activa', () => {
  test('guarda la hoja activa y la restaura al volver a entrar', () => {
    const { sandbox, store } = loadHarness();
    vm.runInContext(`
      trabajoSheets = [
        { name:'Hoja1', headers:['A'], rows:[['1']], locked:false },
        { name:'Hoja2', headers:['A'], rows:[['2']], locked:false }
      ];
      trabajoActiveSheetIndex = 1;
      datosCurrentData = null;
      _persistAllData();
    `, sandbox);

    expect(JSON.parse(store['sigmaPro_activeSheet::u'])).toBe('Hoja2');

    vm.runInContext(`
      trabajoSheets = _defaultTrabajoSheets();
      trabajoActiveSheetIndex = 0;
      _restoreAllData();
    `, sandbox);

    expect(vm.runInContext('trabajoSheets.length', sandbox)).toBe(2);
    expect(vm.runInContext('trabajoSheets[trabajoActiveSheetIndex].name', sandbox)).toBe('Hoja2');
  });

  test('las claves nuevas quedan dentro del scope por usuario', () => {
    const { sandbox } = loadHarness();
    const keys = vm.runInContext('StorageScope.KNOWN_KEYS', sandbox);
    expect(keys).toContain('sigmaPro_lastPage');
    expect(keys).toContain('sigmaPro_activeSheet');
  });
});
