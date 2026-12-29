// Pruebas del generador IQ/OQ/PQ basado en plantillas (vitest).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { resolve } from 'path';
import { cargarBanco } from '../scripts/cargar-banco.mjs';

const require = createRequire(import.meta.url);
const raiz = process.cwd();
const P = require('../js/core/plantilla-docx.js');
const banco = cargarBanco(process.env.BANCO || resolve(raiz, 'js/core/banco-almacenes-data.js'));
const dec = (u8) => new TextDecoder().decode(u8);

const DRAFT = {
  codigo: 'CF-01', descripcion: 'Cuarto frío principal', ubicacion: 'Edificio A', tipo: 'Cuarto frío',
  temperaturaMin: '2', temperaturaMax: '8', fecha: '2026-09-30',
  duracionEstudio: '72 h', intervaloRegistro: '5 min', cantidadDataLoggers: '9',
  organizacion: 'Laboratorio Nandu',
};
const ENT = { id: 'cf-01', nombre: 'Cuarto frío' };
const pasa = (c, f) => f === 'ambas' || !c || c === 'ambas' || c === f;

describe.each(['IQ', 'OQ', 'PQ'])('%s con formato del modelo', (fase) => {
  const cond = fase === 'PQ' ? 'dina' : 'ambas';
  let r, arch;
  const prep = async () => {
    if (r) return;
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS[fase])));
    r = await P.generar(fase, u8, banco, DRAFT, ENT, cond);
    arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
  };

  it('incluye todos los ensayos del banco (bloques 2-3, filtrados por condición)', async () => {
    await prep();
    const esperados = (banco.fases[fase] || [])
      .filter((i) => i.kind === 'ensayo' && i.id && (i.bloque === 2 || i.bloque === 3) && pasa(i.cond, cond)
        && !/requisitos previos/i.test(i.titulo || ''))
      .map((i) => i.id);
    expect(r.ensayos).toEqual(esperados);
    for (const id of esperados) expect(arch['word/document.xml']).toContain(id);
  });

  it('una tabla de conclusión por ensayo + resumen', async () => {
    await prep();
    expect(r.conclusiones).toBeGreaterThanOrEqual(r.ensayos.length);
  });

  it('usa la organización del borrador y no una empresa fija', async () => {
    await prep();
    const doc = arch['word/document.xml'];
    expect(doc).toContain('Laboratorio Nandu');
    expect(doc).not.toContain('{{ORGANIZACION');
  });

  it('encabezado y portada completos, sin marcadores ni HTML', async () => {
    await prep();
    const hs = Object.keys(arch).filter((n) => /^word\/header\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    expect(hs).not.toContain('400AAAA');
    expect(hs).not.toContain('DD/MMM/AAAA');
    expect(hs).toContain('30/SEP/2026');
    expect(hs).toContain('<w:sz w:val="18"');
    const fs = Object.keys(arch).filter((n) => /^word\/footer\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    expect(fs).toContain('<w:sz w:val="16"');
    const doc = arch['word/document.xml'];
    expect(doc).not.toContain('NOMBRE DEL EQUIPO');
    expect(doc).not.toMatch(/&lt;\/?(span|strong|br|li|ul)\b/);
  });

  it('ids de marcadores únicos', async () => {
    await prep();
    const ids = [...arch['word/document.xml'].matchAll(/<w:bookmarkStart[^>]*w:id="(\d+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('7 y 7.1 quedan juntos: el primer H2 no fuerza salto', async () => {
    await prep();
    const doc = arch['word/document.xml'];
    const paras = [...doc.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0]);
    const txt = (p) => p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const i = paras.findIndex((p) => txt(p).includes('PROCEDIMIENTO DE CALIFICACIÓN'));
    expect(i).toBeGreaterThan(-1);
    expect(paras[i]).toContain('pageBreakBefore');
    const primero = paras.slice(i + 1).find((p) => txt(p).trim());
    expect(primero).not.toContain('pageBreakBefore');
  });

  it('IQ de cuarto frío no incluye humedad relativa', async () => {
    await prep();
    if (fase !== 'IQ') return;
    const doc = arch['word/document.xml'];
    expect(doc).not.toMatch(/HUMEDAD RELATIVA|Humedad relativa|Humedad Relativa/i);
  });

  it('no incluye la sección Definición USP (eliminada de las plantillas)', async () => {
    await prep();
    expect(arch['word/document.xml']).not.toContain('Definición USP');
    expect(arch['word/document.xml']).not.toContain('DEFINICIÓN USP');
  });

  it('índice generado con el diseño del DQ', async () => {
    await prep();
    const doc = arch['word/document.xml'];
    const i = doc.indexOf('ACÁPITE');
    const toc = doc.slice(doc.lastIndexOf('<w:tbl>', i), doc.indexOf('</w:tbl>', i) + 8);
    expect(toc).toContain('w:tblW w:w="10810"');
    expect(toc).toContain('<w:gridCol w:w="1200"');
    expect(toc).toContain('<w:gridCol w:w="8810"');
    expect(toc).toContain('<w:gridCol w:w="800"');
    expect(toc).toContain('w:tcBorders');
    expect(toc).toContain('<w:tblHeader');
    expect(toc).toContain('w:jc w:val="center"');
    expect(toc).toContain('<w:sz w:val="22"');
    expect(toc).toContain('PAGEREF _Sigma');
    expect(toc).toContain('Objetivo');
    expect(toc).not.toContain('OBJETIVO');
    const refs = [...toc.matchAll(/PAGEREF (\S+)/g)].map((m) => m[1]);
    const bms = new Set([...doc.matchAll(/w:name="([^"]+)"/g)].map((m) => m[1]));
    expect(refs.length).toBeGreaterThan(5);
    for (const r of refs) expect(bms.has(r)).toBe(true);
    if (fase === 'IQ') expect(toc).toContain('Verificación de layout');
  });
});

describe('quitarHumedad', () => {
  it('elimina la referencia y la columna HR del IQ', () => {
    const sample = '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>TEMPERATURA AMBIENTAL</w:t></w:r></w:p></w:tc>'
      + '<w:tc><w:p><w:r><w:t> - </w:t></w:r><w:r><w:t>HUMEDAD RELATIVA</w:t></w:r></w:p></w:tc></w:tr>'
      + '<w:tr><w:tc><w:tcPr><w:tcW w:w="2790" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>Humedad Relativa (%)</w:t></w:r></w:p></w:tc></w:tr>'
      + '<w:tr><w:tc><w:p><w:r><w:t>Humedad relativa.</w:t></w:r></w:p></w:tc></w:tr>'
      + '<w:tblGrid><w:gridCol w:w="2610"/><w:gridCol w:w="2790"/></w:tblGrid></w:tbl>';
    const out = P._interno.quitarHumedad(sample);
    expect(out).not.toMatch(/HUMEDAD RELATIVA|Humedad Relativa|Humedad relativa/i);
    expect(out).toContain('TEMPERATURA AMBIENTAL');
    expect(out).toContain('w:gridCol w:w="5400"');
    expect(out).toContain('w:gridCol w:w="0"');
    expect(out).toContain('w:tcW w:w="0"');
  });
});

describe('tamaño de texto', () => {
  it('normaliza el texto del cuerpo a 11 pt y respeta los símbolos de formulario', () => {
    const f = P._interno.fijarTexto11;
    const normal = f('<w:r><w:rPr><w:sz w:val="20" /></w:rPr><w:t>Texto</w:t></w:r>');
    expect(normal).toContain('w:sz w:val="22"');
    expect(normal).not.toContain('w:sz w:val="20"');
    const check = f('<w:r><w:rPr><w:sz w:val="32" /></w:rPr><w:t>□ </w:t></w:r>');
    expect(check).toContain('w:sz w:val="32"');
  });
});

describe('códigos solo en Resumen + refs de ensayos en tabla', () => {
  let r, doc, plano;
  const prep = async () => {
    if (r) return;
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
    r = await P.generar('IQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    doc = arch['word/document.xml'];
    plano = doc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  };

  test('sin código por ensayo; Resumen con columna CÓDIGO', async () => {
    await prep();
    expect(plano).not.toContain('Código del ensayo en el banco');
    expect(plano).toContain('Código — Especificaciones');
    const primero = (banco.fases.IQ || []).find((i) => i.id && (i.bloque === 2 || i.bloque === 3));
    expect(plano).toContain(primero.id + ' —');
  });

  test('toda referencia de ensayo del banco está en REFERENCIAS', async () => {
    await prep();
    const alnum = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const seg = plano.slice(plano.indexOf('REFERENCIAS:'), plano.indexOf('ANEXOS:') < 0 ? undefined : plano.indexOf('ANEXOS:'));
    const refs = (banco.fases.IQ || [])
      .filter((i) => i.id && (i.bloque === 2 || i.bloque === 3) && !/requisitos previos/i.test(i.titulo || ''))
      .flatMap((a) => (a.secciones || []).filter((s) => /^referencia/i.test(s.et || '')).map((s) => s.html.replace(/<[^>]+>/g, ' ').replace(/^\s*Referencia:\s*/i, '').trim()))
      .filter(Boolean);
    expect(refs.length).toBeGreaterThan(0);
    for (const t of new Set(refs.map(alnum))) {
      if (t.length >= 12) expect(alnum(seg)).toContain(t.slice(0, 30));
    }
  });

  test('OPC.incluirCodigoEnsayo=true reimprime el código (compat)', async () => {
    const bak = P.OPC.incluirCodigoEnsayo;
    P.OPC.incluirCodigoEnsayo = true;
    try {
      const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
      const r2 = await P.generar('IQ', u8, banco, DRAFT, ENT, 'ambas');
      const a2 = Object.fromEntries((await P._interno.leerZip(r2.bytes)).map((x) => [x.nombre, dec(x.datos)]));
      expect(a2['word/document.xml'].replace(/<[^>]+>/g, ' ')).toContain('Código del ensayo en el banco');
    } finally {
      P.OPC.incluirCodigoEnsayo = bak;
    }
  });
});

describe('ajustes del usuario: firmas, encabezado, control de cambios', () => {
  const D2 = { ...DRAFT, codigo: '1000625', controlCambios: 'CC-042', versionProtocolo: '02' };
  let r, arch;
  const prep = async () => {
    if (r) return;
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    r = await P.generar('PQ', u8, banco, D2, ENT, 'ambas');
    arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
  };

  it('encabezado: PQ-1000625 sin el 1/ del medio', async () => {
    await prep();
    const hs = Object.keys(arch).filter((n) => /^word\/header\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    const txt = hs.replace(/<[^>]+>/g, '');
    expect(txt).toContain('PQ-1000625');
    expect(txt).not.toContain('1/400AAAA');
    expect(txt).not.toContain('400AAAA');
  });

  it('historial: control de cambios en la última página', async () => {
    await prep();
    expect(arch['word/document.xml']).toContain('Creación por control de cambios #CC-042');
  });

  it('versión del grid en cajetín y en historial', async () => {
    await prep();
    const hs = Object.keys(arch).filter((n) => /^word\/header\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    expect(hs).toContain('>02<');
    expect(hs).not.toContain('>AA<');
    // la versión no debe romper el marcador de fecha (regresión DD/MMM/02AA)
    expect(hs).toContain('30/SEP/2026');
    expect(hs).not.toContain('02AA');
    const doc = arch['word/document.xml'];
    const iH = doc.indexOf('HISTORIAL DE CAMBIOS');
    expect(doc.slice(iH, iH + 8000)).toContain('>02<');
    // el historial conserva mayúsculas/minúsculas originales
    expect(doc.slice(iH, iH + 8000)).toContain('30/Sep/2026');
  });

  it('historial sin número: conserva texto del modelo', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r0 = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const a0 = Object.fromEntries((await P._interno.leerZip(r0.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    expect(a0['word/document.xml']).toContain('Creación del documento por solicitud');
    expect(a0['word/document.xml']).not.toContain('control de cambios #');
  });

  it('firmas en Tahoma 11 blindado (nada en 12)', async () => {
    await prep();
    const xml = arch['word/document.xml'];
    const seg = xml.slice(xml.indexOf('FIRMA DE APROBACIÓN'), xml.indexOf('TABLA DE CONTENIDO'));
    expect(seg.length).toBeGreaterThan(1000);
    expect(seg).not.toContain('w:val="24"');
    expect(seg).toContain('w:val="22"');
    expect(arch['word/styles.xml']).not.toMatch(/<w:docDefaults>[\s\S]*?w:val="24"/);
  });
});

describe('firmantes T0/T2 dinámicos, T1/T3 fijos, header negro', () => {
  const DF = {
    ...DRAFT,
    codigo: '1000625', fecha: '2026-09-30',
    firmantes: {
      realizado: { username: 'jperez', nombre: 'Juan Pérez', cargo: 'Analista de Validaciones' },
      revisor: { username: 'gomez', nombre: 'Ana Gómez', area: 'Calidad', puesto: 'Gerente de Calidad' },
    },
  };
  let r, arch;
  const prep = async () => {
    if (r) return;
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    r = await P.generar('PQ', u8, banco, DF, ENT, 'ambas');
    arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
  };

  it('T0 con realizado y T2 con revisor; T1/T3 intactos', async () => {
    await prep();
    const doc = arch['word/document.xml'];
    expect(doc).toContain('Juan Pérez / (Analista de Validaciones)');
    expect(doc).toContain('Ana Gómez / (Gerente de Calidad)');
    expect(doc).toContain('Martin Agüero');
    expect(doc).toContain('Noemí Terrero');
    expect(doc).not.toContain('Nombre Personal');
    // nombres reales en negro (no rojo de pendiente)
    const iJ = doc.indexOf('Juan Pérez');
    expect(doc.slice(Math.max(0, iJ - 1500), iJ + 500)).not.toContain('FF0000');
    const iA = doc.indexOf('Ana Gómez');
    expect(doc.slice(Math.max(0, iA - 1500), iA + 500)).not.toContain('FF0000');
    // la celda queda con UN solo párrafo (sin restos del modelo)
    expect(doc).not.toContain('Analista Validaciones )');
    expect(doc).not.toContain('Gerente de Área)');
  });

  it('encabezado 100% negro', async () => {
    await prep();
    const hs = Object.keys(arch).filter((n) => /^word\/header\d+\.xml$/.test(n)).map((n) => arch[n]).join('');
    expect(hs).not.toContain('FF0000');
  });
});

describe('responsabilidad del gerente dinámica (T2)', () => {
  const DG = {
    ...DRAFT, codigo: '1000625', fecha: '2026-09-30',
    firmantes: { revisor: { username: 'g', nombre: 'Ana Gómez', area: 'Calidad', puesto: 'Gerente de Calidad' } },
  };
  test('título con la gerencia del revisor en IQ', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DG, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    const doc = arch['word/document.xml'].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ :/g, ':');
    expect(doc).toContain('Es Responsabilidad del Gerente de Calidad:');
    expect(doc).not.toContain('Es Responsabilidad del Gerente de Área:');
    // la gerencia va en negrita en el H2 (run bold con el puesto + ':')
    const raw = arch['word/document.xml'];
    const paras = raw.split('</w:p>');
    const segH2 = paras.find((p) => p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').includes('Es Responsabilidad del Gerente de Calidad')) || '';
    expect(segH2).toContain('Gerente de Calidad');
    expect(segH2).toContain('<w:b/>');
  });

  test('sin revisor conserva el modelo', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    const norm = arch['word/document.xml'].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(norm).toContain('Es Responsabilidad del Gerente de Área');
  });
});

describe('SALTO_PAGINA: condición de salto por ensayo', () => {
  const parasDe = (xml) => [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0]);
  const h2De = (xml, titulo) => {
    const limpio = String(titulo || '').replace(/^[A-Z]{2,5}-[A-Z]{2}-\d{2,4}\s*[—–-]\s*/, '').trim()
      .slice(0, 30).toUpperCase();
    return parasDe(xml).find((p) =>
      p.includes('bookmarkStart') && p.includes('_SigmaSec') &&
      p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toUpperCase().includes(limpio));
  };

  test('debeSaltar: default true, false desactiva', () => {
    expect(P._interno.debeSaltar({ id: 'XX-1' })).toBe(true);
    expect(P._interno.debeSaltar(null)).toBe(true);
    P.SALTO_PAGINA['XX-1'] = false;
    try {
      expect(P._interno.debeSaltar({ id: 'XX-1' })).toBe(false);
    } finally {
      delete P.SALTO_PAGINA['XX-1'];
    }
  });

  test('ensayo en flujo: H2 sin pageBreakBefore; resto con salto', async () => {

    const ens = (banco.fases.PQ || [])
      .filter((i) => i.kind === 'ensayo' && i.id && (i.bloque === 2 || i.bloque === 3) && pasa(i.cond, 'ambas')
        && !/requisitos previos/i.test(i.titulo || ''));
    const enFlujo = ens[1];
    const conSalto = ens[2];
    P.SALTO_PAGINA[enFlujo.id] = false;
    try {
      const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
      const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
      const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
      const xml = arch['word/document.xml'];
      const hF = h2De(xml, enFlujo.titulo);
      const hS = h2De(xml, conSalto.titulo);
      expect(hF).toBeTruthy();
      expect(hS).toBeTruthy();
      expect(hF.slice(0, hF.indexOf('<w:r')).includes('pageBreakBefore')).toBe(false);
      expect(hS.slice(0, hS.indexOf('<w:r')).includes('pageBreakBefore')).toBe(true);
    } finally {
      delete P.SALTO_PAGINA[enFlujo.id];
    }
  });
});

describe('SALTO_H1: cada acápite numerado abre página nueva', () => {
  // Los tests aíslan la tabla del usuario (puede tener sus excepciones).
  const conTablaH1 = async (t, fn) => {
    const bak = { ...P.SALTO_H1 };
    Object.keys(P.SALTO_H1).forEach((k) => delete P.SALTO_H1[k]);
    Object.assign(P.SALTO_H1, t);
    try { return await fn(); } finally {
      Object.keys(P.SALTO_H1).forEach((k) => delete P.SALTO_H1[k]);
      Object.assign(P.SALTO_H1, bak);
    }
  };
  const h1Nums = (xml) => [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0])
    .map((p) => ({ p, m: /w:name="(_SigmaH1_(\d+))"/.exec(p) }))
    .filter((x) => x.m && x.p.includes('bookmarkStart'))
    .sort((a, b) => +a.m[2] - +b.m[2])
    .map((x) => ({
      texto: x.p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ :/g, ':').trim(),
      salto: x.p.split('<w:bookmarkStart')[0].includes('pageBreakBefore'),
    }));
  const genPQ = async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    return arch['word/document.xml'];
  };

  test('debeSaltarH1: default true, primero y excepciones', () => {
    expect(P._interno.debeSaltarH1(2)).toBe(true);
    P.SALTO_H1['3'] = false;
    try {
      expect(P._interno.debeSaltarH1(3)).toBe(false);
      expect(P._interno.debeSaltarH1('3')).toBe(false);
    } finally {
      delete P.SALTO_H1['3'];
    }
  });

  test('11 acápites: el 1.º sin salto, del 2.º al 11.º con salto', async () => {
    await conTablaH1({}, async () => {
      const h1s = h1Nums(await genPQ());
      expect(h1s.map((h) => h.texto)).toEqual([
        'FIRMA DE APROBACIÓN:', 'TABLA DE CONTENIDO:', 'OBJETIVO:', 'ALCANCE:',
        'RESPONSABILIDADES:', expect.stringContaining('DESCRIPCIÓN'),
        expect.stringContaining('PROCEDIMIENTO'), 'REGISTRO DE FIRMAS:',
        'REFERENCIAS:', 'ANEXOS:', 'HISTORIAL DE CAMBIOS:',
      ]);
      expect(h1s[0].salto).toBe(false);
      for (const h of h1s.slice(1)) expect(h.salto).toBe(true);
    });
  });

  test('excepción en tabla: acápite 3 en flujo', async () => {
    await conTablaH1({ 3: false }, async () => {
      const h1s = h1Nums(await genPQ());
      expect(h1s[2].texto).toBe('OBJETIVO:');
      expect(h1s[2].salto).toBe(false);
      expect(h1s[1].salto).toBe(true);
    });
  });
});

describe('SALTO_H2: salto configurable en H2 del modelo (6.1, 6.2, ...)', () => {
  const conTablaH2 = async (t, fn) => {
    const bak = { ...P.SALTO_H2 };
    Object.keys(P.SALTO_H2).forEach((k) => delete P.SALTO_H2[k]);
    Object.assign(P.SALTO_H2, t);
    try { return await fn(); } finally {
      Object.keys(P.SALTO_H2).forEach((k) => delete P.SALTO_H2[k]);
      Object.assign(P.SALTO_H2, bak);
    }
  };
  const h2Modelo = (xml, bm) => [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0])
    .find((p) => p.includes('bookmarkStart') && p.includes('w:name="' + bm + '"'));
  const conSalto = (p) => p.split('<w:bookmarkStart')[0].includes('pageBreakBefore');
  const genPQ = async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    return arch['word/document.xml'];
  };

  test('debeSaltarH2: default false (en flujo), true activa', async () => {
    await conTablaH2({}, async () => {
      expect(P._interno.debeSaltarH2('6.2')).toBe(false);
      expect(P._interno.debeSaltarH2(null)).toBe(false);
    });
    await conTablaH2({ '6.2': true }, async () => {
      expect(P._interno.debeSaltarH2('6.2')).toBe(true);
      expect(P._interno.debeSaltarH2(6.2)).toBe(true);
    });
  });

  test('default: 6.1 y 6.2 en flujo', async () => {
    await conTablaH2({}, async () => {
      const xml = await genPQ();
      expect(conSalto(h2Modelo(xml, '_SigmaH2_6_1'))).toBe(false);
      expect(conSalto(h2Modelo(xml, '_SigmaH2_6_2'))).toBe(false);
    });
  });

  test("'6.2': true -> solo 6.2 abre página; ensayos del banco intactos", async () => {
    await conTablaH2({ '6.2': true }, async () => {
      const xml = await genPQ();
      expect(conSalto(h2Modelo(xml, '_SigmaH2_6_1'))).toBe(false);
      expect(conSalto(h2Modelo(xml, '_SigmaH2_6_2'))).toBe(true);
      // guard: los ensayos del banco conservan su salto, salvo el primero
      // (queda unido al acápite 7). Se excluyen USP/requisitos.
      const hEnss = [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0])
        .filter((p) => p.includes('bookmarkStart') && /w:name="_SigmaSec\d+_\d+"/.test(p)
          && !/DEFINICI[ÓO]N USP|REQUISITOS PREVIO/.test(p.replace(/<[^>]+>/g, ' ')));
      expect(hEnss.length).toBeGreaterThan(1);
      expect(hEnss.slice(1).some((p) => conSalto(p))).toBe(true);
    });
  });
});

