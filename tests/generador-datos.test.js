import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import vm from 'vm';
import { Window } from 'happy-dom';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');
const G = require('../js/core/generador-datos.js');

function rng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7FFFFFFF;
    return s / 0x7FFFFFFF;
  };
}

function muestra(id, params, n = 5000) {
  const r = rng(42);
  const xs = [];
  for (let i = 0; i < n; i++) xs.push(G.muestrear(id, params, r));
  return xs;
}

function mediaVar(xs) {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const variance = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
  return { mean, variance };
}

describe('GeneradorDatos: catálogo y curvas', () => {
  test('contiene las 6 existentes y las 9 nuevas con metadata completa', () => {
    expect(G.orden).toHaveLength(15);
    ['normal', 'uniform', 'lognormal', 'exponential', 't', 'beta'].forEach((id) => expect(G.catalogo[id]).toBeTruthy());
    ['gamma', 'weibull', 'chi2', 'f', 'cauchy', 'poisson', 'binomial', 'geometric', 'bernoulli'].forEach((id) => {
      const d = G.catalogo[id];
      expect(d, id).toBeTruthy();
      expect(d.nombre).toBeTruthy();
      expect(d.desc).toBeTruthy();
      expect(d.nm).toBeTruthy();
      expect(Array.isArray(d.params)).toBe(true);
      expect(d.params.length).toBeGreaterThan(0);
      expect(d.sf(Object.fromEntries(d.params.map((p) => [p.id, p.v])))).toBeTruthy();
    });
  });

  test('clasifica continuas y discretas', () => {
    expect(G.orden.filter((id) => G.esDiscreta(id))).toEqual(['poisson', 'binomial', 'geometric', 'bernoulli']);
    expect(G.orden.filter((id) => !G.esDiscreta(id))).toHaveLength(11);
  });

  test('cada distribución produce una curva de vista previa finita', () => {
    G.orden.forEach((id) => {
      const p = Object.fromEntries(G.catalogo[id].params.map((x) => [x.id, x.v]));
      const pts = G.curva(id, p);
      expect(pts.length, id).toBeGreaterThanOrEqual(2);
      pts.forEach(([x, y]) => {
        expect(Number.isFinite(x), `${id} x`).toBe(true);
        expect(Number.isFinite(y), `${id} y`).toBe(true);
      });
    });
  });
});

describe('GeneradorDatos: muestreo', () => {
  test('Gamma(α=2, θ=1): media 2, varianza 2, valores positivos', () => {
    const xs = muestra('gamma', { al: 2, sc: 1 });
    const { mean, variance } = mediaVar(xs);
    expect(xs.every((x) => x > 0)).toBe(true);
    expect(mean).toBeCloseTo(2, 0);
    expect(mean).toBeGreaterThan(1.8);
    expect(mean).toBeLessThan(2.2);
    expect(variance).toBeGreaterThan(1.5);
    expect(variance).toBeLessThan(2.5);
  });

  test('Weibull(k=2, λ=1): media ≈ 0.886 y valores positivos', () => {
    const xs = muestra('weibull', { k: 2, sc: 1 });
    const { mean } = mediaVar(xs);
    expect(xs.every((x) => x > 0)).toBe(true);
    expect(mean).toBeCloseTo(0.886, 1);
    expect(mean).toBeGreaterThan(0.75);
    expect(mean).toBeLessThan(1.0);
  });

  test('Chi-cuadrado(df=5): media 5, varianza 10', () => {
    const xs = muestra('chi2', { df: 5 });
    const { mean, variance } = mediaVar(xs);
    expect(xs.every((x) => x > 0)).toBe(true);
    expect(mean).toBeGreaterThan(4.5);
    expect(mean).toBeLessThan(5.5);
    expect(variance).toBeGreaterThan(8);
    expect(variance).toBeLessThan(12);
  });

  test('F(df1=5, df2=10): media teórica 1.25 y valores positivos', () => {
    const xs = muestra('f', { df1: 5, df2: 10 });
    const { mean } = mediaVar(xs);
    expect(xs.every((x) => x > 0)).toBe(true);
    expect(mean).toBeGreaterThan(1.0);
    expect(mean).toBeLessThan(1.5);
  });

  test('Cauchy(x0=0, γ=1): mediana ≈ 0 y valores finitos', () => {
    const xs = muestra('cauchy', { loc: 0, sc: 1 }).sort((a, b) => a - b);
    expect(xs.every(Number.isFinite)).toBe(true);
    expect(Math.abs(xs[Math.floor(xs.length / 2)])).toBeLessThan(0.25);
    expect(xs[xs.length - 1] - xs[0]).toBeGreaterThan(10);
  });

  test('Poisson(λ=4): enteros ≥ 0 con media y varianza ≈ 4', () => {
    const xs = muestra('poisson', { lam: 4 });
    const { mean, variance } = mediaVar(xs);
    expect(xs.every((x) => Number.isInteger(x) && x >= 0)).toBe(true);
    expect(mean).toBeGreaterThan(3.7);
    expect(mean).toBeLessThan(4.3);
    expect(variance).toBeGreaterThan(3.4);
    expect(variance).toBeLessThan(4.6);
  });

  test('Binomial(n=10, p=0.5): enteros 0..10 con media 5', () => {
    const xs = muestra('binomial', { n: 10, p: 0.5 });
    const { mean } = mediaVar(xs);
    expect(xs.every((x) => Number.isInteger(x) && x >= 0 && x <= 10)).toBe(true);
    expect(mean).toBeGreaterThan(4.7);
    expect(mean).toBeLessThan(5.3);
  });

  test('Geométrica(p=0.3): enteros ≥ 1 con media ≈ 3.33', () => {
    const xs = muestra('geometric', { p: 0.3 });
    const { mean } = mediaVar(xs);
    expect(xs.every((x) => Number.isInteger(x) && x >= 1)).toBe(true);
    expect(mean).toBeGreaterThan(3.0);
    expect(mean).toBeLessThan(3.7);
  });

  test('Bernoulli(p=0.3): solo 0/1 con proporción ≈ 0.3', () => {
    const xs = muestra('bernoulli', { p: 0.3 });
    const { mean } = mediaVar(xs);
    expect(xs.every((x) => x === 0 || x === 1)).toBe(true);
    expect(mean).toBeGreaterThan(0.25);
    expect(mean).toBeLessThan(0.35);
  });
});

