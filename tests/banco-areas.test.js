// Contrato del banco de áreas (salas limpias A/B/C/D) — propuesta base.
// Fuente: docs/banco-ensayos/areas/*.html → js/core/banco-areas-data.js
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const B = require('../js/core/banco-areas-data.js');

const fases = ['DQ', 'IQ', 'OQ', 'PQ'];
const todos = Object.entries(B.fases || {}).flatMap(([fase, xs]) => xs.map((x) => ({ ...x, fase })));
const ensayos = todos.filter((x) => x.kind === 'ensayo' && (x.bloque === 2 || x.bloque === 3));
const plano = (x) => (x.secciones || []).map((s) => s.html).join(' ')
  .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

describe('banco de áreas: contrato', () => {
  it('cubre DQ, IQ, OQ y PQ con ensayos propios', () => {
    expect(B.version).toContain('AREA-');
    for (const fase of fases) {
      expect((B.fases[fase] || []).filter((x) => x.kind === 'ensayo').length, fase).toBeGreaterThan(0);
    }
    expect(ensayos.length).toBe(23);
  });

  it('IDs únicos y con prefijo de la fase', () => {
    const vistos = new Set();
    for (const x of todos.filter((i) => i.id)) {
      expect(vistos.has(x.id), x.id).toBe(false);
      vistos.add(x.id);
      expect(x.id).toMatch(new RegExp('^AREA-' + x.fase + '-\\d{3}$'));
    }
  });

  it('cada ensayo trae las secciones mínimas', () => {
    for (const e of ensayos) {
      const pendientes = [];
      for (const prefijo of ['Objetivo', 'Procedimiento', 'Criterio', 'Documentos entregables', 'Referencia']) {
        const s = (e.secciones || []).find((x) => String(x.et || '').startsWith(prefijo));
        if (!s || plano({ secciones: [s] }).trim().length < 15) pendientes.push(prefijo);
      }
      expect(pendientes, e.id).toEqual([]);
    }
  });

  it('marca los valores propuestos como por-confirmar y no arrastra la marca anterior', () => {
    const html = todos.map(plano).join(' ');
    expect(html).not.toMatch(/Laboratorios Sued|Laboratorio Sued/i);
    expect(html).not.toMatch(/USP\s*<1058>/i);
    const conValorPropuesto = ensayos.filter((e) => (e.secciones || []).some((s) => /por-confirmar/.test(s.html)));
    expect(conValorPropuesto.length).toBeGreaterThan(0);
  });

  it('los ensayos con medición declaran instrumento calibrado', () => {
    const conMedicion = ensayos.filter((e) => /contador de part|anem[oó]metro|man[oó]metro|termohigr[oó]metro|fot[oó]metro|muestreador/i.test(plano(e)));
    expect(conMedicion.length).toBeGreaterThan(0);
    for (const e of conMedicion) {
      const inst = String(e.instrumentos || '');
      expect(inst, e.id).toMatch(/calibrad|muestreador|medios de cultivo/i);
    }
  });
});