describe('SALTO_TABLA: salto previo en conclusiones (prueba inicial)', () => {
  const conTabla = async (t, fn) => {
    const bak = { ...P.SALTO_TABLA };
    Object.keys(P.SALTO_TABLA).forEach((k) => delete P.SALTO_TABLA[k]);
    Object.assign(P.SALTO_TABLA, t);
    try { return await fn(); } finally {
      Object.keys(P.SALTO_TABLA).forEach((k) => delete P.SALTO_TABLA[k]);
      Object.assign(P.SALTO_TABLA, bak);
    }
  };
  const genPQ = async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    return arch['word/document.xml'];
  };
  // tablas de conclusión: las que contienen 'CONCLUSIÓN DE LA PRUEBA' (con su posición)
  const conclusiones = (xml) => [...xml.matchAll(/<w:tbl\b[\s\S]*?<\/w:tbl>/g)]
    .filter((m) => m[0].includes('CONCLUSI'));
  const previaConSalto = (xml, m) => {
    const previo = [...xml.slice(0, m.index).matchAll(/<w:p\b[\s\S]*?<\/w:p>|<w:tbl\b[\s\S]*?<\/w:tbl>/g)].pop();
    return previo && previo[0].startsWith('<w:p') && previo[0].includes('pageBreakBefore');
  };

  test('debeSaltarTabla: default false; específica gana al comodín', async () => {
    await conTabla({}, async () => {
      expect(P._interno.debeSaltarTabla('ALM-PQ-003', 'conclusion')).toBe(false);
    });
    await conTabla({ '*:conclusion': true }, async () => {
      expect(P._interno.debeSaltarTabla('ALM-PQ-003', 'conclusion')).toBe(true);
      expect(P._interno.debeSaltarTabla('ALM-PQ-003', 'verificacion')).toBe(false);
    });
    await conTabla({ '*:conclusion': true, 'ALM-PQ-003:conclusion': false }, async () => {
      expect(P._interno.debeSaltarTabla('ALM-PQ-003', 'conclusion')).toBe(false);
      expect(P._interno.debeSaltarTabla('ALM-PQ-004', 'conclusion')).toBe(true);
    });
  });

  test('defaults: verificación/registro/modelo abren página; conclusión no', () => {
    expect(P._interno.debeSaltarTabla('X', 'verificacion')).toBe(true);
    expect(P._interno.debeSaltarTabla('X', 'registro')).toBe(true);
    expect(P._interno.debeSaltarTabla('X', 'modelo')).toBe(true);
    expect(P._interno.debeSaltarTabla('X', 'conclusion')).toBe(false);
  });

  test('la tabla de verificación abre página y repite cabecera sin partir filas', async () => {
    const xml = await genPQ();
    const tablas = [...xml.matchAll(/<w:tbl\b[\s\S]*?<\/w:tbl>/g)]
      .filter((m) => m[0].includes('Tabla ') && !m[0].includes('CONCLUSI'));
    expect(tablas.length).toBeGreaterThan(0);
    expect(previaConSalto(xml, tablas[0])).toBe(true);
    expect(xml).toContain('<w:tblHeader');
    expect(xml).toContain('<w:cantSplit');
  });

  test('default: ninguna conclusión con salto previo', async () => {
    await conTabla({}, async () => {
      const xml = await genPQ();
      const conc = conclusiones(xml);
      expect(conc.length).toBeGreaterThan(0);
      for (const t of conc) expect(previaConSalto(xml, t)).toBe(false);
    });
  });

  test("'* :conclusion': toda conclusión abre página nueva", async () => {
    await conTabla({ '*:conclusion': true }, async () => {
      const xml = await genPQ();
      const conc = conclusiones(xml);
      expect(conc.length).toBeGreaterThan(0);
      for (const t of conc) expect(previaConSalto(xml, t)).toBe(true);
    });
  });
});

