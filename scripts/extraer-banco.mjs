// Extrae un banco de ensayos HTML a js/core/banco-<cat>-data.js.
// Cubre las cuatro categorías; además lleva al JSON `tablaModelo`
// (data-tabla-modelo) y `tablaTipo` (data-tabla-tipo).
// Uso: node scripts/extraer-banco.mjs equipos [--estricto]
//   --estricto: además falla si quedan campos vacíos "[ ]" en ensayos de bloques 2-3.
// Validaciones (2026-10-05): IDs únicos en todo el banco, fases esperadas por archivo,
// data-analisis solo "si", y reporte de campos "[ ]" pendientes y valores por defecto "[n]".
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Window } from 'happy-dom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const BANCOS = {
  almacenes: { src: ['almacenes.html'], dst: 'banco-almacenes-data.js', global: 'BancoAlmacenes' },
  // equipos: banco común + un archivo por familia y fase (p. ej. IQ/OQ/PQ de lecho fluido).
  // Los artículos llevan `familia` (data-familia); ausente = común a todas.
  equipos: { src: ['equipos-comun.html', 'equipos/oq-comun.html', 'equipos/pq-comun.html', 'equipos/iq-autoclave.html', 'equipos/iq-tunel-despirogenizacion.html', 'equipos/iq-liofilizador.html', 'equipos/iq-reactor.html', 'equipos/iq-horno-vacio.html', 'equipos/iq-llenadora.html', 'equipos/oq-llenadora.html', 'equipos/oq-llenadora-tubos.html', 'equipos/pq-llenadora.html', 'equipos/pq-llenadora-tubos.html', 'equipos/iq-lecho-fluido.html', 'equipos/iq-tableteadora.html', 'equipos/iq-encapsuladora.html', 'equipos/iq-granulador.html', 'equipos/iq-recubridora.html', 'equipos/iq-blistera.html', 'equipos/iq-detector-metales.html', 'equipos/iq-etiquetadora.html', 'equipos/iq-mezclador.html', 'equipos/iq-horno-secado.html', 'equipos/iq-sistema-cremas-vacio.html', 'equipos/iq-llenadora-tubos.html', 'equipos/iq-secador-bandejas.html', 'equipos/iq-secador-tambor.html', 'equipos/iq-refrigerador-lab.html', 'equipos/iq-congelador-lab.html', 'equipos/iq-cabina-flujo.html', 'equipos/iq-cabina-bioseguridad.html', 'equipos/oq-reactor.html', 'equipos/pq-reactor.html', 'equipos/oq-sistema-cremas-vacio.html', 'equipos/pq-sistema-cremas-vacio.html', 'equipos/oq-tableteadora.html', 'equipos/pq-tableteadora.html', 'equipos/oq-encapsuladora.html', 'equipos/pq-encapsuladora.html', 'equipos/oq-granulador.html', 'equipos/pq-granulador.html', 'equipos/oq-recubridora.html', 'equipos/pq-recubridora.html', 'equipos/oq-blistera.html', 'equipos/pq-blistera.html', 'equipos/oq-detector-metales.html', 'equipos/pq-detector-metales.html', 'equipos/oq-etiquetadora.html', 'equipos/pq-etiquetadora.html', 'equipos/oq-lecho-fluido.html', 'equipos/oq-autoclave.html', 'equipos/oq-mezclador.html', 'equipos/oq-horno.html', 'equipos/pq-lecho-fluido.html', 'equipos/pq-autoclave.html', 'equipos/pq-mezclador.html', 'equipos/pq-horno.html', 'equipos/pq-horno-vacio.html', 'equipos/oq-horno-vacio.html', 'equipos/oq-refrigerador-lab.html', 'equipos/pq-refrigerador-lab.html', 'equipos/oq-congelador-lab.html', 'equipos/pq-congelador-lab.html', 'equipos/oq-balanza.html', 'equipos/oq-viscosimetro.html',
    // Banco de ensayos 2026-11-08/2026-12-30: 8 familias M (OQ+PQ) y 18 instrumentos L (OQ).
    // Generados por scripts/generar-bancos-equipos.mjs.
    'equipos/oq-liofilizador.html', 'equipos/pq-liofilizador.html',
    'equipos/oq-tunel-despirogenizacion.html', 'equipos/pq-tunel-despirogenizacion.html',
    'equipos/oq-secador-bandejas.html', 'equipos/pq-secador-bandejas.html',
    'equipos/oq-secador-tambor.html', 'equipos/pq-secador-tambor.html',
    'equipos/oq-cabina-flujo.html', 'equipos/pq-cabina-flujo.html',
    'equipos/oq-cabina-bioseguridad.html', 'equipos/pq-cabina-bioseguridad.html',
    'equipos/oq-compactadora-rodillos.html', 'equipos/pq-compactadora-rodillos.html',
    'equipos/oq-molino.html', 'equipos/pq-molino.html',
    'equipos/oq-phmetro.html', 'equipos/oq-espectrofotometro.html',
    'equipos/oq-espectrofotometro-ir.html', 'equipos/oq-espectrometro.html',
    'equipos/oq-hplc.html', 'equipos/oq-gc.html', 'equipos/oq-disolutor.html',
    'equipos/oq-desintegrador.html', 'equipos/oq-friabilometro.html',
    'equipos/oq-durometro.html', 'equipos/oq-karl-fischer.html',
    'equipos/oq-toc.html', 'equipos/oq-incubadora.html',
    'equipos/oq-centrifuga.html', 'equipos/oq-termometro.html', 'equipos/oq-polarimetro.html', 'equipos/oq-refractometro.html', 'equipos/oq-probador-fugas.html'], dst: 'banco-equipos-data.js', global: 'BancoEquipos' },
  // estabilidad: banco común de cámaras ICH Q1A (sin familias por ahora).
  estabilidad: { src: ['estabilidad/iq-camaras.html', 'estabilidad/oq-camaras.html', 'estabilidad/pq-camaras.html'], dst: 'banco-estabilidad-data.js', global: 'BancoEstabilidad' },
  // sistemas: un archivo por familia y fase (p. ej. OQ/PQ de agua purificada).
  // F2.4: el IQ de sistemas ya existe en docs/banco-ensayos/sistemas/iq-*.html;
  // se cablea al banco para que el generador pueda emitir la fase IQ.
  sistemas: { src: ['sistemas/iq-agua-purificada.html', 'sistemas/iq-hvac.html', 'sistemas/iq-vapor-limpio.html', 'sistemas/iq-aire-comprimido.html', 'sistemas/oq-agua-purificada.html', 'sistemas/pq-agua-purificada.html', 'sistemas/oq-hvac.html', 'sistemas/pq-hvac.html', 'sistemas/oq-vapor-limpio.html', 'sistemas/pq-vapor-limpio.html', 'sistemas/oq-aire-comprimido.html', 'sistemas/pq-aire-comprimido.html'], dst: 'banco-sistemas-data.js', global: 'BancoSistemas' },
  // procesos: común global + grupo + forma. Solo PQ por ahora.
  procesos: { src: ['procesos/pq-comun.html', 'procesos/pq-solidos.html', 'procesos/pq-comprimidos.html', 'procesos/pq-capsulas.html', 'procesos/pq-granulados-polvos.html',
    'procesos/pq-semisolidos.html', 'procesos/pq-cremas.html', 'procesos/pq-pomadas.html', 'procesos/pq-geles.html',
    'procesos/pq-liquidos.html', 'procesos/pq-soluciones.html', 'procesos/pq-suspensiones.html', 'procesos/pq-emulsiones.html'], dst: 'banco-procesos-data.js', global: 'BancoProcesos' },
  // software: núcleo común + plantillas generales GAMP 5 Cat 3/4/5 y Excel.
  software: { src: ['software/software-comun.html', 'software/cat3.html', 'software/cat4.html', 'software/cat5.html', 'software/excel.html'], dst: 'banco-software-data.js', global: 'BancoSoftware' },
  // áreas: salas limpias grados A/B/C/D (propuesta base DQ/IQ/OQ/PQ).
  areas: { src: ['areas/dq-salas-limpias.html', 'areas/iq-salas-limpias.html', 'areas/oq-salas-limpias.html', 'areas/pq-salas-limpias.html'], dst: 'banco-areas-data.js', global: 'BancoAreas' },
};
const cat = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'equipos';
const ESTRICTO = process.argv.includes('--estricto');
const cfg = BANCOS[cat];
if (!cfg) { console.error('Categoría desconocida: ' + cat + ' (' + Object.keys(BANCOS).join(', ') + ')'); process.exit(1); }
const DST = join(root, 'js', 'core', cfg.dst);