describe('Generar datos: integración del modal', () => {
  function cargarModal() {
    const window = new Window();
    const document = window.document;
    const sheets = [];
    const sandbox = {
      console, window, document,
      DOMParser: window.DOMParser,
      localStorage: window.localStorage,
      sessionStorage: window.sessionStorage,
      setTimeout, clearTimeout, setInterval, clearInterval,
      showToast: () => {},
      escapeHtml: (s) => String(s),
      pushUndo: () => {},
      _persistAllData: () => {},
      invalidarAnalisisPorCambioDeFoco: () => {},
      loadPage: () => {},
      trabajoSheets: sheets,
      trabajoActiveSheetIndex: 0,
      trabajoActiveCell: { row: 0, col: 0 },
      trabajoPage: 0,
    };
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    vm.createContext(sandbox);
    sandbox.document = document;
    vm.runInContext(readFileSync(join(core, 'generador-datos.js'), 'utf-8'), sandbox);
    vm.runInContext(readFileSync(join(core, 'indexx-trabajo.js'), 'utf-8'), sandbox);
    return { sandbox, document, window, sheets };
  }

  test('el select agrupa continuas/discretas y genera enteros para Poisson', () => {
    const { document, window, sandbox, sheets } = cargarModal();
    vm.runInContext('generateSampleData()', sandbox);
    const select = document.getElementById('gdDistType');
    expect(select).toBeTruthy();
    expect(select.querySelectorAll('option')).toHaveLength(15);
    expect(Array.from(select.querySelectorAll('optgroup')).map((g) => g.getAttribute('label'))).toEqual(['Continuas', 'Discretas']);
    select.value = 'poisson';
    select.dispatchEvent(new window.Event('change'));
    expect(document.getElementById('gdDistType').value).toBe('poisson');
    expect(document.getElementById('gdP_lam')).toBeTruthy();
    expect(document.getElementById('gdOutR').disabled).toBe(true);
    expect(document.getElementById('gdCorR').disabled).toBe(true);
    expect(document.getElementById('gdDecV').disabled).toBe(true);
    document.getElementById('gdNVal').value = '25';
    document.getElementById('gdColsVal').value = '2';
    document.getElementById('gdGenBtn').click();
    expect(sheets).toHaveLength(1);
    expect(sheets[0].rows).toHaveLength(25);
    expect(sheets[0].rows.every((row) => row.every((v) => Number.isInteger(v) && v >= 0))).toBe(true);
  });
});
