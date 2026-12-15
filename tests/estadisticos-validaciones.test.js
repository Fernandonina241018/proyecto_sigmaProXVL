// Funciones nuevas del lote de validaciones: contrastes con valores de
// referencia / propiedades conocidas.
import { describe, it, expect } from 'vitest';

const S = globalThis.window.__StatsCore;

const g1 = [10, 11, 9, 10.5, 9.5, 10.2];
const g2 = [12, 13, 11, 12.5, 11.5, 12.2];
const g3 = [20, 21, 19, 20.5, 19.5, 20.2];

describe('Homocedasticidad — Levene / Bartlett / F', () => {
  it('Levene no rechaza varianzas iguales y sí distintas', () => {
    const igual = S.calcularLevene([g1, g2, [11, 12, 10, 11.5, 10.5, 11.2]]);
    expect(igual.valorP).toBeGreaterThan(0.05);
    expect(igual.significativo).toBe(false);
    const dist = S.calcularLevene([g1, [1, 10, 1.5, 9, 2, 8], [5, 25, 6, 24, 7, 23]]);
    expect(dist.valorP).toBeLessThan(0.05);
    expect(dist.significativo).toBe(true);
    expect(typeof dist.BF_p).toBe('number');
  });

  it('Bartlett igual vs distinta varianza', () => {
    const igual = S.calcularBartlett([g1, [11, 12, 10, 11.5, 10.5, 11.2]]);
    expect(igual.valorP).toBeGreaterThan(0.05);
    const dist = S.calcularBartlett([g1, [1, 10, 1.5, 9, 2, 8]]);
    expect(dist.valorP).toBeLessThan(0.05);
    expect(dist.gl).toBe(1);
  });

  it('F de varianzas: F = s1²/s2²', () => {
    const r = S.calcularFVarianzas([1, 2, 3, 4], [2, 4, 6, 8]);
    expect(r.F).toBeCloseTo(0.25, 6);
    expect(r.gl1).toBe(3);
    expect(r.gl2).toBe(3);
    expect(r.valorP).toBeGreaterThan(0);
    expect(r.valorP).toBeLessThanOrEqual(1);
  });
});

describe('Post-hoc — Dunn / Tukey / Games-Howell', () => {
  it('Dunn detecta el grupo separado y ajusta por Holm', () => {
    const r = S.calcularDunn([g1, g2, g3], ['A', 'B', 'C']);
    expect(r.comparaciones).toHaveLength(3);
    const parAC = r.comparaciones.find(c => c.grupo1 === 'A' && c.grupo2 === 'C');
    expect(parAC.significativo).toBe(true);
    const parAB = r.comparaciones.find(c => c.grupo1 === 'A' && c.grupo2 === 'B');
    expect(parAB.pAjustada).toBeGreaterThanOrEqual(parAB.valorP);
  });

  it('Tukey HSD da p pequeño entre medias muy separadas', () => {
    const r = S.calcularTukeyHSD([g1, g2, g3], ['A', 'B', 'C']);
    expect(r.comparaciones).toHaveLength(3);
    const parAC = r.comparaciones.find(c => c.grupo1 === 'A' && c.grupo2 === 'C');
    expect(parAC.significativo).toBe(true);
    expect(parAC.valorP).toBeLessThan(0.01);
    expect(typeof r.MSW).toBe('number');
  });

  it('Games-Howell tolera varianzas desiguales', () => {
    const r = S.calcularGamesHowell([g1, [1, 10, 1.5, 9, 2, 8], [20, 21, 19, 20.5, 19.5, 20.2]], ['A', 'B', 'C']);
    expect(r.comparaciones).toHaveLength(3);
    expect(r.comparaciones.every(c => typeof c.gl === 'number' && c.gl > 0)).toBe(true);
  });

  it('p-valores Q coinciden con valores críticos conocidos', () => {
    // Tablas de rango studentizado al 5 %: (k=3, df=10) q=3.877; (k=4, df=20) q=3.958
    expect(S.calcularValorP_Q(3.877, 3, 10)).toBeCloseTo(0.05, 2);
    expect(S.calcularValorP_Q(3.958, 4, 20)).toBeCloseTo(0.05, 2);
    expect(S.calcularValorP_Q(2.772, 2, 100000)).toBeCloseTo(0.05, 2);
  });
});

