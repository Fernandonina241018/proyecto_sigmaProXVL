// Contrato del banco de software GAMP 5 (Cat 3/4/5 + Excel).
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const B = require('../js/core/banco-software-data.js');

const todos = Object.entries(B.fases).flatMap(([fase, xs]) => xs.map((x) => ({ ...x, fase })));
const ensayos = todos.filter((x) => x.kind === 'ensayo' && (x.bloque === 2 || x.bloque === 3));
const plano = (x) => (x.secciones || []).map((s) => s.html).join(' ')
  .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ');

describe('banco de software: contrato', () => {
  it('núcleo común de 12 ensayos por fase', () => {
    for (const fase of ['DQ', 'IQ', 'OQ', 'PQ']) {
      expect(ensayos.filter((x) => x.fase === fase && !x.familia)).toHaveLength(12);
    }
  });

  it('6 ensayos específicos por fase y plantilla', () => {
    for (const fam of ['cat3', 'cat4', 'cat5', 'excel']) {
      for (const fase of ['DQ', 'IQ', 'OQ', 'PQ']) {
        expect(ensayos.filter((x) => x.familia === fam && x.fase === fase)).toHaveLength(6);
      }
    }
  });

  it('total 144 ensayos únicos', () => {
    expect(ensayos).toHaveLength(144);
    expect(new Set(ensayos.map((x) => x.id)).size).toBe(144);
  });

  it('cada ensayo tiene objetivo, procedimiento, criterio, entregables y referencia', () => {
    const faltan = ensayos.filter((x) => {
      const secciones = (x.secciones || []).map((s) => String(s.et || '').toLowerCase());
      return !secciones.some((s) => s.startsWith('objetivo'))
        || !secciones.some((s) => s.startsWith('procedimiento'))
        || !secciones.some((s) => s.startsWith('criterio'))
        || !secciones.some((s) => s.startsWith('documentos entregables'))
        || !secciones.some((s) => s.startsWith('referencia'));
    });
    expect(faltan.map((x) => x.id)).toEqual([]);
  });

  it('los ensayos específicos declaran familia y los comunes no', () => {
    const malos = ensayos.filter((x) => {
      if (x.familia) return !['cat3', 'cat4', 'cat5', 'excel'].includes(x.familia);
      return false;
    });
    expect(malos.map((x) => x.id)).toEqual([]);
    expect(ensayos.filter((x) => x.familia).every((x) => /^SW-(DQ|IQ|OQ|PQ)-/.test(x.id))).toBe(true);
  });

  it('referencias internacionales presentes en el catálogo', () => {
    const texto = plano({ secciones: todos.flatMap((x) => x.secciones || []) });
    expect(texto).toMatch(/GAMP 5/);
    expect(texto).toMatch(/Anexo 11/);
    expect(texto).toMatch(/21 CFR Part 11|Part 11/);
    expect(texto).toMatch(/ICH Q9|ICH Q10/);
    expect(texto).toMatch(/PIC\/S|MHRA|WHO|ISPE/);
  });
});
