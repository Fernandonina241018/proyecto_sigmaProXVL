// La fuente de todos los DOCX de Validaciones se configura en un solo lugar:
// js/core/docx-config.js (variable global DOCX_CONFIG.fuente).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { resolve } from 'path';

const require = createRequire(import.meta.url);
const raiz = process.cwd();
const P = require('../js/core/plantilla-docx.js');
const G = require('../js/core/generador-docx.js');
const cfg = require('../js/core/docx-config.js');
const dec = (u8) => new TextDecoder().decode(u8);

const DRAFT = {
  codigo: 'CF-01', descripcion: 'Cuarto frío principal', ubicacion: 'Edificio A',
  fecha: '2026-12-30', organizacion: 'Empresa Demo',
};
const ENT = { id: 'cf-01', nombre: 'Cuarto frío' };

function xmlDe(bytes) {
  return P._interno.leerZip(bytes).then((archivos) =>
    Object.fromEntries(archivos.filter((a) => /^word\/.*\.xml$/.test(a.nombre)).map((a) => [a.nombre, dec(a.datos)])));
}

describe('fuente centralizada de los DOCX', () => {
  it('la configuración global existe y define la fuente por defecto', () => {
    expect(typeof cfg.fuente).toBe('string');
    expect(cfg.fuente.trim().length).toBeGreaterThan(0);
  });

  it('cambiar DOCX_CONFIG.fuente se aplica a DQ y a todas las partes XML', async () => {
    const previo = globalThis.DOCX_CONFIG;
    globalThis.DOCX_CONFIG = { fuente: 'Arial' };
    try {
      const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.DQ)));
      const r = await P.generarDQScaffold(u8, DRAFT, ENT);
      const partes = await xmlDe(r.bytes);
      for (const nombre of ['word/document.xml', 'word/header1.xml', 'word/footer1.xml', 'word/styles.xml', 'word/theme/theme1.xml']) {
        expect(partes[nombre], nombre).toContain('Arial');
        expect(partes[nombre], nombre).not.toContain('Tahoma');
        expect(partes[nombre], nombre).not.toContain('Aptos');
      }
      expect(partes['word/header1.xml']).toContain('w:ascii="Arial"');
    } finally {
      if (previo === undefined) delete globalThis.DOCX_CONFIG;
      else globalThis.DOCX_CONFIG = previo;
    }
  });

  it('cambiar DOCX_CONFIG.fuente se aplica también a IQ/OQ/PQ desde plantilla', async () => {
    const previo = globalThis.DOCX_CONFIG;
    globalThis.DOCX_CONFIG = { fuente: 'Arial' };
    try {
      const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
      const r = await P.generar('IQ', u8, { version: '', fases: { IQ: [] } }, DRAFT, ENT, 'ambas');
      const partes = await xmlDe(r.bytes);
      for (const nombre of ['word/document.xml', 'word/header1.xml', 'word/footer1.xml', 'word/styles.xml']) {
        expect(partes[nombre], nombre).toContain('Arial');
        expect(partes[nombre], nombre).not.toContain('Tahoma');
      }
    } finally {
      if (previo === undefined) delete globalThis.DOCX_CONFIG;
      else globalThis.DOCX_CONFIG = previo;
    }
  });

  it('el generador legacy también lee la misma variable global', () => {
    const previo = globalThis.DOCX_CONFIG;
    globalThis.DOCX_CONFIG = { fuente: 'Verdana' };
    try {
      for (const s of G.estilosBase()) expect(s.run.font).toBe('Verdana');
    } finally {
      if (previo === undefined) delete globalThis.DOCX_CONFIG;
      else globalThis.DOCX_CONFIG = previo;
    }
  });

  it('sin variable global usa la fuente del archivo de configuración', () => {
    const previo = globalThis.DOCX_CONFIG;
    delete globalThis.DOCX_CONFIG;
    try {
      const estilos = G.estilosBase();
      expect(estilos[0].run.font).toBe(cfg.fuente);
    } finally {
      if (previo !== undefined) globalThis.DOCX_CONFIG = previo;
    }
  });
});