describe('Kappa de Cohen', () => {
  it('tabla 2×2 conocida: po=0.7, pe=0.5 → kappa=0.4', () => {
    const pares = [];
    for (let i = 0; i < 20; i++) pares.push(['A', 'A']);
    for (let i = 0; i < 5; i++) pares.push(['A', 'B']);
    for (let i = 0; i < 10; i++) pares.push(['B', 'A']);
    for (let i = 0; i < 15; i++) pares.push(['B', 'B']);
    const r = S.calcularKappaCohen(pares);
    expect(r.kappa).toBeCloseTo(0.4, 6);
    expect(r.acuerdoObservado).toBeCloseTo(0.7, 6);
    expect(r.acuerdoEsperado).toBeCloseTo(0.5, 6);
    expect(r.n).toBe(50);
    expect(r.ic95Inferior).toBeLessThan(r.kappa);
    expect(r.ic95Superior).toBeGreaterThan(r.kappa);
  });
});

describe('Regresión — falta de ajuste y Durbin-Watson', () => {
  const xs = [], yLin = [], yCuad = [];
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(i / 3);
    xs.push(x);
    yLin.push(2 * x + [0.1, -0.1, 0][i % 3]);
    yCuad.push(x * x + [0.1, -0.1, 0][i % 3]);
  }

  it('falta de ajuste alta con curvatura y baja con modelo lineal', () => {
    const cuad = S.calcularFaltaDeAjuste(xs, yCuad);
    expect(cuad.replicas).toBe(12);
    expect(cuad.glFalta).toBe(2);
    expect(cuad.glPureza).toBe(8);
    expect(cuad.significativo).toBe(true);
    const lin = S.calcularFaltaDeAjuste(xs, yLin);
    expect(lin.significativo).toBe(false);
  });

  it('sin réplicas devuelve resultado informativo sin error', () => {
    const r = S.calcularFaltaDeAjuste([1, 2, 3, 4, 5], [2, 4, 6, 8, 11]);
    expect(r.error).toBeUndefined();
    expect(r.F).toBeNull();
    expect(r.replicas).toBe(0);
  });

  it('Durbin-Watson detecta autocorrelación', () => {
    const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const alt = x.map((v, i) => 2 * v + (i % 2 ? 1 : -1));
    expect(S.calcularDurbinWatson(x, alt).DW).toBeGreaterThan(2.5);
    const smooth = x.map(v => 2 * v + 0.01 * v * v);
    expect(S.calcularDurbinWatson(x, smooth).DW).toBeLessThan(1.5);
  });
});

describe('f1 / f2 de disolución', () => {
  it('perfiles idénticos → f1=0, f2=100', () => {
    const r = S.calcularF1F2([10, 20, 30, 40], [10, 20, 30, 40]);
    expect(r.f1).toBe(0);
    expect(r.f2).toBe(100);
    expect(r.cumpleF2).toBe(true);
    expect(r.cumpleF1).toBe(true);
  });

  it('diferencia constante de +5 → f1=20, f2≈64.62', () => {
    const r = S.calcularF1F2([10, 20, 30, 40], [15, 25, 35, 45]);
    expect(r.f1).toBeCloseTo(20, 6);
    expect(r.f2).toBeCloseTo(50 * Math.log10(100 / Math.sqrt(26)), 2);
    expect(r.cumpleF1).toBe(false);
    expect(r.cumpleF2).toBe(true);
  });
});