describe('Objetivo en su propia línea (etiqueta sola + texto debajo)', () => {
  const parasDe = (xml) => [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => m[0]);
  const texto = (p) => p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ :/g, ':').trim();
  const genPQ = async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.PQ)));
    const r = await P.generar('PQ', u8, banco, DRAFT, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, dec(a.datos)]));
    return { r, xml: arch['word/document.xml'] };
  };

  test('cada ensayo del banco: etiqueta sola + texto en el párrafo siguiente', async () => {
    const { r, xml } = await genPQ();
    const raw = parasDe(xml);
    const paras = raw.map(texto);
    const numDe = (p) => {
      const pr = (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p) || [''])[0];
      const n = /<w:numId w:val="(\d+)"/.exec(pr);
      const l = /<w:ilvl w:val="(\d+)"/.exec(pr);
      return { numId: n && n[1], ilvl: l && +l[1] };
    };
    // etiquetas exactas: una por ensayo del banco + 4 bloques fijos (desviaciones, integridad, informe, nota)
    expect(paras.filter((t) => t === 'Objetivo:')).toHaveLength(r.ensayos.length + 4);
    // el texto del objetivo de cada ensayo NO comparte párrafo con la etiqueta
    // y va en SUBNIVEL (7.2.1.1): mismo numId, ilvl +1 respecto a la etiqueta
    for (const id of r.ensayos) {
      const art = banco.fases.PQ.find((i) => i.id === id);
      const obj = art.secciones.find((s) => /^objetivo/i.test(s.et || ''));
      const plano = obj.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        .replace(/^Objetivo:\s*/i, '');
      const idx = paras.findIndex((t) => t.includes(plano.slice(0, 30)));
      expect(idx).toBeGreaterThan(0);
      expect(paras[idx].startsWith('Objetivo:')).toBe(false);
      expect(/<w:numId/.test(raw[idx])).toBe(true);
      const lab = numDe(raw[idx - 1]);
      const txt = numDe(raw[idx]);
      expect(paras[idx - 1]).toBe('Objetivo:');
      expect(txt.numId).toBe(lab.numId);
      expect(txt.ilvl).toBe(lab.ilvl + 1);
    }
  });

  describe('parámetros por entidad H-05/#1', () => {
  test('parametrosFamilia trae ayuda por parametro', () => {
    const mz = P.parametrosFamilia('mezclador');
    expect(mz.length).toBeGreaterThan(0);
    expect(mz.every((p) => Boolean(p.ayuda))).toBe(true);
    const err = mz.find((p) => p.clave === 'mz_err_vel');
    expect(err.ayuda).toMatch(/Error de velocidad/);
    expect(err.ayuda).toMatch(/Fuente:/);
  });

  test('parametrosFamilia por familia con claves estables', () => {
    const mz = P.parametrosFamilia('mezclador').map((p) => p.clave);
    expect(mz).toContain('mz_err_vel');
    expect(mz).toContain('pqmz_rendimiento');
    expect(P.parametrosFamilia('mezclador').every((p) => p.label && p.unidad)).toBe(true);
    expect(P.parametrosFamilia('lecho-fluido').map((p) => p.clave)).toContain('lf_rsd_humedad');
    expect(P.parametrosFamilia('estabilidad').map((p) => p.clave)).toContain('est_sobreimpulso');
    expect(P.parametrosFamilia('tableteadora')).toEqual([]);
  });

  test('aplicarLimites usa el borrador y marca aprobado con fuente URS', () => {
    const items = [{ id: 'EQ-OQ-MZ-006', bloque: 3, secciones: [{ et: 'Procedimiento', html: 'Error menor o igual a ±[2]% en los tres puntos' }] }];
    const d = { param_mz_err_vel: '3', ursCodigo: 'URS-01', ursVersion: '2.0' };
    const out = P.aplicarLimites(items, d);
    expect(out[0].secciones[0].html).toContain('±3%');
    expect(out[0].secciones[0].html).not.toContain('[2]');
    expect(out[0].limitesAplicados[0].estado).toBe('aprobado');
    expect(out[0].limitesAplicados[0].fuente).toBe('URS URS-01 v2.0');
    // sin borrador: valor de catálogo provisional (sin regresión)
    const out0 = P.aplicarLimites(items);
    expect(out0[0].secciones[0].html).toContain('±2%');
    expect(out0[0].limitesAplicados[0].estado).not.toMatch(/^aprobado/i);
  });

  test('paramsFaltantes reporta lo sin valor', () => {
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    try {
      const falt0 = P.paramsFaltantes('OQ', 'equipos', 'mezclador', 'ambas', {});
      expect(falt0.map((p) => p.clave)).toContain('mz_err_vel');
      const d = { param_mz_err_vel: '3', param_mz_t_corto: '1', param_mz_t_medio: '10', param_mz_t_largo: '30' };
      expect(P.paramsFaltantes('OQ', 'equipos', 'mezclador', 'ambas', d)).toEqual([]);
    } finally { delete globalThis.BancoEquipos; }
  });
});

