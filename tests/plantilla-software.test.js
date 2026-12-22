// El generador de software combina el núcleo común con los 6 ensayos de la categoría.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { resolve } from 'path';

const require = createRequire(import.meta.url);
const raiz = process.cwd();
const P = require('../js/core/plantilla-docx.js');
const banco = require('../js/core/banco-software-data.js');

const DRAFT = {
  codigo: 'SW-001', descripcion: 'SAP S/4HANA QA', ubicacion: 'QA',
  tipo: 'Software', marca: 'SAP', modelo: 'S/4HANA 2023', fecha: '2026-11-30',
  versionProtocolo: '01',
};

describe('generador de software (Cat 4 / OQ)', () => {
  it('incluye 12 comunes + 6 de la categoría y excluye otras categorías', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.OQ)));
    const ent = { id: 'cat4', nombre: 'GAMP 5 Cat 4 — Producto configurado / ERP' };
    const r = await P.generar('OQ', u8, banco, DRAFT, ent, 'ambas');
    expect(r.ensayos).toHaveLength(18);
    expect(r.ensayos).toContain('SW-OQ-COM-001');
    expect(r.ensayos).toContain('SW-OQ-C4-001');
    expect(r.ensayos).not.toContain('SW-OQ-C3-001');
    expect(r.ensayos).not.toContain('SW-OQ-EX-001');
  });

  it('usa versión del protocolo y control de cambios del borrador', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.OQ)));
    const ent = { id: 'cat4', nombre: 'GAMP 5 Cat 4 — Producto configurado / ERP' };
    const r = await P.generar('OQ', u8, banco, { ...DRAFT, versionProtocolo: '02', controlCambios: 'CC-009' }, ent, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, new TextDecoder().decode(a.datos)]));
    const hs = Object.keys(arch).filter((n) => /^word\/header\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    expect(hs).toContain('>02<');
    expect(arch['word/document.xml']).toContain('Creación por control de cambios #CC-009');
  });
});
