// Generación de protocolos de Áreas (salas limpias) desde las plantillas white-label.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { resolve } from 'path';

const require = createRequire(import.meta.url);
const raiz = process.cwd();
const P = require('../js/core/plantilla-docx.js');
const B = require('../js/core/banco-areas-data.js');
const dec = (u8) => new TextDecoder().decode(u8);

const DRAFT = {
  codigo: 'AREA-01', descripcion: 'Sala limpia grado D', ubicacion: 'Edificio A',
  grado: 'D', clasificacionIso: 'ISO 8', fecha: '2026-12-30',
  usoPrevisto: 'Manufactura de sólidos orales no estériles',
  organizacion: 'FNDN Systems and Software',
  ursCodigo: 'URS-001', ursVersion: '01', riesgoCodigo: 'AR-001', riesgoVersion: '01',
};
const ENT = { id: 'sala-limpia-d', nombre: 'Sala limpia grado D', genero: 'f', sinRango: true };

describe('protocolos de áreas', () => {
  it('banco("areas") devuelve BancoAreas', () => {
    globalThis.BancoAreas = B;
    try {
      expect(P.banco('areas')).toBe(B);
    } finally { delete globalThis.BancoAreas; }
  });

  it.each(['IQ', 'OQ', 'PQ'])('%s genera con ensayos de áreas y rótulos adaptados', async (fase) => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS[fase])));
    const r = await P.generar(fase, u8, B, DRAFT, ENT, 'ambas');
    expect(r.ensayos).toContain('AREA-' + fase + '-001');
    const bytes = await P.adaptarAreas(r.bytes);
    const arch = Object.fromEntries((await P._interno.leerZip(bytes)).map((a) => [a.nombre, a.datos]));
    const doc = dec(arch['word/document.xml']);
    expect(doc).toContain('AREA-' + fase + '-001');
    expect(doc).toContain('FNDN Systems and Software');
    expect(doc).toContain('GRADO:');
    expect(doc).toContain('ISO 14644-1:');
    expect(doc).not.toContain('NOMBRE DEL EQUIPO');
    expect(doc).not.toMatch(/DEL EQUIPO\b/);
    expect(doc).not.toContain('{{ORGANIZACION');
  });

  it('DQ anexa los ensayos de diseño del banco de áreas', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.DQ)));
    const ensayosDQ = (B.fases.DQ || []).filter((x) => x.kind === 'ensayo');
    const r = await P.generarDQScaffold(u8, DRAFT, ENT, ensayosDQ);
    const bytes = await P.adaptarAreas(r.bytes);
    const doc = dec((await P._interno.leerZip(bytes)).find((a) => a.nombre === 'word/document.xml').datos);
    expect(doc).toContain('ANEXO — ENSAYOS DE DISEÑO');
    expect(doc).toContain('AREA-DQ-001');
    expect(doc).toContain('GRADO:');
    expect(doc).toContain('ISO 14644-1:');
    expect(doc).not.toContain('NOMBRE DEL EQUIPO');
  });
});
