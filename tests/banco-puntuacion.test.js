// Regresión: los textos de ensayo se leen como líneas; cada paso/entregable
// debe cerrar con punto (o con un signo válido). Los encabezados que terminan
// en ':' y las listas ';' se omiten a propósito.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const BANCOS = [
  ['almacenes', require('../js/core/banco-almacenes-data.js')],
  ['equipos', require('../js/core/banco-equipos-data.js')],
  ['estabilidad', require('../js/core/banco-estabilidad-data.js')],
  ['sistemas', require('../js/core/banco-sistemas-data.js')],
  ['procesos', require('../js/core/banco-procesos-data.js')],
  ['software', require('../js/core/banco-software-data.js')],
  ['areas', require('../js/core/banco-areas-data.js')],
];
const SECCIONES = /^(objetivo|procedimiento|criterio|documentos entregables|nota|referencia)/i;
const FINAL = /[.!?]$/;
const NO_APLICA = /[:;]$/;
const LISTA_SOLA = /^[a-zA-Z0-9]+\)$|^[-•]$/;
const URL = /^https?:\/\/\S+$/i;

function texto(html) {
  // Sin regex de etiquetas: CodeQL marca el strip con `[^>]+` como sanitización
  // incompleta. Aquí solo se comparan puntos finales; no se sanitiza HTML.
  const s = String(html || '');
  let out = '';
  for (let i = 0; i < s.length;) {
    const abre = s.indexOf('<', i);
    if (abre < 0) { out += s.slice(i); break; }
    out += s.slice(i, abre);
    const cierra = s.indexOf('>', abre);
    if (cierra < 0) break;
    i = cierra + 1;
  }
  return out.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('puntuación del banco', () => {
  it('cada línea de ensayo cierra con punto o signo válido', () => {
    const faltan = [];
    for (const [banco, B] of BANCOS) {
      for (const [fase, xs] of Object.entries(B.fases || {})) {
        for (const e of xs) {
          if (e.kind !== 'ensayo' || !(e.bloque === 2 || e.bloque === 3)) continue;
          for (const s of e.secciones || []) {
            if (!SECCIONES.test(String(s.et || ''))) continue;
            for (const parte of String(s.html || '').split(/<br\s*\/?>/i)) {
              const t = texto(parte);
              if (!t) continue;
              if (FINAL.test(t) || NO_APLICA.test(t) || LISTA_SOLA.test(t) || URL.test(t) || /…$/.test(t)) continue;
              faltan.push(banco + ' ' + e.id + ' [' + s.et + '] ' + t.slice(-70));
            }
          }
        }
      }
    }
    expect(faltan).toEqual([]);
  });
});
