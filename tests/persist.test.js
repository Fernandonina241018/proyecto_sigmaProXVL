import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');

function loadGlobalsHarness() {
  const store = {};
  const calls = { saveGallery: 0, badge: 0 };
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    _V: { gallery: [] },
    _V_saveGallery: () => { calls.saveGallery++; },
    updateAnalisisDatasetBadge: () => { calls.badge++; },
    showToast: () => {},
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(core, 'indexx-globals.js'), 'utf-8'), sandbox);
  return { sandbox, store, calls };
}

describe('_persistAllData (fuente única / desacople galería)', () => {
  test('persiste trabajoSheets sin llamar a _V_saveGallery', () => {
    const { sandbox, store, calls } = loadGlobalsHarness();
    vm.runInContext('trabajoSheets', sandbox); // existe
    vm.runInContext('_persistAllData()', sandbox);
    expect(store['sigmaPro_trabajoSheets']).toBeDefined();
    expect(JSON.parse(store['sigmaPro_trabajoSheets'])).toHaveLength(1);
    // La galería se auto-persiste en cada mutación (save/del/batch/load);
    // _persistAllData NO debe reescribirla en cada edición de celda.
    expect(calls.saveGallery).toBe(0);
    expect(calls.badge).toBe(1);
  });
});

describe('_restoreAllData', () => {
  test('restaura trabajoSheets desde localStorage', () => {
    const { sandbox } = loadGlobalsHarness();
    vm.runInContext(
      `localStorage.setItem('sigmaPro_trabajoSheets', JSON.stringify([{name:'X',headers:['A'],rows:[['1']],locked:true}])); _restoreAllData();`,
      sandbox
    );
    const name = vm.runInContext('trabajoSheets[0].name', sandbox);
    expect(name).toBe('X');
  });
});

describe('_undoLimitForCells (undo adaptativo)', () => {
  test('datasets pequeños mantienen 30 niveles', () => {
    const { sandbox } = loadGlobalsHarness();
    expect(vm.runInContext('_undoLimitForCells(1000)', sandbox)).toBe(30);
    expect(vm.runInContext('_undoLimitForCells(50000)', sandbox)).toBe(30);
  });

  test('datasets medianos bajan a 15 niveles', () => {
    const { sandbox } = loadGlobalsHarness();
    expect(vm.runInContext('_undoLimitForCells(50001)', sandbox)).toBe(15);
    expect(vm.runInContext('_undoLimitForCells(200000)', sandbox)).toBe(15);
  });

  test('datasets grandes bajan a 8 niveles', () => {
    const { sandbox } = loadGlobalsHarness();
    expect(vm.runInContext('_undoLimitForCells(200001)', sandbox)).toBe(8);
    expect(vm.runInContext('_undoLimitForCells(1000000)', sandbox)).toBe(8);
  });

describe('_persistAllData — fallback de cuota FIFO', () => {
  test('si la cuota falla, delega en el evictor de la dataset más antigua', () => {
    const { sandbox } = loadGlobalsHarness();
    vm.runInContext(`trabajoSheets = [
      {name:'Hoja1', headers:['A'], rows:[['']], locked:false},
      {name:'old', sourceName:'old', headers:['A'], rows:[['1']], locked:true},
      {name:'new', sourceName:'new', headers:['A'], rows:[['2']], locked:true}
    ];`, sandbox);
    vm.runInContext(`function _evictOldestDatasetSheet() {
      var i = trabajoSheets.findIndex(function (sh) { return sh && sh.sourceName && sh.name === 'old'; });
      if (i < 0) return null;
      return trabajoSheets.splice(i, 1)[0];
    }`, sandbox);
    let attempts = 0;
    const originalSet = sandbox.localStorage.setItem;
    sandbox.localStorage.setItem = (k, v) => {
      if (k === 'sigmaPro_trabajoSheets' && attempts++ < 3) {
        const e = new Error('quota');
        e.name = 'QuotaExceededError';
        throw e;
      }
      originalSet(k, v);
    };
    sandbox.showToast = () => {};
    vm.runInContext('_persistAllData()', sandbox);
    const names = sandbox.trabajoSheets.map((s) => s.name);
    expect(names).toContain('new');
    expect(names).not.toContain('old');
    expect(names).toContain('Hoja1');
  });
});
});
