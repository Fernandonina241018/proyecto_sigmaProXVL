// Contrato de contenido para las familias de equipos ya migradas al estándar
// §5.4 (esqueleto común + criterio individual). Se amplía MIGRADAS a medida
// que cada familia pasa por el mismo proceso.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const banco = require('../js/core/banco-equipos-data.js');

// Familias migradas. Agregar el id de familia al migrarla.
const MIGRAR_COMUNES = true;
const MIGRADAS = new Set(['tableteadora', 'encapsuladora', 'granulador', 'recubridora', 'reactor', 'llenadora', 'llenadora-tubos', 'blistera', 'etiquetadora', 'detector-metales', 'horno-secado', 'horno-vacio', 'autoclave', 'cabina-flujo', 'cabina-bioseguridad', 'sistema-cremas-vacio', 'viscosimetro', 'balanza', 'phmetro', 'espectrofotometro', 'espectrofotometro-ir', 'espectrometro', 'hplc', 'gc', 'disolutor', 'desintegrador', 'friabilometro', 'durometro', 'karl-fischer', 'toc', 'incubadora', 'centrifuga', 'termometro', 'lecho-fluido', 'mezclador', 'liofilizador', 'tunel-despirogenizacion', 'refrigerador-lab', 'congelador-lab', 'secador-bandejas', 'secador-tambor', 'polarimetro', 'refractometro', 'probador-fugas']);

const ensayos = Object.entries(banco.fases)
  .flatMap(([fase, xs]) => xs.map((x) => ({ ...x, fase })))
  .filter((e) => e.kind === 'ensayo' && (e.bloque === 2 || e.bloque === 3)
    && (MIGRADAS.has(e.familia) || (MIGRAR_COMUNES && !e.familia)));

const sec = (e, prefijo) => (e.secciones || []).find((s) => String(s.et || '').startsWith(prefijo));
const texto = (e, prefijo) => {
  const s = sec(e, prefijo);
  return s ? String(s.html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
};

describe('equipos migrados: contrato de contenido', () => {
  it('hay ensayos de las familias migradas', () => {
    expect(ensayos.length).toBeGreaterThan(0);
  });

  it('todo ensayo tiene las cinco secciones del estándar', () => {
    const faltan = [];
    for (const e of ensayos) {
      for (const prefijo of ['Objetivo', 'Procedimiento', 'Criterio', 'Documentos', 'Referencia']) {
        if (!sec(e, prefijo)) faltan.push(`${e.id}: ${prefijo}`);
      }
    }
    expect(faltan).toEqual([]);
  });

  it('todo ensayo con análisis tiene plan con variable, n y regla', () => {
    const malos = ensayos
      .filter((e) => e.analisis === 'si')
      .filter((e) => {
        const p = texto(e, 'Plan estadístico');
        return !p || !/Variable =/.test(p) || !/n =/.test(p) || !/Regla de decisión =/.test(p);
      })
      .map((e) => e.id);
    expect(malos).toEqual([]);
  });

  it('ningún criterio delega el límite al ejecutor', () => {
    const vagos = ensayos.filter((e) =>
      /dentro de lo definido|pendiente de confirmaci[oó]n|seg[uú]n lo definido|a criterio del responsable/i.test(texto(e, 'Criterio')));
    expect(vagos.map((e) => e.id)).toEqual([]);
  });

  it('todo valor propuesto declara su nota de pendiente', () => {
    const sinNota = ensayos
      .filter((e) => /por-confirmar/.test(texto(e, 'Criterio')))
      .filter((e) => !sec(e, 'Nota'))
      .map((e) => e.id);
    expect(sinNota).toEqual([]);
  });

  it('la familia migrada tiene al menos la mitad de criterios con valor', () => {
    const conValor = ensayos.filter((e) => /\d/.test(texto(e, 'Criterio'))).length;
    expect(conValor / ensayos.length).toBeGreaterThanOrEqual(0.5);
  });

  it('toda referencia cita una fuente normativa', () => {
    const sinFuente = ensayos
      .filter((e) => !/USP|ISO|IEC|EU GMP|21 CFR|OMS|ICH|Anexo/.test(texto(e, 'Referencia')))
      .map((e) => e.id);
    expect(sinFuente).toEqual([]);
  });
});

describe('rugosidad de superficies en contacto', () => {
  const todos = Object.entries(banco.fases).flatMap(([fase, xs]) => xs.map((x) => ({ ...x, fase })))
    .filter((e) => e.kind === 'ensayo');
  const rug = todos.find((e) => e.id === 'EQ-IQ-012');

  it('el ensayo común de rugosidad existe y declara el instrumento', () => {
    expect(rug).toBeTruthy();
    expect(String(rug.instrumentos || '')).toMatch(/rugos[ií]metro/i);
  });

  it('el plan de rugosidad es de variable continua (no atributo)', () => {
    const plan = texto(rug, 'Plan estadístico');
    expect(plan).toMatch(/Tipo de dato = continua/);
    expect(plan).toMatch(/n = 3/);
    expect(plan).toMatch(/µm/);
  });

  it('no cita el instructivo inexistente y sí ASME BPE', () => {
    expect(texto(rug, 'Procedimiento')).not.toMatch(/IT-VAL-0014/);
    expect(texto(rug, 'Referencia')).toMatch(/ASME BPE/);
  });

  it('las familias que citan Ra remiten a EQ-IQ-012', () => {
    for (const id of ['EQ-IQ-RC-008', 'EQ-IQ-GR-002', 'EQ-IQ-RB-002', 'EQ-IQ-CF-001']) {
      const e = todos.find((x) => x.id === id);
      expect(texto(e, 'Nota'), id).toMatch(/EQ-IQ-012/);
    }
  });
});

describe('instrumentos declarados como guía', () => {
  const todos = Object.entries(banco.fases).flatMap(([fase, xs]) => xs.map((x) => ({ ...x, fase })))
    .filter((e) => e.kind === 'ensayo');

  it('los ensayos de medición traen el nombre del instrumento', () => {
    const esperado = {
      'EQ-OQ-TB-014': /celda de carga/i,
      'EQ-OQ-LL-008': /volum[eé]trico/i,
      'EQ-OQ-LT-026': /torqu[ií]metro/i,
      'EQ-OQ-AU-014': /term[oó]metro|termopar/i,
      'EQ-IQ-012': /rugos[ií]metro/i,
    };
    for (const [id, re] of Object.entries(esperado)) {
      const e = todos.find((x) => x.id === id);
      expect(String(e && e.instrumentos), id).toMatch(re);
    }
  });

  it('el banco no inventa IDs ni números de certificado', () => {
    const conIds = todos
      .filter((e) => /certificado\s*(n[o°]|no\.)|n[o°]\s*de\s*serie|\bSN[- ]?\d/i.test(String(e.instrumentos || '')))
      .map((e) => e.id);
    expect(conIds).toEqual([]);
  });

  it('la cobertura de instrumentos no retrocede', () => {
    const con = todos.filter((e) => String(e.instrumentos || '').trim()).length;
    expect(con / todos.length).toBeGreaterThanOrEqual(0.45);
  });
});