describe('H-05/H-08/H-09/H-11: límites, bloques fijos y trazabilidad', () => {
    test('aplicarLimites sustituye "[n]" desde la tabla (EQ-OQ-MZ-006)', () => {
      const items = [{ id: 'EQ-OQ-MZ-006', bloque: 3, secciones: [{ et: 'Procedimiento', html: 'Error menor o igual a ±[2]% en los tres puntos' }] }];
      const out = P.aplicarLimites(items);
      expect(out[0].secciones[0].html).toContain('±2%');
      expect(out[0].secciones[0].html).not.toContain('[2]');
      expect(out[0].limitesAplicados.length).toBeGreaterThan(0);
    });

    test('limitesPendientes detecta tokens sin entrada y provisionales', () => {
      const items = [
        { id: 'EQ-OQ-MZ-006', bloque: 3, secciones: [{ et: 'Procedimiento', html: '±[2]%' }] },
        { id: 'EQ-XX-999', bloque: 3, secciones: [{ et: 'Procedimiento', html: 'límite [7] días' }] },
      ];
      const r = P.limitesPendientes(items);
      expect(r.sinEntrada).toEqual(['EQ-XX-999 [7]']);
      expect(r.provisionales).toEqual(['EQ-OQ-MZ-006 [2]']);
    });

    test('bloquesFijos trae desviaciones, integridad de datos e informe (fuera de resumen)', () => {
      const f = P.bloquesFijos('OQ');
      expect(f.map((x) => x.titulo)).toEqual(['DESVIACIONES Y REENSAYOS', 'INTEGRIDAD DE DATOS Y REGISTROS', 'INFORME DE CALIFICACIÓN Y DICTAMEN DE LIBERACIÓN', 'NOTA AL ANALISTA — DATOS DE SITIO Y EJECUCIÓN']);
      expect(f.every((x) => x.fijo && x.bloque === 3)).toBe(true);
      expect(P.bloquesFijos('XX')).toEqual([]);
    });

    test('la nota al analista cierra el protocolo con el traspaso de datos de sitio', () => {
      const nota = P.bloquesFijos('PQ').at(-1);
      const texto = nota.secciones.map((s) => s.html).join(' ');
      expect(nota.fijo).toBe('nota');
      expect(texto).toMatch(/no los define ni los ajusta después de ver los datos/);
      expect(texto).toMatch(/No Aplica/);
      expect(texto).toMatch(/calibración vigente/);
    });

    test('la nota lista los pendientes del protocolo con sus IDs', () => {
      const ensayos = [{ id: 'EQ-OQ-999', analisis: 'si', secciones: [{ et: 'Criterio de aceptación', html: 'Pendiente de confirmación' }] }];
      const nota = P.bloquesFijos('OQ', ensayos).at(-1);
      const txt = nota.secciones.find((s) => s.et === 'Pendientes').html;
      expect(txt).toMatch(/Pendientes de este protocolo \(2\)/);
      expect(txt).toContain('EQ-OQ-999');
      expect(txt).not.toMatch(/Criticidad sin declarar/);
      expect(txt).toMatch(/Análisis sin plan estadístico/);
      expect(txt).toMatch(/Criterio con valor por definir/);
      expect(txt).not.toMatch(/Instrumentos y prerrequisitos sin declarar/);
    });

    test('un ensayo de medición sin instrumento sí queda pendiente; uno documental no', () => {
      const medicion = {
        id: 'EQ-OQ-998', criticidad: 'Alta',
        secciones: [{ et: 'Plan estadístico', html: 'Variable = temperatura; unidad = °C. Tipo de dato = continua.' }],
      };
      const documental = {
        id: 'EQ-OQ-997', criticidad: 'Alta',
        secciones: [{ et: 'Procedimiento', html: 'Revisar que las guardas y tapas estén instaladas.' }],
      };
      const txt = P.bloquesFijos('OQ', [medicion, documental]).at(-1).secciones.find((s) => s.et === 'Pendientes').html;
      expect(txt).toContain('EQ-OQ-998');
      expect(txt).not.toContain('EQ-OQ-997');
      expect(txt).toMatch(/Instrumentos y prerrequisitos sin declarar/);
    });

    test('la nota no confunde "independiente" ni "pendiente" geométrico con un criterio por definir', () => {
      const ensayos = [
        { id: 'EQ-OQ-901', criticidad: 'Alta', instrumentos: 'Patrón', analisis: 'si',
          secciones: [{ et: 'Criterio de aceptación', html: 'Protección independiente del lazo de control.' }, { et: 'Plan estadístico', html: 'n = 3' }] },
        { id: 'SIS-OQ-902', criticidad: 'Alta', instrumentos: 'Nivel',
          secciones: [{ et: 'Criterio de aceptación', html: 'Pendiente ≥ 1 % hacia el punto de drenaje.' }] },
      ];
      const txt = P.bloquesFijos('OQ', ensayos).at(-1).secciones.find((s) => s.et === 'Pendientes').html;
      expect(txt).not.toMatch(/Criterio con valor por definir/);
      expect(txt).toMatch(/Ninguno/);
    });

    test('la nota confirma el alcance restringido sin borrar el ensayo', () => {
      const ensayos = [{
        id: 'SIS-PQ-AP-015', aplica: 'WFI', criticidad: 'Alta', instrumentos: 'LAL',
        secciones: [{ et: 'Criterio de aceptación', html: '≤ 0,25 UE/mL' }, { et: 'Plan estadístico', html: 'n = 3' }],
      }];
      const txt = P.bloquesFijos('PQ', ensayos).at(-1).secciones.find((s) => s.et === 'Pendientes').html;
      expect(txt).toMatch(/Alcance restringido/);
      expect(txt).toContain('SIS-PQ-AP-015 (aplica a WFI)');
    });

    test('el DQ de almacenes usa la plantilla y anexa sus ensayos', async () => {
      const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.DQ)));
      const ensayosDQ = (banco.fases.DQ || []).filter((x) => x.kind === 'ensayo');
      expect(ensayosDQ.length).toBeGreaterThan(0);
      const r = await P.generarDQScaffold(u8, DRAFT, ENT, ensayosDQ);
      const xml = dec((await P._interno.leerZip(r.bytes)).find((a) => a.nombre === 'word/document.xml').datos);
      expect(xml).toMatch(/CALIFICACIÓN DE DISEÑO/i);
      expect(xml).toContain('ANEXO — ENSAYOS DE DISEÑO');
      expect(xml).toContain(ensayosDQ[0].id);
    });

    test('sin pendientes, la nota lo declara en vez de callar', () => {
      const ensayos = [{
        id: 'EQ-OQ-001', criticidad: 'Alta', instrumentos: 'Balanza calibrada',
        secciones: [{ et: 'Criterio de aceptación', html: 'RSD ≤ 2,0 %' }, { et: 'Plan estadístico', html: 'n = 3 réplicas' }],
      }];
      const txt = P.bloquesFijos('OQ', ensayos).at(-1).secciones.find((s) => s.et === 'Pendientes').html;
      expect(txt).toMatch(/Ninguno/);
    });

    test('lo marcado como por confirmar se conserva y sale en rojo', () => {
      const ls = P._interno.lineas('Conductividad ≤ <span class="por-confirmar">1,3 µS/cm</span>');
      expect(ls.at(-1)).toContain('\u00011,3 µS/cm\u0002');
      const tpl = '<w:p><w:pPr><w:rPr><w:rFonts w:ascii="Tahoma"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Tahoma"/></w:rPr></w:r></w:p>';
      const xml = P._interno.parrafo(tpl, [{ t: ls.at(-1) }]);
      expect(xml).toContain('<w:color w:val="C00000"/>');
      expect(xml).not.toContain('\u0001');
      expect(xml).not.toContain('\u0002');
    });

    test('los datos de ensayo sin declarar salen en rojo en la cabecera (criticidad queda para el analista)', () => {
      const cab = P._interno.cabeceraResultado({});
      expect(cab).toContain('Criticidad: ____________');
      expect(cab).not.toContain('\u0001Por definir por el responsable');
      expect(cab).toContain('Instrumentos: No aplica (ensayo sin medición)');
      const medible = P._interno.cabeceraResultado({
        secciones: [{ et: 'Plan estadístico', html: 'Tipo de dato = continua' }],
      });
      expect(medible).toContain('\u0001Tabla de instrumentos del protocolo');
      const explicito = P._interno.cabeceraResultado({
        secciones: [{ et: 'Procedimiento', html: 'Pesar la carga con balanza.' }],
      });
      expect(explicito).toContain('\u0001Tabla de instrumentos del protocolo');
      const software = P._interno.cabeceraResultado({
        id: 'SW-OQ-COM-011',
        secciones: [{ et: 'Procedimiento', html: 'Medir tiempos de respuesta y throughput.' }],
      });
      expect(software).toContain('Instrumentos: No aplica (ensayo sin medición)');
    });

    test('la nota de pendientes llega al ensayo generado, no se descarta', () => {
      const e = P._interno.estructura({
        secciones: [{ et: 'Pendientes', html: '<strong>Nota:</strong><br>Pendientes de este protocolo:<br>- <span class="por-confirmar">x</span>' }],
      }, { genero: 'm', numero: 1, entidad: 'equipo' });
      expect(e.notas.join(' ')).toContain('Pendientes de este protocolo');
      expect(e.notas.join(' ')).toContain('\u0001x\u0002');
    });

    test('rtmLineas arma trazabilidad por ensayo', () => {
      const d = { ursCodigo: 'URS-01', ursVersion: '1.0', riesgoCodigo: 'AR-01', riesgoVersion: '2.0' };
      const ls = P.rtmLineas(d, [{ id: 'EQ-OQ-RC-001' }, { id: null }]);
      expect(ls[0]).toContain('URS-01');
      expect(ls).toContain('EQ-OQ-RC-001 → URS URS-01 · Riesgo AR-01');
      expect(P.rtmLineas({}, [{ id: 'X' }])).toEqual([]);
    });
  });
});

