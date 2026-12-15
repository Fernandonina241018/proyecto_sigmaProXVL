// Requisitos de dataset por estadístico en Análisis (indexx-analysis.js):
// un test que el dataset no cumple no se carga ni se ejecuta.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const src = readFileSync('js/core/indexx-analysis.js', 'utf8');
const m = src.match(/function _requisitosEstadistico\([^)]*\) \{[\s\S]*?\n\}/);
if (!m) throw new Error('no se encontró _requisitosEstadistico');

const requisitos = new Function(
  'getEstadisticoConfig', '_detectColTypes', '_numeroAnalisis',
  m[0] + '\nreturn _requisitosEstadistico;'
)(
  (n) => globalThis.ESTADISTICOS_CONFIG[n],
  (headers, rows) => {
    const numCols = [], catCols = [];
    headers.forEach((h) => {
      let num = 0, tot = 0;
      rows.slice(0, 20).forEach((r) => {
        const v = r[h];
        if (v === '' || v == null) return;
        tot++;
        if (!isNaN(parseFloat(v))) num++;
      });
      if (tot > 0 && num / tot >= 0.8) numCols.push(h);
      else catCols.push(h);
    });
    return { numCols, catCols };
  },
  (v) => { const n = parseFloat(v); return isNaN(n) ? null : n; }
);

function ds(headers, rowCount, makeRow) {
  const data = [];
  for (let i = 0; i < rowCount; i++) data.push(makeRow(i));
  return { headers, data, rowCount };
}
const numerico = (n) => ds(['Valor'], n, (i) => ({ Valor: 10 + i }));
const catYNum = (n) => ds(['Grupo', 'Valor'], n, (i) => ({ Grupo: i % 2 ? 'A' : 'B', Valor: 10 + i }));
const soloCat = (n) => ds(['Cat1', 'Cat2'], n, (i) => ({ Cat1: i % 2 ? 'A' : 'B', Cat2: i % 3 ? 'X' : 'Y' }));
const dosNum = (n) => ds(['X', 'Y'], n, (i) => ({ X: i + 1, Y: 2 * i + 3 }));

describe('_requisitosEstadistico', () => {
  it('Dixon exige 3–10 observaciones y bloquea datasets mayores', () => {
    const bloqueado = requisitos('Test de Dixon (outliers)', numerico(30));
    expect(bloqueado.ok).toBe(false);
    expect(bloqueado.motivo).toContain('máximo 10');
    expect(requisitos('Test de Dixon (outliers)', numerico(8)).ok).toBe(true);
    expect(requisitos('Test de Dixon (outliers)', numerico(2)).ok).toBe(false);
  });

  it('un dataset solo categórico permite pruebas categóricas y bloquea las numéricas', () => {
    const d = soloCat(6);
    expect(requisitos('Chi-Cuadrado', d).ok).toBe(true);
    expect(requisitos('Kappa de Cohen (acuerdo)', d).ok).toBe(true);
    expect(requisitos('Media Aritmética', d).ok).toBe(false);
    expect(requisitos('Test de Dixon (outliers)', d).ok).toBe(false);
  });

  it('mínimo de muestra en pruebas categóricas usa filas, no columnas numéricas', () => {
    expect(requisitos('Chi-Cuadrado', soloCat(4)).ok).toBe(false);
    expect(requisitos('Chi-Cuadrado', soloCat(5)).ok).toBe(true);
  });

  it('una categórica + una numérica alcanza para T-Test de dos muestras y Mann-Whitney', () => {
    const d = catYNum(10);
    expect(requisitos('T-Test (dos muestras)', d).ok).toBe(true);
    expect(requisitos('Mann-Whitney U', d).ok).toBe(true);
    expect(requisitos('ANOVA One-Way', d).ok).toBe(true);
    expect(requisitos('Correlación Pearson', d).ok).toBe(false);
  });

  it('dos numéricas sin categóricas: permite correlación y multivariado, bloquea pruebas con grupos', () => {
    const d = dosNum(12);
    expect(requisitos('Correlación Pearson', d).ok).toBe(true);
    expect(requisitos('Regresión Lineal Múltiple', d).ok).toBe(true);
    expect(requisitos('PCA (Componentes Principales)', d).ok).toBe(true);
    expect(requisitos('Factor de Letalidad (F0)', d).ok).toBe(true);
    expect(requisitos('MKT (Mean Kinetic Temperature)', d).ok).toBe(true);
    expect(requisitos('ANOVA One-Way', d).ok).toBe(false);
    expect(requisitos('Análisis Discriminante', d).ok).toBe(false);
  });

  it('Tamaño de muestra no depende de columnas del dataset', () => {
    expect(requisitos('Tamaño de muestra (dos medias)', ds(['A'], 1, () => ({ A: 'x' }))).ok).toBe(true);
  });
});
