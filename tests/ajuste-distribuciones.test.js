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
vm.runInThisContext(readFileSync(join(core, 'EstadisticaDescriptiva.js'), 'utf-8'));
const ED = vm.runInThisContext('EstadisticaDescriptiva');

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
    expect(r.grafico).toContain('<svg');
    expect(r.grafico).toContain('</svg>');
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
  test('el catálogo declara la entrada, multiselección, 15 opciones y salidas', () => {
    const cfg = globalThis.ESTADISTICOS_CONFIG['Ajuste de Distribución (MLE)'];
    expect(cfg).toBeTruthy();
    expect(cfg.seccion).toBe('hipotesis');
    expect(cfg.multiCol).toBe(true);
    expect(cfg.paramConfig[0].key).toBe('distribuciones');
    expect(cfg.paramConfig[0].type).toBe('multiselect');
    expect(cfg.paramConfig[0].default).toEqual(['normal']);
    expect(cfg.paramConfig[0].options).toHaveLength(15);
    expect(cfg.porColumnaDistribucion).toBe(true);
    expect(cfg.paramConfig.find((p) => p.key === 'modoDistribucion').options.map((o) => o.value))
      .toEqual(['global', 'por-columna']);
    expect(cfg.salidas).toContain('parametros');
    expect(cfg.salidas).toContain('ajusteAceptado');
    expect(cfg.salidas).toContain('grafico');
  });

  test('ejecutarAnalisis y generarHTML muestran el ajuste sin fallback', () => {
    const xs = muestra('normal', { mu: 10, sig: 2 }, 40);
    const data = { headers: ['X'], data: xs.map((x) => ({ X: x })), rowCount: xs.length };
    const res = ED.ejecutarAnalisis(data, ['Ajuste de Distribución (MLE)'], {
      'Ajuste de Distribución (MLE)': { numericCol: 'X', distribucion: 'normal', nivelAlfa: 0.05 },
    });
    const out = res.resultados['Ajuste de Distribución (MLE)'].X;
    expect(out.error).toBeUndefined();
    expect(out.n).toBe(40);
    expect(Number.isFinite(out.valorPKS)).toBe(true);
    expect(out.grafico).toContain('<svg');
    expect(out.grafico).toContain('Histograma');
    const html = ED.generarHTML(res);
    expect(html).toContain('Ajuste de Distribución (MLE)');
    expect(html).toContain('KS D');
    expect(html).toContain('ar-fit-chart');
    expect(html).toContain('<svg');
    expect(html).not.toContain('Tipo de prueba no reconocido');
    expect(html).not.toContain('[object Object]');
  });

  test('varias columnas y varias distribuciones se muestran en una cuadrícula', () => {
    const x = muestra('normal', { mu: 10, sig: 2 }, 40);
    const y = muestra('gamma', { al: 3, sc: 2 }, 40);
    const data = { headers: ['X', 'Y'], data: x.map((v, i) => ({ X: v, Y: y[i] })), rowCount: 40 };
    const res = ED.ejecutarAnalisis(data, ['Ajuste de Distribución (MLE)'], {
      'Ajuste de Distribución (MLE)': { columnas: ['X', 'Y'], distribuciones: ['normal', 'gamma'], nivelAlfa: 0.05 },
    });
    const out = res.resultados['Ajuste de Distribución (MLE)'];
    expect(Object.keys(out)).toEqual(['X', 'Y']);
    expect(out.X.distribuciones.map((r) => r.distribucion)).toEqual(['normal', 'gamma']);
    expect(out.Y.distribuciones.map((r) => r.distribucion)).toEqual(['normal', 'gamma']);
    expect(out.X.distribuciones.every((r) => !r.error && r.grafico.includes('<svg'))).toBe(true);
    const html = ED.generarHTML(res);
    expect(html).toContain('ar-fit-grid');
    expect(html).toContain('X · Normal');
    expect(html).toContain('Y · Gamma');
    expect((html.match(/<svg/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(html).not.toContain('Tipo de prueba no reconocido');
    expect(html).not.toContain('[object Object]');
  });

  test('modo por columna aplica una distribución distinta a cada columna', () => {
    const x = muestra('normal', { mu: 10, sig: 2 }, 40);
    const y = muestra('gamma', { al: 3, sc: 2 }, 40);
    const data = { headers: ['X', 'Y'], data: x.map((v, i) => ({ X: v, Y: y[i] })), rowCount: 40 };
    const res = ED.ejecutarAnalisis(data, ['Ajuste de Distribución (MLE)'], {
      'Ajuste de Distribución (MLE)': {
        columnas: ['X', 'Y'], modoDistribucion: 'por-columna',
        distribucionesPorColumna: { X: 'gamma', Y: 'weibull' }, nivelAlfa: 0.05,
      },
    });
    const out = res.resultados['Ajuste de Distribución (MLE)'];
    expect(out.X.distribucion).toBe('gamma');
    expect(out.Y.distribucion).toBe('weibull');
    expect(out.X.grafico).toContain('<svg');
    expect(out.Y.grafico).toContain('<svg');
    const html = ED.generarHTML(res);
    expect(html).toContain('X · Gamma');
    expect(html).toContain('Y · Weibull');
    expect(html).toContain('ar-fit-grid');
  });

  test('el reporte HTML/PDF incluye la gráfica y TXT/CSV el resumen', async () => {
    // Sandbox mínimo de ReporteManager (sin DOM real).
    function cargarReporte() {
      const sandbox = {
        console,
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        document: { getElementById: () => null, createElement: () => null, querySelectorAll: () => [] },
        window: {},
        showToast: () => {},
        escapeHtml: (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
        formatDate: () => '01/Ene/2026',
        nowDateFormatted: () => '01/Ene/2026',
        nowFormatted: () => '01/Ene/2026 00:00:00',
        QRCode: { toCanvas: async () => ({}) },
        HYPOTHESIS_SET: new Set(['Media']),
        estadisticosConfig: {},
        StateManager: { getState: () => ({}), getUltimosResultados: () => null },
        Logger: { logReportGenerate: () => {} },
        _userCanGenerateReport: () => true,
        getCurrentSheet: () => null,
        Auth: { getSession: () => null },
        API_URL: 'http://x',
        fetchWithTimeout: async () => ({ json: async () => ({}) }),
      };
      sandbox.globalThis = sandbox;
      sandbox.window = sandbox;
      vm.createContext(sandbox);
      vm.runInContext(readFileSync(join(__dirname, '..', 'js', 'managers', 'ReporteManager.js'), 'utf-8'), sandbox);
      return sandbox;
    }
    const xs = muestra('normal', { mu: 10, sig: 2 }, 40);
    const out = A.ajustar(xs, 'normal', 0.05);
    const resultados = {
      totalFilas: 40, totalColumnas: 1, columnasAnalizadas: ['X'], estadisticos: ['Ajuste de Distribución (MLE)'],
      registrosPorColumna: { X: 40 }, resultados: { 'Ajuste de Distribución (MLE)': { X: out } }, filas: [],
    };
    const meta = {
      organizacion: 'ORG', departamento: 'DEP', ubicacion: 'UB', descripcion: 'D',
      marca: 'M', modelo: 'MOD', serie: 'S', fase: 'DQ', code: 'C1', ensayo: 'E',
      version: '1.0', conf: 'CONFIDENTIAL', protocolo: 'P', dataset: 'DS', file: 'f.csv',
      collect: '2026-01-01', analysis: '2026-01-01', observaciones: '', preparedBy: 'Ana',
      reviewedBy: 'Beto', approvedBy: 'Carla', nombreDataset: 'DS',
    };
    const sb = cargarReporte();
    sb.__R__ = resultados; sb.__M__ = meta;
    const html = await vm.runInContext("ReporteManager.generarHTML(__R__, __M__, 'ABC123')", sb);
    expect(html).toContain('Ajuste de Distribución (MLE)');
    expect(html).toContain('<svg');
    expect(html).toContain('Histograma');
    expect(html).toContain('KS=');
    expect(html).not.toContain('[object Object]');
    const txt = vm.runInContext("ReporteManager.generarTXT(__R__, __M__, 'ABC123')", sb);
    expect(txt).toContain('Ajuste de Distribución (MLE) (X)');
    expect(txt).toContain('MLE:');
    expect(txt).toContain('KS=');
    expect(txt).toContain('Gráfico incluido');
    const csv = vm.runInContext("ReporteManager.generarCSV(__R__, __M__, 'ABC123')", sb);
    expect(csv).toContain('Ajuste de Distribución (MLE)');
    expect(csv).toContain('MLE μ');
    expect(csv).not.toContain('<svg');

    const y = muestra('gamma', { al: 3, sc: 2 }, 40);
    const resultadosMulti = {
      totalFilas: 40, totalColumnas: 2, columnasAnalizadas: ['X', 'Y'], estadisticos: ['Ajuste de Distribución (MLE)'],
      registrosPorColumna: { X: 40, Y: 40 },
      resultados: {
        'Ajuste de Distribución (MLE)': {
          X: { distribuciones: [out, A.ajustar(xs, 'gamma', 0.05)] },
          Y: { distribuciones: [A.ajustar(y, 'normal', 0.05), A.ajustar(y, 'gamma', 0.05)] },
        },
      }, filas: [],
    };
    sb.__R__ = resultadosMulti;
    const htmlM = await vm.runInContext("ReporteManager.generarHTML(__R__, __M__, 'ABC123')", sb);
    expect((htmlM.match(/<svg/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(htmlM).toContain('X · Normal');
    expect(htmlM).toContain('Y · Gamma');
    const txtM = vm.runInContext("ReporteManager.generarTXT(__R__, __M__, 'ABC123')", sb);
    expect(txtM).toContain('(X) — Normal');
    expect(txtM).toContain('(Y) — Gamma');
    const csvM = vm.runInContext("ReporteManager.generarCSV(__R__, __M__, 'ABC123')", sb);
    expect((csvM.match(/MLE μ/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(csvM).toContain('MLE α');
    expect(csvM).toContain('distribucion|Gamma');
  });
});