const FASES = ['dq', 'iq', 'oq', 'pq'];

// Contrato de fases por archivo: un archivo "oq-*.html" debe traer section#fase-oq, etc.
// Los bancos completos (almacenes) traen las cuatro; el común de equipos solo IQ.
const FASES_ARCHIVO = { 'almacenes.html': FASES, 'equipos-comun.html': ['iq'] };
function fasesEsperadas(s) {
 if (FASES_ARCHIVO[s]) return FASES_ARCHIVO[s];
 const m = s.match(/(?:^|\/)(dq|iq|oq|pq)-[^/]+\.html$/);
 return m ? [m[1]] : FASES;
}

function text(el) {
 return (el.textContent || '').replace(/\s+/g, ' ').trim();
}

// Los ensayos se leen como líneas (<br>): cada paso/entregable debe cerrar con
// punto. No se tocan encabezados que terminan en ':' ni listas ';'/signos.
// Se aplica al extraer para que el banco que consume el generador quede
// normalizado sin editar a mano miles de líneas de los HTML fuente.
const LISTA_SOLA = /^[a-zA-Z0-9]+\)$|^[-•]$/;
function normalizarPuntos(html) {
 const partes = String(html || '').split(/(<br\b[^>]*>)/i);
 for (let i = 0; i < partes.length; i += 2) {
  let seg = partes[i];
  if (!seg || !seg.trim()) continue;
  const texto = seg.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<')
   .replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (!texto) continue;
  if (/[.!?]$/.test(texto) || /[:;]$/.test(texto)) continue;
  if (/[…]$/.test(texto) || LISTA_SOLA.test(texto)) continue;
  if (/^https?:\/\/\S+$/i.test(texto)) continue;
  seg = seg.replace(/(\s|&nbsp;)+$/i, '');
  // El texto puede cerrar con un tag inline después de un espacio; el punto
  // debe quedar pegado a la última palabra, no después del espacio.
  seg = seg.replace(/(\s|&nbsp;)+(?=(<\/[a-zA-Z][^>]*>\s*)+$)/gi, '');
  partes[i] = seg + '.';
 }
 return partes.join('').replace(/(\s|&nbsp;)+\./gi, '.');
}

