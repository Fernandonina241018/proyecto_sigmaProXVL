// DQ: scaffold desde la plantilla DQ-1-400AAAA con datos del schema.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const P = require('../js/core/plantilla-docx.js');
const DOCX_CONFIG = require('../js/core/docx-config.js');
const dec = (u8) => new TextDecoder().decode(u8);

const DRAFT = {
  codigo: '400999',
  descripcion: 'Autoclave de prueba',
  marca: 'COMASA',
  modelo: 'AU-500',
  ubicacion: 'PLANTA 3',
  fecha: '2026-11-02',
  versionProtocolo: '03',
  responsable: 'Ana Pérez',
};

const visible = (xml) => [...String(xml).matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(' ');

describe('DQ scaffold desde plantilla', () => {
  let out, doc, headers, settings, styles;

  beforeAll(async () => {
    const u8 = new Uint8Array(readFileSync(resolve(process.cwd(), 'docs/plantillas/DQ-1-400AAAA.docx')));
    out = await P.generarDQScaffold(u8, DRAFT, { id: 'autoclave', nombre: 'Autoclave' });
    const partes = await P._interno.leerZip(out.bytes);
    const get = (n) => dec(partes.find((p) => p.nombre === n).datos);
    doc = get('word/document.xml');
    headers = partes.filter((p) => /^word\/header\d+\.xml$/.test(p.nombre)).map((p) => dec(p.datos)).join(' ');
    settings = get('word/settings.xml');
    styles = get('word/styles.xml');
  });

  it('reemplaza los datos del schema', () => {
    expect(visible(doc)).toContain('AUTOCLAVE DE PRUEBA');
    expect(visible(doc)).toContain('COMASA');
    expect(visible(doc)).toContain('AU-500');
    expect(visible(doc)).toContain('400999');
    expect(visible(doc)).toContain('PLANTA 3');
    expect(visible(headers)).toContain('02/Nov/2026');
  });

  it('no deja placeholders visibles', () => {
    expect(visible(doc)).not.toContain('NOMBRE DEL EQUIPO');
    expect(visible(doc)).not.toContain('SELECCIONA EL ÁREA');
    expect(visible(doc)).not.toContain('SIN MARCA NI MODELO');
    expect(visible(headers)).not.toContain('SIN MARCA NI MODELO');
    expect(visible(headers)).toMatch(/VERSIÓN\s*:?\s*03/);
  });

  it('cajetín: usa el Código del schema (DQ-400999, sin 1/400AAAA)', () => {
    const plano = visible(headers).replace(/\s+/g, '');
    expect(plano).toContain('DQ-400999');
    expect(plano).not.toContain('1/400AAAA');
  });

  it('no conserva referencias a la Definición USP en el índice', () => {
    expect(visible(doc)).not.toContain('Deinicion');
    expect(visible(doc)).not.toContain('DEFINICIÓN USP');
  });

  it('conserva la estructura DQ para completar después', () => {
    expect(doc).toContain('FIRMA DE APROBACIÓN');
    expect(doc).toContain('PROCEDIMIENTO DE CALIFICACIÓN');
  });

  it('acápites 1/2/3/6/7/8/9 abren página; 4/5/10/11 comparten', () => {
    const h1 = /<w:style\b[^>]*w:styleId="1143"[\s\S]*?<\/w:style>/.exec(styles)[0];
    expect(h1).not.toContain('pageBreakBefore');
    const paras = [...doc.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0]);
    const h1p = (txt) => paras.find((p) => p.includes('w:val="1143"') && p.replace(/<[^>]+>/g, ' ').includes(txt));
    for (const t of ['FIRMA', 'TABLA DE CONTENIDO', 'OBJETIVO', 'PROCEDIMIENTO', 'REGISTRO DE FIRMAS', 'REFERENCIAS']) {
      expect(h1p(t)).toContain('pageBreakBefore');
    }
    for (const t of ['ALCANCE', 'RESPONSABILIDADES', 'ANEXOS', 'HISTORIAL']) {
      expect(h1p(t)).not.toContain('pageBreakBefore');
    }
    const toc1 = /<w:style\b[^>]*w:styleId="1180"[\s\S]*?<\/w:style>/.exec(styles)[0];
    expect(toc1).toContain(DOCX_CONFIG.fuente);
    expect(toc1).not.toContain('w:caps');
    expect(toc1).toContain('w:leader="dot"');
  });

  it('7 y 7.1 quedan juntos: el primer H2 no fuerza salto', () => {
    const paras = [...doc.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0]);
    const txt = (p) => p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const i = paras.findIndex((p) => txt(p).includes('PROCEDIMIENTO DE CALIFICACIÓN DE DISEÑO'));
    expect(i).toBeGreaterThan(-1);
    expect(paras[i]).toContain('pageBreakBefore');
    const primero = paras.slice(i + 1).find((p) => txt(p).trim());
    expect(primero).not.toContain('pageBreakBefore');
  });

  it('todo el texto del cuerpo queda en 11 pt y el encabezado conserva su tamaño', () => {
    const i = doc.indexOf('ATRIBUTOS CRÍTICOS');
    const run = doc.slice(doc.lastIndexOf('<w:r>', i), doc.indexOf('</w:r>', i) + 6);
    expect(run).toContain('<w:sz w:val="22"');
    expect(run).not.toContain('<w:sz w:val="20"');
    expect(doc).not.toContain('<w:sz w:val="19"');
    expect(headers).toContain('<w:sz w:val="18"');
  });

  it('el índice es una tabla generada con PAGEREF y diseño adaptativo', () => {
    expect(doc).toContain('ACÁPITE');
    expect(doc).toContain('DESCRIPCIÓN');
    expect(doc).toContain('PÁG.');
    expect(doc).toContain('PAGEREF _SigmaToc');
    expect(doc).not.toContain('TOC \\o');
    expect(doc).toContain('<w:tblHeader');
    expect(visible(doc)).toContain('Objetivo');
    expect(settings).toContain('updateFields');
    const i = doc.indexOf('ACÁPITE');
    const toc = doc.slice(doc.lastIndexOf('<w:tbl>', i), doc.indexOf('</w:tbl>', i) + 8);
    expect(toc).toContain('<w:sz w:val="22"');
    expect(toc).toContain('w:tblW w:w="10810"');
    expect(toc).toContain('<w:gridCol w:w="1200"');
    expect(toc).toContain('<w:gridCol w:w="8810"');
    expect(toc).toContain('<w:gridCol w:w="800"');
    expect(toc).toContain('w:tcBorders');
    expect(toc).toContain('w:trHeight w:val="476"');
    expect(toc).toContain('w:jc w:val="center"');
  });

  it('no incorpora contenido de almacén', () => {
    expect(visible(doc).toLowerCase()).not.toContain('almacén');
  });

  it('produce un DOCX válido', () => {
    expect(out.bytes.length).toBeGreaterThan(1000);
    expect(out.avisos[0]).toContain('documento base');
  });
});