describe('nombreArchivo', () => {
  test('formato FASE-CÓDIGO NOMBRE.docx', () => {
    expect(P.nombreArchivo('DQ', { codigo: '4002058', descripcion: 'Autoclave' }, { id: 'autoclave', nombre: 'Autoclave' }))
      .toBe('DQ-4002058 AUTOCLAVE.docx');
    expect(P.nombreArchivo('IQ', DRAFT, ENT)).toBe('IQ-CF-01 CUARTO FRIO PRINCIPAL.docx');
  });

  test('normaliza tildes y símbolos al charset del backend', () => {
    expect(P.nombreArchivo('DQ', { codigo: '400999', descripcion: 'Túnel de despirogenización (V / bins)' }, {}))
      .toBe('DQ-400999 TUNEL DE DESPIROGENIZACION V BINS.docx');
  });

  test('no duplica el prefijo de fase y cae a entidad/SIN-CODIGO', () => {
    expect(P.nombreArchivo('OQ', { codigo: 'OQ-4001', descripcion: 'Autoclave' }, {})).toBe('OQ-4001 AUTOCLAVE.docx');
    expect(P.nombreArchivo('PQ', {}, { nombre: 'Mezclador (V / bins)' })).toBe('PQ-SIN-CODIGO MEZCLADOR V BINS.docx');
  });
});