function extractTable(table) {
 const rows = [...table.querySelectorAll('tr')].map((tr) =>
 [...tr.querySelectorAll('th,td')].map((c) => text(c))
 ).filter((r) => r.length);
 if (!rows.length) return null;
 return { headers: rows[0], rows: rows.slice(1) };
}

function extractArticle(art) {
 const id = art.getAttribute('data-id') || '';
 const bloque = parseInt(art.getAttribute('data-bloque') || '3', 10);
 const cond = art.getAttribute('data-cond') || 'ambas';
 const titulo = text(art.querySelector('h3') || { textContent: id });
 const item = { kind: 'ensayo', id, bloque, cond, titulo, secciones: [], tabla: null };
 if (bloque === 4) item.kind = 'resumen';
 if (art.classList.contains('tabla-info')) item.kind = 'tabla';
 const tm = art.getAttribute('data-tabla-modelo');
 if (tm) item.tablaModelo = tm;
 const tt = art.getAttribute('data-tabla-tipo');
 if (tt) item.tablaTipo = tt;
 // F2: cabecera del resultado. Opcionales: si el banco no los declara, el
 // generador usa una referencia al bloque correspondiente (no inventa datos).
 for (const [attr, key] of [['data-criticidad', 'criticidad'], ['data-prerrequisitos', 'prerrequisitos'], ['data-instrumentos', 'instrumentos'], ['data-aplica', 'aplica'], ['data-subtipo', 'subtipo'], ['data-granulacion', 'granulacion']]) {
  const v = art.getAttribute(attr);
  if (v) item[key] = v;
 }
 // data-analisis="si": el ensayo documenta un parámetro que se sustenta con
 // análisis estadístico (paso + entregable de data cruda y reporte en el banco).
 // Solo se admite "si"; cualquier otro valor es un error de redacción del banco.
 const an = art.getAttribute('data-analisis');
 if (an !== null && an !== '') {
 if (an !== 'si') throw new Error('data-analisis="' + an + '" en ' + id + ': el único valor válido es "si" (o quitar el atributo)');
 item.analisis = an;
 }
 const fam = art.getAttribute('data-familia');
 if (fam) item.familia = fam;
 art.querySelectorAll('p').forEach((p) => {
 const strong = p.querySelector('strong');
 const html = p.innerHTML.trim();
 if (strong && /:$/.test(text(strong))) {
 item.secciones.push({ et: text(strong).replace(/:$/, ''), html: normalizarPuntos(html) });
 } else if (html) {
 item.secciones.push({ et: '', html: normalizarPuntos(html) });
 }
 });
 const table = art.querySelector('table');
 if (table) item.tabla = extractTable(table);
 return item;
}

