import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import vm from 'vm';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');
const G = require('../js/core/generador-datos.js');
const A = require('../js/core/ajuste-distribuciones.js');

function rng(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7FFFFFFF;
    return s / 0x7FFFFFFF;
  };
}

function muestra(id, params, n) {
  const r = rng(11);
  const xs = [];
  for (let i = 0; i < n; i++) xs.push(G.muestrear(id, params, r));
  return xs;
}

const CASOS = [
  ['normal', { mu: 50, sig: 10 }, 300],
  ['uniform', { umin: 0, umax: 100 }, 300],
  ['lognormal', { lmu: 0, lsig: 0.5 }, 300],
  ['exponential', { lam: 0.2 }, 300],
  ['t', { df: 8, loc: 0 }, 300],
  ['beta', { al: 2, be: 5 }, 300],
  ['gamma', { al: 3, sc: 2 }, 300],
  ['weibull', { k: 2.5, sc: 10 }, 300],
  ['chi2', { df: 5 }, 300],
  ['f', { df1: 8, df2: 12 }, 300],
  ['cauchy', { loc: 0, sc: 1 }, 300],
  ['poisson', { lam: 4 }, 500],
  ['binomial', { n: 10, p: 0.4 }, 500],
  ['geometric', { p: 0.3 }, 500],
  ['bernoulli', { p: 0.3 }, 500],
];

describe('AjusteDistribuciones: las 15 distribuciones del generador', () => {
  test.each(CASOS)('%s ajusta por MLE sin errores y devuelve sus campos', (id, params, n) => {
    const xs = muestra(id, params, n);
    const r = A.ajustar(xs, id, 0.05);
    expect(r.error).toBeUndefined();
    expect(r.distribucion).toBe(id);
    expect(r.n).toBe(n);
    expect(r.parametros.length).toBeGreaterThan(0);
    expect(Number.isFinite(r.logLik)).toBe(true);
    expect(Number.isFinite(r.aic)).toBe(true);
    expect(Number.isFinite(r.bic)).toBe(true);
    expect(typeof r.ajusteAceptado).toBe('boolean');
    expect(typeof r.interpretacion).toBe('string');
    if (r.familia === 'discreta') {
      expect(r.estadisticoKS).toBeNull();
      expect(r.estadisticoAD).toBeNull();
      expect(Number.isFinite(r.estadisticoChi2)).toBe(true);
      expect(Number.isFinite(r.valorPChi2)).toBe(true);
    } else {
      expect(Number.isFinite(r.estadisticoKS)).toBe(true);
      expect(Number.isFinite(r.valorPKS)).toBe(true);
      expect(Number.isFinite(r.estadisticoAD)).toBe(true);
      expect(Number.isFinite(r.valorPAD)).toBe(true);
    }
  });

  test('recupera parámetros conocidos en las familias analíticas', () => {
    const normal = A.ajustar(muestra('normal', { mu: 50, sig: 10 }, 300), 'normal');
    expect(Math.abs(normal.parametros[0].valor - 50)).toBeLessThan(2);
    expect(Math.abs(normal.parametros[1].valor - 10)).toBeLessThan(2);

    const gamma = A.ajustar(muestra('gamma', { al: 3, sc: 2 }, 300), 'gamma');
    expect(gamma.parametros[0].valor).toBeGreaterThan(2.2);
    expect(gamma.parametros[0].valor).toBeLessThan(4.2);
    expect(gamma.parametros[1].valor).toBeGreaterThan(1.3);
    expect(gamma.parametros[1].valor).toBeLessThan(2.8);

    const weibull = A.ajustar(muestra('weibull', { k: 2.5, sc: 10 }, 300), 'weibull');
    expect(weibull.parametros[0].valor).toBeGreaterThan(1.8);
    expect(weibull.parametros[0].valor).toBeLessThan(3.5);
    expect(weibull.parametros[1].valor).toBeGreaterThan(8.5);
    expect(weibull.parametros[1].valor).toBeLessThan(11.5);

    const poisson = A.ajustar(muestra('poisson', { lam: 4 }, 500), 'poisson');
    expect(poisson.parametros[0].valor).toBeGreaterThan(3.5);
    expect(poisson.parametros[0].valor).toBeLessThan(4.5);
  });

  test('errores de dominio claros y validación de n', () => {
    expect(A.ajustar([1, 2, 3], 'normal').error).toMatch(/al menos 10/);
    expect(A.ajustar([-1, ...Array(15).fill(1)], 'gamma').error).toMatch(/> 0/);
    expect(A.ajustar([1.2, ...Array(15).fill(1.5)], 'poisson').error).toMatch(/enteros/);
    expect(A.ajustar([0, ...Array(15).fill(0.5)], 'beta').error).toMatch(/entre 0 y 1/);
    expect(A.ajustar(Array(15).fill(1), 'inventada').error).toMatch(/no soportada/);
  });
});

describe('Ajuste de Distribución (MLE): integración en Análisis', () => {
  test('el catálogo declara la entrada, 15 opciones y salidas', () => {
    const cfg = globalThis.ESTADISTICOS_CONFIG['Ajuste de Distribución (MLE)'];
    expect(cfg).toBeTruthy();
    expect(cfg.seccion).toBe('hipotesis');
    expect(cfg.paramConfig[0].options).toHaveLength(15);
    expect(cfg.salidas).toContain('parametros');
    expect(cfg.salidas).toContain('ajusteAceptado');
  });

  test('ejecutarAnalisis y generarHTML muestran el ajuste sin fallback', () => {
    vm.runInThisContext(readFileSync(join(core, 'EstadisticaDescriptiva.js'), 'utf-8'));
    globalThis.__AjusteED = vm.runInThisContext('EstadisticaDescriptiva');
    const ED = globalThis.__AjusteED;
    const xs = muestra('normal', { mu: 10, sig: 2 }, 40);
    const data = { headers: ['X'], data: xs.map((x) => ({ X: x })), rowCount: xs.length };
    const res = ED.ejecutarAnalisis(data, ['Ajuste de Distribución (MLE)'], {
      'Ajuste de Distribución (MLE)': { numericCol: 'X', distribucion: 'normal', nivelAlfa: 0.05 },
    });
    const out = res.resultados['Ajuste de Distribución (MLE)'].X;
    expect(out.error).toBeUndefined();
    expect(out.n).toBe(40);
    expect(Number.isFinite(out.valorPKS)).toBe(true);
    const html = ED.generarHTML(res);
    expect(html).toContain('Ajuste de Distribución (MLE)');
    expect(html).toContain('KS D');
    expect(html).not.toContain('Tipo de prueba no reconocido');
    expect(html).not.toContain('[object Object]');
  });
});