describe('branding por empresa (plantilla base + logo)', () => {
  const LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMCAYAAABWdVznAAAAGElEQVR4nGM4ISf3nxTMMKphNJTksCYNAJd4IcBEq2xHAAAAAElFTkSuQmCC';
  it('inyecta organización y logos en IQ desde la plantilla base', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
    const draft = { ...DRAFT, organizacion: '' };
    const r = await P.generar('IQ', u8, banco, draft, ENT, 'ambas', {
      orgName: 'Empresa Demo', logoHeader: LOGO, logoPortada: LOGO,
    });
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, a.datos]));
    const doc = dec(arch['word/document.xml']);
    const hdr = dec(arch['word/header1.xml']);
    const ftr = dec(arch['word/footer1.xml']);
    expect(doc).toContain('Empresa Demo');
    expect(hdr).toContain('EMPRESA DEMO');
    expect(ftr).toContain('EMPRESA DEMO');
    expect(doc).not.toContain('{{ORGANIZACION');
    expect(hdr).not.toContain('{{ORGANIZACION');
    expect(ftr).not.toContain('{{ORGANIZACION');
    expect(arch['word/media/image1.png'].length).toBeGreaterThan(68);
    expect(arch['word/media/image2.png'].length).toBeGreaterThan(68);
  });

  it('genera con los logos reales del preset FNDN (cabecera FNDN + portada GMP)', async () => {
    const preset = require('../backend/branding-presets.js').fndn;
    const headerPng = readFileSync(resolve(raiz, 'assets/branding/fndn-logo.png'));
    const gmpPng = readFileSync(resolve(raiz, 'assets/branding/gmp-generic.png'));
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
    const r = await P.generar('IQ', u8, banco, { ...DRAFT, organizacion: '' }, ENT, 'ambas', preset);
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, a.datos]));
    expect(dec(arch['word/header1.xml'])).toContain('FNDN SYSTEMS AND SOFTWARE');
    expect(arch['word/media/image1.png'].length).toBe(headerPng.length);
    expect(arch['word/media/image2.png'].length).toBe(gmpPng.length);
    expect(dec(arch['word/document.xml'])).not.toMatch(/<a:srcRect\b/);
  });

  it('genera con preset Laboratorios Sued (logo de cabecera + portada) y su empresa', async () => {
    const preset = require('../backend/branding-presets.js').laboratoriosSued;
    const headerPng = readFileSync(resolve(raiz, 'assets/branding/laboratorios-sued-header.png'));
    const portadaPng = readFileSync(resolve(raiz, 'assets/branding/laboratorios-sued-portada.png'));
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
    const r = await P.generar('IQ', u8, banco, { ...DRAFT, organizacion: '' }, ENT, 'ambas', preset);
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, a.datos]));
    expect(dec(arch['word/header1.xml'])).toContain('LABORATORIOS SUED, S.R.L.');
    expect(arch['word/media/image1.png'].length).toBe(headerPng.length);
    expect(arch['word/media/image2.png'].length).toBe(portadaPng.length);
  });

  it('sin logo inyecta PNG transparente RGBA (evita cuadrados visibles)', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.IQ)));
    const r = await P.generar('IQ', u8, banco, { ...DRAFT, organizacion: 'Laboratorio Nandu' }, ENT, 'ambas');
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, a.datos]));
    expect(arch['word/media/image1.png'][25]).toBe(6); // PNG RGBA
    expect(arch['word/media/image2.png'][25]).toBe(6);
  });

  it('en DQ aplica organización y logo de la empresa', async () => {
    const u8 = new Uint8Array(readFileSync(resolve(raiz, P.PLANTILLAS.DQ)));
    const ensayosDQ = (banco.fases.DQ || []).filter((x) => x.kind === 'ensayo');
    const draft = { ...DRAFT, organizacion: '' };
    const r = await P.generarDQScaffold(u8, draft, ENT, ensayosDQ, {
      orgName: 'Empresa Demo', logoHeader: LOGO, logoPortada: LOGO,
    });
    const arch = Object.fromEntries((await P._interno.leerZip(r.bytes)).map((a) => [a.nombre, a.datos]));
    expect(dec(arch['word/header1.xml'])).toContain('EMPRESA DEMO');
    expect(dec(arch['word/header1.xml'])).not.toContain('{{ORGANIZACION');
    expect(dec(arch['word/document.xml'])).toContain('Empresa Demo');
    expect(arch['word/media/image1.png'].length).toBeGreaterThan(68);
    expect(arch['word/media/image2.png'].length).toBeGreaterThan(68);
  });
});

describe('organización con caracteres XML', () => {
  it('escapa & y < al reemplazarla en document/header/footer', () => {
    const xml = '<w:t>{{ORGANIZACION}}</w:t><w:t>{{ORGANIZACION_MAYUS}}</w:t>';
    const archivos = [{ nombre: 'word/header1.xml', datos: new TextEncoder().encode(xml) }];
    P._interno.reemplazarOrgEnArchivos(archivos, 'FNDN SYSTEMS & SOFTWARE <Lab>');
    const out = dec(archivos[0].datos);
    expect(out).toContain('FNDN SYSTEMS &amp; SOFTWARE &lt;Lab&gt;');
    expect(out).toContain('FNDN SYSTEMS &amp; SOFTWARE &lt;LAB&gt;');
    expect(out).not.toMatch(/& SOFTWARE</);
    expect(out).not.toContain('{{ORGANIZACION');
  });
});