async function main() {
 const out = { version: '', fases: {} };
 const versiones = [];
 const vistos = new Map(); // id -> "archivo (FASE)"
 const pendientes = []; // campos "[ ]" sin completar
 const porDefecto = []; // valores "[n]" por defecto
 for (const s of cfg.src) {
 const SRC = join(root, 'docs', 'banco-ensayos', s);
 const html = readFileSync(SRC, 'utf-8');
 const window = new Window();
 const doc = new window.DOMParser().parseFromString(html, 'text/html');
 const stamp = doc.querySelector('[data-banco-version]');
 if (stamp) versiones.push(text(stamp));
 for (const f of fasesEsperadas(s)) {
 if (!doc.querySelector('section[id="fase-' + f + '"]')) throw new Error(s + ': falta section#fase-' + f + ' (fase esperada para este archivo)');
 }
 for (const f of FASES) {
 const sec = doc.querySelector('section[id="fase-' + f + '"]');
 if (!sec) continue; // un archivo de familia solo trae su fase
 const famSec = sec.getAttribute('data-familia') || '';
 const items = [];
 sec.querySelectorAll('[data-bloque]').forEach((el) => {
 const tag = el.tagName.toLowerCase();
 // familia del ítem o, en su defecto, de la sección (archivos por familia)
 const famItem = el.getAttribute('data-familia') || famSec || '';
 if (tag === 'article') {
 const it = extractArticle(el);
 if (famItem && !it.familia) it.familia = famItem;
 if (it.id) {
 const donde = s + ' (' + f.toUpperCase() + ')';
 if (vistos.has(it.id)) throw new Error('ID duplicado ' + it.id + ': ' + vistos.get(it.id) + ' y ' + donde);
 vistos.set(it.id, donde);
 }
 if (it.kind === 'ensayo' && (it.bloque === 2 || it.bloque === 3)) {
 const plano = it.secciones.map((x) => x.html.replace(/<[^>]+>/g, ' ')).join(' ');
 const vacios = (plano.match(/\[(?:\s|&nbsp;)*\]/g) || []).length;
 const defs = (plano.match(/\[[0-9][^\]]*\]/g) || []);
 if (vacios) pendientes.push(it.id + ' (' + vacios + ')');
 if (defs.length) porDefecto.push(it.id + ' ' + defs.join(' '));
 }
 items.push(it);
 } else if (tag === 'div') {
 const div = {
 kind: 'div',
 clase: el.getAttribute('class') || '',
 bloque: parseInt(el.getAttribute('data-bloque') || '1', 10),
 html: el.innerHTML.trim(),
 };
 const fam = el.getAttribute('data-familia') || famSec;
 if (fam) div.familia = fam;
 items.push(div);
 }
 });
 out.fases[f.toUpperCase()] = (out.fases[f.toUpperCase()] || []).concat(items);
 }
 await window.close();
 }
 if (pendientes.length) {
 const msg = 'Campos "[ ]" sin completar en ' + pendientes.length + ' ensayos: ' + pendientes.join(', ');
 if (ESTRICTO) throw new Error(msg);
 console.warn('AVISO: ' + msg);
 }
 if (porDefecto.length) console.log('Valores por defecto "[n]" (revisar contra la URS): ' + porDefecto.length + ' ensayos');
 out.version = versiones.join(' + ') || 'sin-version';
 const total = Object.values(out.fases).flat().filter((i) => i.kind === 'ensayo' || i.kind === 'resumen' || i.kind === 'tabla').length;
 const js = '// Generado por scripts/extraer-banco.mjs ' + cat + ' — NO EDITAR A MANO.\n'
 + '// Fuente: docs/banco-ensayos/' + cfg.src.join(' + docs/banco-ensayos/') + ' (versión: ' + out.version + ').\n'
 + 'var ' + cfg.global + ' = ' + JSON.stringify(out, null, 1) + ';\n'
 + 'if (typeof module !== "undefined" && module.exports) module.exports = ' + cfg.global + ';\n';
 writeFileSync(DST, js);
 console.log('OK: ' + DST + ' · ' + total + ' artículos · ' + vistos.size + ' IDs únicos · versión ' + out.version);
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