describe('Outliers — Grubbs y Dixon', () => {
  it('Grubbs detecta el extremo', () => {
    const r = S.calcularGrubbs([10, 10, 10, 10, 10, 10, 10, 10, 10, 11]);
    expect(r.G).toBeCloseTo(2.846, 3);
    expect(r.valorCritico).toBeCloseTo(2.29, 2);
    expect(r.esOutlier).toBe(true);
    const limpio = S.calcularGrubbs([10, 10.1, 9.9, 10.05, 9.95, 10.02, 9.98]);
    expect(limpio.esOutlier).toBe(false);
  });

  it('Dixon Q con n=5 detecta el atípico', () => {
    const r = S.calcularDixon([1, 2, 3, 4, 20]);
    expect(r.Q).toBeCloseTo(16 / 19, 4);
    expect(r.valorCritico).toBe(0.710);
    expect(r.esOutlier).toBe(true);
    const limpio = S.calcularDixon([1, 2, 3, 4, 5]);
    expect(limpio.esOutlier).toBe(false);
  });

  it('Dixon con n>10 no falla y avisa que use Grubbs', () => {
    const r = S.calcularDixon(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(r.error).toBeUndefined();
    expect(r.Q).toBeNull();
  });
});

describe('Intervalo de tolerancia', () => {
  it('n=10: k95 ≈ 3.382 y límites simétricos', () => {
    const r = S.calcularIntervaloTolerancia([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(r.k95).toBeCloseTo(3.382, 2);
    expect(r.k99).toBeGreaterThan(r.k95);
    expect(r.limiteInferior95).toBeCloseTo(r.media - r.k95 * r.desviacion, 3);
    expect(r.limiteSuperior95).toBeCloseTo(r.media + r.k95 * r.desviacion, 3);
  });
});

describe('USP <905> valor de aceptación', () => {
  const base = [98, 98, 99, 99, 100, 100, 100, 101, 101, 102];

  it('media 100 → M=media y AV=2.4·s', () => {
    const r = S.calcularValorAceptacionUSP([98, 99, 99, 100, 100, 100, 100, 101, 101, 102], 100);
    expect(r.media).toBeCloseTo(100, 6);
    expect(r.M).toBeCloseTo(100, 6);
    expect(r.valorAceptacion).toBeCloseTo(2.4 * r.desviacion, 3);
    expect(r.cumple).toBe(true);
  });

  it('media < 98.5 → M=98.5; media > 101.5 → M=101.5', () => {
    const bajo = base.map(v => v - 3);
    const rb = S.calcularValorAceptacionUSP(bajo, 100);
    expect(rb.M).toBe(98.5);
    expect(rb.valorAceptacion).toBeCloseTo(98.5 - rb.media + 2.4 * rb.desviacion, 3);
    const alto = base.map(v => v + 3);
    const ra = S.calcularValorAceptacionUSP(alto, 100);
    expect(ra.M).toBe(101.5);
    expect(ra.valorAceptacion).toBeCloseTo(ra.media - 101.5 + 2.4 * ra.desviacion, 3);
  });
});

describe('Capacidad del proceso y tamaño de muestra', () => {
  it('Cp/Cpk con límites 45–55 y desviación conocida', () => {
    const v = [49, 49.5, 50, 50, 50, 50.5, 50.5, 51, 50, 50];
    const r = S.calcularCapacidadProceso(v, { LSL: 45, USL: 55 });
    expect(r.Cp).toBeCloseTo((55 - 45) / (6 * r.desviacion), 3);
    expect(r.Cpk).toBeCloseTo(Math.min(55 - r.media, r.media - 45) / (3 * r.desviacion), 3);
    expect(r.Cpk).toBeGreaterThan(1.33);
  });

  it('una sola cola: con USL solamente no calcula Cp pero sí Cpk', () => {
    const r = S.calcularCapacidadProceso([49, 49.5, 50, 50, 50, 50.5, 50.5, 51, 50, 50], { USL: 55 });
    expect(r.Cp).toBeNull();
    expect(r.Cpk).toBeGreaterThan(0);
  });

  it('tamaño de muestra: d=0.5, α=0.05, potencia 0.8 → 63 por grupo', () => {
    const r = S.calcularTamanoMuestra(0.05, 0.8, 0.5);
    expect(r.nPorGrupo).toBe(63);
    expect(r.nTotal).toBe(126);
  });
});
