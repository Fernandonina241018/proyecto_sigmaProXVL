// ========================================
// plantilla-docx.js — StatAnalyzer Pro · Área de Validaciones
// Genera los protocolos IQ / OQ / PQ usando como PLANTILLA los modelos
// Word originales (docs/plantillas/*.docx): se conservan encabezado,
// portada, estilos, numeración, firmas, tablas de conclusión, referencias,
// anexos, historial y pie. Solo se reemplaza el contenido de los ensayos
// del procedimiento por los ensayos del banco (BancoAlmacenes).
//
// Sin dependencias: el ZIP y el XML se manejan aquí. Inflate/deflate usan
// zlib en Node (tests) o Compression Streams en el navegador.
// El DQ sigue en generador-docx.js.
// ========================================

const PlantillaDocx = (() => {
  const FASES = ['IQ', 'OQ', 'PQ'];
  const PLANTILLAS = {
    IQ: 'docs/plantillas/IQ-1-400AAAA.docx',
    OQ: 'docs/plantillas/OQ-1-400AAAA.docx',
    PQ: 'docs/plantillas/PQ-1-400AAAA.docx',
    DQ: 'docs/plantillas/DQ-1-400AAAA.docx',
  };
  // Procesos usa la plantilla PQ y reemplaza los rótulos de equipo por proceso.
  // Si Calidad entrega una plantilla propia, se cambia solo esta ruta.
  const PLANTILLAS_CAT = {
    procesos: { PQ: 'docs/plantillas/PQ-1-400AAAA.docx' },
  };
  function plantilla(fase, cat) {
    return (PLANTILLAS_CAT[cat] && PLANTILLAS_CAT[cat][fase]) || PLANTILLAS[fase];
  }
  const COND_TXT = { est: 'estática', dina: 'dinámica', ambas: 'estática y dinámica' };
  const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  const OPC = {
    // Apagado: el código vive solo en la tabla Resumen ("CÓDIGO — título").
    // Se conserva la opción por compatibilidad (pasar a true lo reimprime).
    incluirCodigoEnsayo: false, // línea "Código del ensayo en el banco: ALM-IQ-001" (trazabilidad)
    itemsRegistroPorDefecto: 12, // filas de la tabla de registro (modelo OQ/PQ)
    maxItemsRegistro: 60,
    // Ensayos OQ/PQ que usan la tabla de registro del modelo (Área / Tiempo /
    // Frecuencia / Límite + ítems). El resto usa lista de verificación C/NC.
    // Un artículo del banco puede forzarlo con `tablaTipo: 'registro' | 'verificacion'`.
    reRegistro: /mapeo|distribuci[oó]n de (temperatura|humedad)|perfil t[eé]rmico|estudio t[eé]rmico/i,
  };

  // Salto de página por ensayo: id del banco -> false = continúa en flujo,
  // cualquier otro valor o ausente = abre página nueva (comportamiento actual).
  // Vive aquí (no en el banco) porque el banco se regenera desde el HTML.
  const SALTO_PAGINA = {};
  const debeSaltar = (art) => !art || SALTO_PAGINA[art.id] !== false;

  // Salto de página por acápite (H1 numerado del TOC, '1'..'11'):
  // 'n' -> false = continúa en flujo; ausente = abre página nueva.
  // El acápite 1 (Firmas) nunca lleva salto (página 1 del documento).
  // Acápites principales: abren página salvo los cortos 4/5 (alcance y
  // responsabilidades) y 10/11 (anexos e historial), que comparten página.
  const SALTO_H1 = {'4': false, '5': false, '10': false, '11': false};
  const debeSaltarH1 = (num) => SALTO_H1[String(num)] !== false;

  // Salto de página por H2 del modelo con número de TOC ('6.1', '6.2', ...):
  // 'n' -> true = abre página nueva; ausente = en flujo (comportamiento actual).
  // Solo aplica a H2 del modelo; los del banco (ensayos, USP, resumen) los
  // manda SALTO_PAGINA / su código propio.
  const SALTO_H2 = {};
  const debeSaltarH2 = (num) => SALTO_H2[String(num)] === true;

  // Salto previo por tabla de ensayo: clave 'ENSAYO_ID:TIPO' o comodín '*:TIPO'
  // (TIPO: conclusion, verificacion, registro, modelo). true = la tabla abre
  // página nueva (párrafo con salto antes de ella); ausente = en flujo.
  // Empieza con conclusiones; el resto de tipos se activan igual cuando se pida.
  const SALTO_TABLA = {
    '*:conclusion': false,   // la conclusión sigue debajo de la tabla si cabe
    '*:verificacion': true,  // la tabla de verificación abre página
    '*:registro': true,      // la tabla de registro abre página
    '*:modelo': true         // las tablas clonadas del modelo abren página
  };
  const debeSaltarTabla = (id, tipo) => {
    const v = SALTO_TABLA[String(id) + ':' + tipo];
    if (v !== undefined) return !!v;
    return !!SALTO_TABLA['*:' + tipo];
  };
  // Párrafo de salto para insertar antes de una tabla (las tablas no aceptan
  // pageBreakBefore directo). El TOC lo ignora (no es Heading).
  const saltoPrevio = () => '<w:p><w:pPr><w:pageBreakBefore/></w:pPr><w:r><w:t xml:space="preserve"></w:t></w:r></w:p>';

  let zipProv = null; // { inflate(u8)->Promise<u8>, deflate(u8)->Promise<u8> | null }

  // Mapa styleId -> nombre de estilo (styles.xml), para plantillas re-guardadas
  // con IDs numéricos. Se carga en cada generar().
  let ESTILOS = {};
  function cargarEstilos(archivos) {
    ESTILOS = {};
    try {
      const st = archivos.find((a) => a.nombre === 'word/styles.xml');
      if (!st) return;
      const sx = dec(st.datos);
      const re = /<w:style[^>]*w:styleId="([^"]+)"[^>]*>[\s\S]*?<w:name w:val="([^"]+)"/g;
      let m;
      while ((m = re.exec(sx))) ESTILOS[m[1]] = m[2];
    } catch (e) { /* sigue con mapa vacío */ }
  }

  // ---------------------------------------------------------------
  // ZIP (lectura de plantillas y escritura del .docx)
  // ---------------------------------------------------------------
  const u16 = (b, o) => b[o] | (b[o + 1] << 8);
  const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  const enc = (s) => new TextEncoder().encode(s);
  const dec = (u8) => new TextDecoder('utf-8').decode(u8);

  function proveedorZip() {
    if (zipProv) return zipProv;
    try {
      if (typeof process !== 'undefined' && process.versions && process.versions.node && typeof require === 'function') {
        const z = require('zlib');
        zipProv = {
          inflate: async (u8) => new Uint8Array(z.inflateRawSync(u8)),
          deflate: async (u8) => new Uint8Array(z.deflateRawSync(u8)),
        };
        return zipProv;
      }
    } catch (e) { /* sigue */ }
    if (typeof DecompressionStream !== 'undefined' && typeof Response !== 'undefined' && typeof Blob !== 'undefined') {
      const pasar = (u8, S) => new Response(new Blob([u8]).stream().pipeThrough(new S('deflate-raw')))
        .arrayBuffer().then((b) => new Uint8Array(b));
      zipProv = {
        inflate: (u8) => pasar(u8, DecompressionStream),
        deflate: typeof CompressionStream !== 'undefined' ? (u8) => pasar(u8, CompressionStream) : null,
      };
      return zipProv;
    }
    throw new Error('El navegador no soporta descompresión (DecompressionStream). Actualice el navegador.');
  }

  function configurar(o) {
    if (o && o.zip) zipProv = o.zip;
    if (o && o.opciones) Object.assign(OPC, o.opciones);
  }

  async function leerZip(u8) {
    let e = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (u32(u8, i) === 0x06054b50) { e = i; break; }
    }
    if (e < 0) throw new Error('Plantilla .docx inválida (sin directorio ZIP).');
    const n = u16(u8, e + 10);
    let p = u32(u8, e + 16);
    const prov = proveedorZip();
    const out = [];
    for (let k = 0; k < n; k++) {
      if (u32(u8, p) !== 0x02014b50) throw new Error('Plantilla .docx dañada (directorio ZIP).');
      const metodo = u16(u8, p + 10);
      const tamC = u32(u8, p + 20);
      const ln = u16(u8, p + 28), lx = u16(u8, p + 30), lc = u16(u8, p + 32);
      const loc = u32(u8, p + 42);
      const nombre = dec(u8.subarray(p + 46, p + 46 + ln));
      const ini = loc + 30 + u16(u8, loc + 26) + u16(u8, loc + 28);
      const crudo = u8.subarray(ini, ini + tamC);
      let datos;
      if (metodo === 0) datos = crudo.slice();
      else if (metodo === 8) datos = await prov.inflate(crudo);
      else throw new Error('Compresión ZIP no soportada en la plantilla: ' + metodo);
      out.push({ nombre, datos });
      p += 46 + ln + lx + lc;
    }
    return out;
  }

  let CRC_T = null;
  function crc32(u8) {
    if (!CRC_T) {
      CRC_T = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC_T[i] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  async function escribirZip(archivos) {
    const prov = proveedorZip();
    const trozos = [];
    const central = [];
    let off = 0;
    const w16 = (a, o, v) => { a[o] = v & 0xff; a[o + 1] = (v >>> 8) & 0xff; };
    const w32 = (a, o, v) => { a[o] = v & 0xff; a[o + 1] = (v >>> 8) & 0xff; a[o + 2] = (v >>> 16) & 0xff; a[o + 3] = (v >>> 24) & 0xff; };
    for (const f of archivos) {
      const nombre = enc(f.nombre);
      const crc = crc32(f.datos);
      let comp = f.datos, metodo = 0;
      if (prov.deflate) {
        try {
          const c = await prov.deflate(f.datos);
          if (c.length < f.datos.length) { comp = c; metodo = 8; }
        } catch (e) { /* se guarda sin comprimir */ }
      }
      const h = new Uint8Array(30);
      w32(h, 0, 0x04034b50); w16(h, 4, 20); w16(h, 6, 0x0800); w16(h, 8, metodo);
      w16(h, 10, 0); w16(h, 12, 0x21); w32(h, 14, crc); w32(h, 18, comp.length);
      w32(h, 22, f.datos.length); w16(h, 26, nombre.length); w16(h, 28, 0);
      trozos.push(h, nombre, comp);
      const c = new Uint8Array(46);
      w32(c, 0, 0x02014b50); w16(c, 4, 20); w16(c, 6, 20); w16(c, 8, 0x0800); w16(c, 10, metodo);
      w16(c, 12, 0); w16(c, 14, 0x21); w32(c, 16, crc); w32(c, 20, comp.length);
      w32(c, 24, f.datos.length); w16(c, 28, nombre.length); w32(c, 42, off);
      central.push(c, nombre);
      off += 30 + nombre.length + comp.length;
    }
    const tamCentral = central.reduce((s, a) => s + a.length, 0);
    const fin = new Uint8Array(22);
    w32(fin, 0, 0x06054b50); w16(fin, 8, archivos.length); w16(fin, 10, archivos.length);
    w32(fin, 12, tamCentral); w32(fin, 16, off);
    const todo = trozos.concat(central, [fin]);
    const total = todo.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let p = 0;
    for (const a of todo) { out.set(a, p); p += a.length; }
    return out;
  }

  // ---------------------------------------------------------------
  // Utilidades XML (texto WordprocessingML)
  // ---------------------------------------------------------------
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const desc = (s) => String(s || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

  // Fuente única de los DOCX: se toma de la variable global DOCX_CONFIG
  // (js/core/docx-config.js). En Node se carga el mismo módulo por require.
  let _docxCfgMod = null;
  function _docxConfig() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.DOCX_CONFIG) return globalThis.DOCX_CONFIG;
      if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
        if (!_docxCfgMod) _docxCfgMod = require('./docx-config.js');
        if (_docxCfgMod) return _docxCfgMod;
      }
    } catch (e) {}
    return { fuente: 'Tahoma' };
  }
  function _escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function _fuenteDocx() {
    try { return String(_docxConfig().fuente || 'Tahoma').trim() || 'Tahoma'; } catch (e) { return 'Tahoma'; }
  }
  function _rFonts(fuente) {
    const f = _escAttr(fuente || _fuenteDocx());
    return '<w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:cs="' + f + '" />';
  }
  function _normalizarFuenteXml(xml, fuente) {
    const f = _escAttr(fuente || _fuenteDocx());
    const tag = '<w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:cs="' + f + '" />';
    let out = String(xml || '').replace(/<w:rFonts\b[^>]*\/>/g, () => tag);
    out = out.replace(/<w:rFonts\b[^>]*>[^<]*<\/w:rFonts>/g, () => tag);
    out = out.replace(/(<a:(?:latin|ea|cs)\b[^>]*typeface=")[^"]*(")/g, (m, a, b) => a + f + b);
    return out;
  }
  function aplicarFuenteEnArchivos(archivos, fuente) {
    const f = fuente || _fuenteDocx();
    for (const a of archivos || []) {
      if (!/^word\/.*\.xml$/i.test(a.nombre)) continue;
      const xml = dec(a.datos);
      if (xml.indexOf('w:rFonts') === -1 && xml.indexOf('typeface=') === -1) continue;
      a.datos = enc(_normalizarFuenteXml(xml, f));
    }
  }

  function finElemento(xml, ini, tag) {
    const re = new RegExp('<(/?)' + tag + '(?=[\\s>/])[^>]*?(/?)>', 'g');
    re.lastIndex = ini;
    let d = 0, m;
    while ((m = re.exec(xml))) {
      if (m[1]) { d--; if (d === 0) return re.lastIndex; }
      else if (m[2]) { if (d === 0) return re.lastIndex; }
      else d++;
    }
    throw new Error('XML de plantilla mal formado (' + tag + ').');
  }

  function hijos(xml) {
    const out = [];
    let i = 0;
    while (i < xml.length) {
      const lt = xml.indexOf('<', i);
      if (lt < 0) break;
      const m = /^<([\w:]+)/.exec(xml.slice(lt, lt + 64));
      if (!m) { i = lt + 1; continue; }
      const fin = finElemento(xml, lt, m[1]);
      out.push({ tag: m[1], xml: xml.slice(lt, fin) });
      i = fin;
    }
    return out;
  }

  const texto = (xml) => {
    let s = '';
    const re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g;
    let m;
    while ((m = re.exec(xml))) s += desc(m[1]);
    return s;
  };
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const sinEsp = (s) => String(s || '').replace(/\s+/g, '');

  function pPrDe(p) {
    const m = /^<w:p\b[^>]*>\s*(<w:pPr>[\s\S]*?<\/w:pPr>)/.exec(p);
    return m ? m[1] : '';
  }
  function info(parte) {
    if (parte.tag !== 'w:p') return { tag: parte.tag, texto: norm(texto(parte.xml)) };
    const ppr = pPrDe(parte.xml);
    const est = /<w:pStyle w:val="([^"]+)"/.exec(ppr);
    // Las plantillas re-guardadas en Word/OnlyOffice traen IDs numéricos
    // (939 = "Heading 1"); se resuelven por styles.xml con tolerancia de idioma.
    let estilo = est ? est[1] : '';
    const nom = ESTILOS[estilo];
    if (nom) estilo = nom;
    if (/^\s*heading\s*1\s*$/i.test(estilo) || /^\s*t[íi]tulo\s*1\s*$/i.test(estilo)) estilo = 'Heading1';
    else if (/^\s*heading\s*2\s*$/i.test(estilo) || /^\s*t[íi]tulo\s*2\s*$/i.test(estilo)) estilo = 'Heading2';
    const il = /<w:ilvl w:val="(\d+)"/.exec(ppr);
    const ni = /<w:numId w:val="(\d+)"/.exec(ppr);
    return {
      tag: 'w:p',
      estilo,
      ilvl: il ? +il[1] : null,
      numId: ni ? ni[1] : null,
      texto: norm(texto(parte.xml)),
    };
  }

  const limpiarRPr = (r) => String(r || '')
    .replace(/<w:color w:val="FF0000"[^>]*\/>/g, '')
    .replace(/<w:highlight[^>]*\/>/g, '');

  function rPrRun(p, n) {
    // rPr del n-ésimo run (0 = primero); si no hay runs, el rPr de la marca de párrafo.
    const re = /<w:r(?:\s[^>]*)?>\s*(<w:rPr>[\s\S]*?<\/w:rPr>)?/g;
    let m, k = 0, ult = null;
    while ((m = re.exec(p))) { ult = m[1] || ''; if (k === n) return ult; k++; }
    if (ult !== null) return ult;
    const mp = /<w:pPr>[\s\S]*?(<w:rPr>[\s\S]*?<\/w:rPr>)[\s\S]*?<\/w:pPr>/.exec(p);
    return mp ? mp[1] : '';
  }

  function negrita(rpr, si) {
    let r = limpiarRPr(rpr) || '<w:rPr></w:rPr>';
    r = r.replace(/<w:bCs\/>/g, '').replace(/<w:b\/>/g, '');
    if (si) {
      if (/<w:rFonts[^>]*\/>/.test(r)) r = r.replace(/(<w:rFonts[^>]*\/>)/, '$1<w:b/><w:bCs/>');
      else r = r.replace('<w:rPr>', '<w:rPr><w:b/><w:bCs/>');
    }
    return r;
  }

  const run = (rpr, t) => '<w:r>' + rpr + '<w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>';

  // Texto marcado para confirmar: se escribe en rojo en el DOCX.
  const ROJO_INI = '\u0001';
  const ROJO_FIN = '\u0002';
  function colorRojo(rpr) {
    let r = rpr || '<w:rPr></w:rPr>';
    r = r.replace(/<w:color\b[^>]*\/>/g, '');
    if (/<w:rPr\/>/.test(r)) return r.replace('<w:rPr/>', '<w:rPr><w:color w:val="C00000"/></w:rPr>');
    if (/<w:rPr>/.test(r)) return r.replace('<w:rPr>', '<w:rPr><w:color w:val="C00000"/>');
    return '<w:rPr><w:color w:val="C00000"/></w:rPr>';
  }
  function expandirRojo(segs) {
    const out = [];
    (segs || []).forEach((s) => {
      const t = String(s.t == null ? '' : s.t);
      let i = 0;
      while (i < t.length) {
        const a = t.indexOf(ROJO_INI, i);
        const b = a < 0 ? -1 : t.indexOf(ROJO_FIN, a + 1);
        if (a < 0 || b < 0) { out.push({ t: t.slice(i), b: s.b, rpr: s.rpr }); break; }
        if (a > i) out.push({ t: t.slice(i, a), b: s.b, rpr: s.rpr });
        out.push({ t: t.slice(a + 1, b), b: s.b, rpr: s.rpr, rojo: true });
        i = b + 1;
      }
    });
    return out;
  }

  function ajustarPPr(ppr, o) {
    let s = ppr || '<w:pPr></w:pPr>';
    if (o.ilvl != null) s = s.replace(/<w:ilvl w:val="\d+"\s*\/>/, '<w:ilvl w:val="' + o.ilvl + '"/>');
    if (o.numId != null) s = s.replace(/<w:numId w:val="\d+"\s*\/>/, '<w:numId w:val="' + o.numId + '"/>');
    if (o.sinNum) s = s.replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');
    s = s.replace(/<w:pageBreakBefore[^>]*\/>/g, '');
    if (o.salto) {
      const m = /^<w:pPr>(<w:pStyle[^>]*\/>)?(<w:keepNext[^>]*\/>)?(<w:keepLines[^>]*\/>)?/.exec(s);
      s = s.slice(0, m[0].length) + '<w:pageBreakBefore/>' + s.slice(m[0].length);
    }
    return s;
  }

  let BM = 90000;
  function parrafo(tpl, segs, o) {
    o = o || {};
    const ppr = ajustarPPr(pPrDe(tpl), o);
    const rNormal = rPrRun(tpl, o.runNormal == null ? 0 : o.runNormal);
    const runs = expandirRojo(segs).map((s) => {
      const r = negrita(s.rpr || rNormal, !!s.b);
      return run(s.rojo ? colorRojo(r) : r, s.t);
    }).join('');
    let bm = '', bmFin = '';
    if (o.marcador) {
      const id = BM++;
      bm = '<w:bookmarkStart w:id="' + id + '" w:name="' + o.marcador + '"/>';
      bmFin = '<w:bookmarkEnd w:id="' + id + '"/>';
    }
    return '<w:p>' + ppr + bm + runs + bmFin + '</w:p>';
  }

  function conMarcador(pXml, nombre) {
    const id = BM++;
    const ppr = pPrDe(pXml);
    const abre = /^<w:p\b[^>]*>/.exec(pXml)[0];
    const resto = pXml.slice(abre.length).replace(ppr, '');
    return abre + ppr + '<w:bookmarkStart w:id="' + id + '" w:name="' + nombre + '"/>'
      + resto.replace(/<\/w:p>$/, '<w:bookmarkEnd w:id="' + id + '"/></w:p>');
  }

  function textoParrafo(pXml, t, o) {
    // Reemplaza todo el texto del párrafo conservando pPr y el formato del primer run.
    o = o || {};
    const limpio = String(t == null ? '' : t).replace(/[\u0001\u0002]/g, '');
    const abre = /^<w:p\b[^>]*>/.exec(pXml)[0];
    const ppr = pPrDe(pXml);
    const rpr = limpiarRPr(rPrRun(pXml, 0));
    return abre + ppr + (o.bold != null ? run(negrita(rpr, o.bold), limpio) : run(rpr, limpio)) + '</w:p>';
  }

  // Mantiene una tabla en una sola página (filas sin partir + keepNext en cada párrafo
  // salvo la última fila), para que la CONCLUSIÓN no quede cortada entre páginas.
  function juntar(tbl) {
    const fs = filas(tbl);
    const out = fs.map((tr, k) => {
      let x = /<w:trPr>/.test(tr) ? tr.replace(/<w:trPr>/, '<w:trPr><w:cantSplit/>')
        : tr.replace(/^<w:tr\b[^>]*>/, (m) => m + '<w:trPr><w:cantSplit/></w:trPr>');
      if (k < fs.length - 1) {
        x = x.replace(/<w:p(?=[ >])([^>]*)>(\s*<w:pPr>(<w:pStyle[^>]*\/>)?)?/g, (m, at, conPPr, est) => {
          if (conPPr) return '<w:p' + at + '><w:pPr>' + (est || '') + '<w:keepNext/>';
          return '<w:p' + at + '><w:pPr><w:keepNext/></w:pPr>';
        });
      }
      return x;
    });
    return conFilas(tbl, out);
  }

  let SDT = 700000000;
  function clonar(xml) {
    // Clon apto para insertar varias veces: ids de controles únicos, sin paraId ni marcadores.
    return xml
      .replace(/ w14:(paraId|textId)="[^"]*"/g, '')
      .replace(/<w:bookmark(Start|End)\b[^>]*\/>/g, '')
      .replace(/<w:id w:val="-?\d+"\/>/g, () => '<w:id w:val="' + (SDT++) + '"/>');
  }

  // Reemplazo de texto dentro de párrafos (aunque el texto esté partido en varios runs).
  function reemplazarEnParrafo(p, buscar, valor, despuesDe) {
    const re = /(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/g;
    /** @type {Array<{i:number,len:number,open:string,txt:string,close:string,nuevo?:string}>} */
    const nodos = [];
    let m;
    while ((m = re.exec(p))) nodos.push({ i: m.index, len: m[0].length, open: m[1], txt: desc(m[2]), close: m[3] });
    const full = nodos.map((n) => n.txt).join('');
    let desde = 0;
    if (despuesDe) {
      const k = full.indexOf(despuesDe);
      if (k < 0) return p;
      desde = k + despuesDe.length;
    }
    const idx = full.indexOf(buscar, desde);
    if (idx < 0) return p;
    const fin = idx + buscar.length;
    let pos = 0;
    /** @type {{i:number,len:number,open:string,txt:string,close:string,nuevo?:string}|null} */
    let primero = null;
    nodos.forEach((n) => {
      const a = pos, b = pos + n.txt.length;
      pos = b;
      n.nuevo = n.txt;
      if (b <= idx || a >= fin || (a === b)) return;
      const antes = idx > a ? n.txt.slice(0, idx - a) : '';
      const despues = fin < b ? n.txt.slice(fin - a) : '';
      n.nuevo = antes + (primero ? '' : valor) + despues;
      if (!primero) primero = n;
    });
    if (!primero) return p;
    let out = p;
    for (let k = nodos.length - 1; k >= 0; k--) {
      const n = nodos[k];
      if (n.nuevo === n.txt) continue;
      const open = /xml:space/.test(n.open) ? n.open : n.open.replace('<w:t', '<w:t xml:space="preserve"');
      out = out.slice(0, n.i) + open + esc(n.nuevo) + n.close + out.slice(n.i + n.len);
    }
    const iniRun = Math.max(out.lastIndexOf('<w:r>', primero.i), out.lastIndexOf('<w:r ', primero.i));
    if (iniRun >= 0) out = out.slice(0, iniRun) + limpiarRPr(out.slice(iniRun, primero.i)) + out.slice(primero.i);
    return out;
  }

  function reemplazarTexto(xml, buscar, valor, despuesDe) {
    let n = 0;
    const out = xml.replace(/<w:p[ >](?:(?!<w:p[ >])[\s\S])*?<\/w:p>/g, (p) => {
      const r = reemplazarEnParrafo(p, buscar, valor, despuesDe);
      if (r !== p) n++;
      return r;
    });
    return { xml: out, n };
  }

  // Tablas
  const filas = (tbl) => hijos(tbl.slice(tbl.indexOf('>') + 1, tbl.lastIndexOf('</w:tbl>'))).filter((h) => h.tag === 'w:tr').map((h) => h.xml);
  const celdas = (tr) => hijos(tr.slice(tr.indexOf('>') + 1, tr.lastIndexOf('</w:tr>'))).filter((h) => h.tag === 'w:tc').map((h) => h.xml);
  function conFilas(tbl, nuevas) {
    const cuerpo = tbl.slice(tbl.indexOf('>') + 1, tbl.lastIndexOf('</w:tbl>'));
    const partes = hijos(cuerpo);
    const iniTr = partes.findIndex((h) => h.tag === 'w:tr');
    const antes = partes.slice(0, iniTr).map((h) => h.xml).join('');
    const despues = partes.filter((h, i) => i > iniTr && h.tag !== 'w:tr').map((h) => h.xml).join('');
    return tbl.slice(0, tbl.indexOf('>') + 1) + antes + nuevas.join('') + despues + '</w:tbl>';
  }
  function conCeldas(tr, nuevas) {
    const cuerpo = tr.slice(tr.indexOf('>') + 1, tr.lastIndexOf('</w:tr>'));
    const partes = hijos(cuerpo);
    let k = 0;
    const out = partes.map((h) => (h.tag === 'w:tc' ? nuevas[k++] : h.xml)).join('');
    return tr.slice(0, tr.indexOf('>') + 1) + out + '</w:tr>';
  }
  function textoCelda(tc, t, o) {
    const i = tc.search(/<w:p[ >]/);
    if (i < 0) return tc;
    const f = finElemento(tc, i, 'w:p');
    return tc.slice(0, i) + textoParrafo(tc.slice(i, f), t, o) + tc.slice(f);
  }
  function camposCelda(tc, runsXml) {
    const i = tc.search(/<w:p[ >]/);
    const f = finElemento(tc, i, 'w:p');
    const p = tc.slice(i, f);
    const abre = /^<w:p\b[^>]*>/.exec(p)[0];
    return tc.slice(0, i) + abre + pPrDe(p) + runsXml + '</w:p>' + tc.slice(f);
  }

  // ---------------------------------------------------------------
  // Contenido del banco → estructura del ensayo
  // ---------------------------------------------------------------
  function pasaCondicion(cond, filtro) {
    if (!filtro || filtro === 'ambas') return true;
    return !cond || cond === 'ambas' || cond === filtro;
  }

  // IQ de cuarto frío/congelador: el estudio no lleva humedad relativa.
  // Se vacían las referencias del template y se anula la columna HR de la
  // tabla de condiciones ambientales (el ancho se pasa a la temperatura).
  function quitarHumedad(xml) {
    let out = String(xml || '');
    out = out.replace(/<w:t([^>]*)>\s*HUMEDAD RELATIVA\s*<\/w:t>/gi, '<w:t$1></w:t>');
    out = out.replace(/<w:t([^>]*)>\s*Humedad relativa\.?\s*<\/w:t>/gi, '<w:t$1></w:t>');
    out = out.replace(/<w:t([^>]*)>\s*Humedad Relativa \(%\)\s*<\/w:t>/gi, '<w:t$1></w:t>');
    out = out.replace(/<w:tbl\b[\s\S]*?<\/w:tbl>/g, function (tbl) {
      if (tbl.indexOf('TEMPERATURA AMBIENTAL') < 0) return tbl;
      let t = tbl;
      const i = t.indexOf('TEMPERATURA AMBIENTAL');
      if (i >= 0) {
        const before = t.slice(0, i);
        let after = t.slice(i);
        after = after.replace(/<w:t([^>]*)>\s*-\s*<\/w:t>/, '<w:t$1></w:t>');
        t = before + after;
      }
      t = t.replace(/<w:gridCol w:w="2610"\s*\/>\s*<w:gridCol w:w="2790"\s*\/>/, '<w:gridCol w:w="5400"/><w:gridCol w:w="0"/>');
      t = t.replace(/<w:tcW w:w="2790"[^>]*\/>/g, '<w:tcW w:w="0" w:type="dxa"/>');
      return t;
    });
    return out;
  }

  function rangoTexto(d) {
    d = d || {};
    const g = (k) => String(d[k] == null ? '' : d[k]).trim();
    let r = '';
    if (g('temperaturaMin') || g('temperaturaMax')) r = (g('temperaturaMin') || '?') + '–' + (g('temperaturaMax') || '?') + ' °C';
    const hmin = g('humedadMin');
    const hmax = g('humedadMax');
    if (hmin && hmax) r += (r ? ' / ' : '') + 'HR ' + hmin + '–' + hmax + ' %';
    else if (hmax) r += (r ? ' / ' : '') + 'HR < ' + hmax + ' %';
    else if (hmin) r += (r ? ' / ' : '') + 'HR > ' + hmin + ' %';
    return r;
  }

  // Referencia normativa según el TIPO del equipo (dato `tipo` de ENTIDADES en
  // indexx-validaciones.js). Es la ÚNICA fuente: el banco de ensayos no
  // escribe el estándar en el texto, lo pide con la marca
  // <span class="refnorma"></span> y aquí se resuelve con esta tabla.
  //   M = maquinaria de producción → EU GMP Anexo 15 + ISPE Baseline Guide Vol. 5
  //   Q = estabilidad (ICH Q1A)     → EU GMP Anexo 15 + ICH Q1A(R2)
  //   L = instrumento analítico      → USP <1058> + EU GMP Anexo 15
  // USP <1058> es "Analytical Instrument Qualification": solo aplica a
  // instrumentos analíticos, NUNCA a maquinaria de producción.
  const REFS_NORMATIVAS = {
    M: 'EU GMP Anexo 15; ISPE Baseline Guide Vol. 5',
    Q: 'EU GMP Anexo 15; ICH Q1A(R2)',
    L: 'USP <1058> — Analytical Instrument Qualification; EU GMP Anexo 15',
  };

  function refNormativa(entidad) {
    const tipo = String((entidad && entidad.tipo) || '').trim().toUpperCase();
    if (tipo && REFS_NORMATIVAS[tipo]) return REFS_NORMATIVAS[tipo];
    return REFS_NORMATIVAS.L;
  }

  // ¿Este banco usa la marca refnorma (es decir, ¿el tipo importa aquí)?
  function bancoUsaRefNormativa(banco) {
    try {
      const fases = (banco && banco.fases) || {};
      for (const k of Object.keys(fases)) {
        for (const it of (fases[k] || [])) {
          const html = (it && it.html) || '';
          if (html.indexOf('refnorma') >= 0) return true;
          for (const s of (it && it.secciones) || []) {
            if (String((s && s.html) || '').indexOf('refnorma') >= 0) return true;
          }
        }
      }
    } catch (e) { /* fail-open */ }
    return false;
  }

  // Concordancia de artículo según la entidad. El banco escribe "el <span
  // class=equipo>" de forma fija; al reemplazar el span por el nombre hay que
  // ajustar el artículo (la Llenadora, del Balanza, etc.). El mapa cubre las
  // entidades femeninas y el plural; el resto cae en masculino singular.
  const GENERO_POR_ID = {
    tableteadora: 'f', encapsuladora: 'f', llenadora: 'f', 'llenadora-tubos': 'f', etiquetadora: 'f',
    blistera: 'f', recubridora: 'f', balanza: 'f', incubadora: 'f',
    centrifuga: 'f', 'cabina-flujo': 'f', 'cabina-bioseguridad': 'f', 'cabina-vacio': 'f',
    'cabina-est-acelerada': 'f', 'cabina-est-real': 'f',
    'incubadora-22-27': 'f', 'incubadora-38-42': 'f',
  };
  const NUMERO_POR_ID = { termometro: 'p' };
  const ARTICULOS = {
    ms: { el: 'el', del: 'del', al: 'al', un: 'un' },
    fs: { el: 'la', del: 'de la', al: 'a la', un: 'una' },
    mp: { el: 'los', del: 'de los', al: 'a los', un: 'unos' },
    fp: { el: 'las', del: 'de las', al: 'a las', un: 'unas' },
  };

  function generoDe(entidad) {
    const id = String((entidad && entidad.id) || '').trim();
    return {
      genero: (entidad && entidad.genero) || GENERO_POR_ID[id] || 'm',
      numero: (entidad && entidad.numero) || NUMERO_POR_ID[id] || 's',
    };
  }

  function ajustarArticulos(html, genero, numero) {
    const tabla = ARTICULOS[String(genero || 'm') + (numero === 'p' ? 'p' : 's')] || ARTICULOS.ms;
    return String(html || '').replace(
      /\b(el|del|al|un)(\s+)(?=<span[^>]*class=["'][^"']*\bequipo\b)/gi,
      (m, art, sp) => {
        const rep = tabla[art.toLowerCase()] || art;
        const out = art[0] === art[0].toUpperCase() ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
        return out + sp;
      }
    );
  }

  function contexto(draft, entidad, filtro, articulos) {
    const d = draft || {};
    const nombre = String(d.descripcion || '').trim() || (entidad && entidad.nombre) || '';
    const g = generoDe(entidad);
    return {
      entidad: nombre || 'almacén',
      genero: g.genero,
      numero: g.numero,
      rango: rangoTexto(d),
      cond: COND_TXT[filtro] || COND_TXT.ambas,
      lista: (articulos || []).map((a) => a.id).join(', '),
      refnorma: refNormativa(entidad),
      organizacion: String(d.organizacion || '').trim() || 'la organización',
      metodo: (function () {
        const c = String(d.metodoCodigo || '').trim();
        const v = String(d.metodoVersion || '').trim();
        return c ? c + (v ? ' v' + v : '') : '______';
      })(),
    };
  }

  const reClase = (c) => new RegExp('<span[^>]*class="[^"]*\\b' + c + '\\b[^"]*"[^>]*>[\\s\\S]*?<\\/span>', 'g');
  function congelar(html, ctx) {
    let s = String(html || '');
    s = s.replace(/\{\{ORGANIZACION\}\}/g, esc(ctx.organizacion || 'la organización'));
    s = s.replace(/\{\{ORGANIZACION_MAYUS\}\}/g, esc(String(ctx.organizacion || 'la organización').toUpperCase()));
    const pon = (v) => (m, off, str) => {
      const prev = str.charAt(off - 1);
      return (/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(prev) ? ' ' : '') + esc(v);
    };
    s = ajustarArticulos(s, ctx.genero, ctx.numero);
    s = s.replace(reClase('equipo'), pon(ctx.entidad));
    s = s.replace(reClase('rango'), (m, off, str) => (ctx.rango ? pon(ctx.rango)(m, off, str) : _textoPlano(m)));
    s = s.replace(reClase('cond'), pon(ctx.cond));
    s = s.replace(reClase('lista-resumen'), pon(ctx.lista));
    s = s.replace(reClase('refnorma'), (m, off, str) => (ctx.refnorma ? pon(ctx.refnorma)(m, off, str) : _textoPlano(m)));
    s = s.replace(reClase('metodo'), pon(ctx.metodo || '______'));
    s = s.replace(/<img[^>]*>/g, '');
    return s;
  }

  const PNG_TRANSPARENTE_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAADklEQVR4nGNgGAWgEAAAAQgAAaUERR4AAAAASUVORK5CYII=';
  function _b64ABytes(b64) {
    try {
      const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    } catch (e) { return null; }
  }
  function _pngTransparente() { return _b64ABytes(PNG_TRANSPARENTE_B64) || new Uint8Array([137,80,78,71,13,10,26,10]); }
  function _logoPngDeDataUrl(v) {
    const m = /^data:image\/png;base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(v || '').trim());
    if (!m) return null;
    const u8 = _b64ABytes(m[1].replace(/\s+/g, ''));
    if (!u8 || u8.length < 24 || u8[0] !== 137 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return null;
    return u8;
  }
  function _pngTamano(u8) {
    if (!u8 || u8.length < 24) return null;
    const w = ((u8[16] << 24) | (u8[17] << 16) | (u8[18] << 8) | u8[19]) >>> 0;
    const h = ((u8[20] << 24) | (u8[21] << 16) | (u8[22] << 8) | u8[23]) >>> 0;
    return w > 0 && h > 0 ? { w: w, h: h } : null;
  }
  function _ajustarExtentLogo(archivos, parteXml, parteRels, target, imgU8) {
    const aXml = archivos.find((a) => a.nombre === parteXml);
    const aRels = archivos.find((a) => a.nombre === parteRels);
    const png = _pngTamano(imgU8);
    if (!aXml || !aRels || !png) return;
    const rels = dec(aRels.datos);
    let rid = null;
    const relRe = /<Relationship\b[^>]*>/g;
    let rm;
    while ((rm = relRe.exec(rels))) {
      const tag = rm[0];
      const tm = /Target="([^"]+)"/.exec(tag);
      if (!tm || tm[1].replace(/^\//, '') !== target) continue;
      const im = /Id="([^"]+)"/.exec(tag);
      if (im) { rid = im[1]; break; }
    }
    if (!rid) return;
    let xml = dec(aXml.datos);
    xml = xml.replace(/<w:drawing\b[\s\S]*?<\/w:drawing>/g, (dr) => {
      if (dr.indexOf('r:embed="' + rid + '"') === -1) return dr;
      const ex = /<wp:extent\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(dr);
      if (!ex) return dr;
      const bw = +ex[1], bh = +ex[2];
      const k = Math.min(bw / png.w, bh / png.h);
      const cx = Math.max(1, Math.round(png.w * k)), cy = Math.max(1, Math.round(png.h * k));
      let out = dr.replace(/(<wp:extent\b[^>]*cx=")\d+("[^>]*cy=")\d+(")/, '$1' + cx + '$2' + cy + '$3');
      out = out.replace(/(<a:ext\b[^>]*cx=")\d+("[^>]*cy=")\d+(")/, '$1' + cx + '$2' + cy + '$3');
      // El srcRect de la plantilla recortaba el logo nuevo (p. ej. sello circular GMP).
      out = out.replace(/<a:srcRect\b[^>]*\/>|<a:srcRect\b[^>]*>[\s\S]*?<\/a:srcRect>/g, '');
      return out;
    });
    aXml.datos = enc(xml);
  }
  function aplicarLogosEnArchivos(archivos, branding) {
    const b = branding || {};
    const logoHeader = _logoPngDeDataUrl(b.logoHeader || '');
    const logoPortada = _logoPngDeDataUrl(b.logoPortada || b.logoHeader || '');
    const m1 = archivos.find((a) => a.nombre === 'word/media/image1.png');
    const m2 = archivos.find((a) => a.nombre === 'word/media/image2.png');
    if (m1) m1.datos = logoHeader || _pngTransparente();
    if (m2) m2.datos = logoPortada || _pngTransparente();
    if (logoHeader) _ajustarExtentLogo(archivos, 'word/header1.xml', 'word/_rels/header1.xml.rels', 'media/image1.png', logoHeader);
    if (logoPortada) _ajustarExtentLogo(archivos, 'word/document.xml', 'word/_rels/document.xml.rels', 'media/image2.png', logoPortada);
  }

  function reemplazarOrgEnArchivos(archivos, org) {
    const target = String(org || '').trim();
    if (!target) return;
    for (const f of archivos) {
      if (!/^word\/(?:document|header\d*|footer\d*)\.xml$/i.test(f.nombre)) continue;
      let xml = dec(f.datos);
      if (xml.indexOf('{{ORGANIZACION') === -1) continue;
      let out = xml;
      // Escapa el nombre: un '&' o '<' en la organización rompía el XML y
      // OnlyOffice dejaba de pintar el encabezado/pie.
      out = out.split('{{ORGANIZACION_MAYUS}}').join(esc(target.toUpperCase()));
      out = out.split('{{ORGANIZACION}}').join(esc(target));
      f.datos = enc(out);
    }
  }

  // Quita etiquetas en una pasada (sin regex): no deja restos por anidamiento.
  function _textoPlano(html) {
    let out = '';
    let depth = 0;
    for (const ch of String(html == null ? '' : html)) {
      if (ch === '<') depth++;
      else if (ch === '>' && depth > 0) depth--;
      else if (depth === 0) out += ch;
    }
    return out;
  }

  function lineas(html) {
    return desc(_textoPlano(String(html || '')
      // Lo que el banco marca como por confirmar se conserva para pintarlo en rojo.
      .replace(/<span[^>]*class="[^"]*por-confirmar[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, ROJO_INI + '$1' + ROJO_FIN)
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|tr)>/gi, '\n')))
      .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }

  function seccion(art, re) {
    return (art.secciones || []).filter((s) => re.test(s.et || ''));
  }
  function cuerpo(sec, ctx) {
    // Quita la etiqueta "<strong>Etiqueta:</strong>" y devuelve líneas.
    return lineas(congelar(String(sec.html || '').replace(/^\s*<strong>[^<]*:\s*<\/strong>\s*/i, ''), ctx))
      .map((l) => l.replace(/^(Objetivo|Procedimiento|Criterios? de aceptaci[oó]n|Documentos entregables|Nota|Referencia)\s*:\s*/i, ''))
      .filter(Boolean);
  }
  function niveles(ls) {
    return ls.map((l) => {
      let m = /^(\d+)[).]\s*(.+)$/.exec(l);
      if (m) return { nivel: 0, t: m[2] };
      m = /^[a-z][).]\s*(.+)$/i.exec(l);
      if (m) return { nivel: 1, t: m[1] };
      m = /^[-•–]\s*(.+)$/.exec(l);
      if (m) return { nivel: 0, t: m[1] };
      return { nivel: 0, t: l };
    });
  }

  function estructura(art, ctx) {
    const una = (re) => seccion(art, re).flatMap((s) => cuerpo(s, ctx));
    return {
      objetivo: una(/^objetivo/i).join(' '),
      procedimiento: niveles(una(/^procedimiento/i)),
      plan: una(/^plan estadístico/i).join(' '),
      criterios: una(/^criterio/i),
      entregables: niveles(una(/entregable/i)),
      notas: una(/^nota/i).concat(una(/^pendientes/i)),
      referencia: una(/^referencia/i).join(' '),
      otros: (art.secciones || []).filter((s) => !(s.et || '').trim()).flatMap((s) => lineas(congelar(s.html, ctx))),
    };
  }

  function puntosVerificacion(e) {
    // F2 (protocolo maestro): la tabla de resultados replica los CRITERIOS de
    // aceptación (una fila por criterio), no los pasos del procedimiento. Los
    // pasos son instrucciones de ejecución; el criterio es lo que se dictamina.
    // Fallback: si el ensayo no declara criterios, se conserva el procedimiento
    // para no dejar la tabla vacía (compatibilidad con bancos antiguos).
    const crit = (e.criterios || [])
      .map((c) => String(c).replace(/:$/, '').trim())
      .filter(Boolean);
    if (crit.length) return crit;
    const pts = [];
    e.procedimiento.forEach((it, i) => {
      const sig = e.procedimiento[i + 1];
      if (it.nivel === 0 && sig && sig.nivel === 1) return;
      pts.push(it.t);
    });
    return pts.map((t) => String(t).replace(/:$/, ''));
  }

  // F2: cabecera del resultado. Criticidad, prerrequisitos e instrumentos son
  // datos del ensayo; si el banco no los declara, se deja una referencia
  // explícita al bloque correspondiente. NUNCA se inventa su contenido.
  // Un ensayo requiere instrumento si su plan es de variable continua/analítica
  // o si el procedimiento/criterio declara una medición (medir, pesar, etc.).
  // Los ensayos documentales/visuales pueden no llevar instrumento.
  const RE_MEDICION_TEXTO = /\b(?:medir|mide|midi[oó]|midan|pesar|pesa|pesan|cronometrar)\b|\bcon\s+(?:un\s+)?instrumento\s+calibrado\b|\binstrumento\s+calibrado\b|\bpatr[oó]n\s+(?:certificado|calibrado)\b|\bpesas?\s+patr[oó]n\b/i;
  function requiereInstrumento(art) {
    const a = art || {};
    if (String(a.instrumentos || '').trim()) return true;
    // Los ensayos de software no llevan instrumento de medición aunque midan
    // tiempos de respuesta: la evidencia es el registro del sistema.
    if (/^SW-/i.test(String(a.id || ''))) return false;
    const secs = Array.isArray(a.secciones) ? a.secciones : [];
    const txt = (pref) => _textoPlano(String((secs.find((s) => String(s.et || '').startsWith(pref)) || {}).html || ''));
    if (/Tipo de dato\s*=\s*(?:continua|anal[ií]tico)/i.test(txt('Plan estadístico'))) return true;
    return RE_MEDICION_TEXTO.test([txt('Objetivo'), txt('Procedimiento'), txt('Criterio')].join(' '));
  }

  function cabeceraResultado(art) {
    const a = art || {};
    const rojo = (t) => ROJO_INI + t + ROJO_FIN;
    // La criticidad la asigna el analista al completar el protocolo: si el
    // banco no la trae, queda una línea en blanco (no un pendiente en rojo).
    const criticidad = String(a.criticidad || '').trim() || '____________';
    const prerrequisitos = String(a.prerrequisitos || '').trim()
      || rojo('Bloque 2 — requisitos previos del protocolo');
    const instrumentos = String(a.instrumentos || '').trim()
      || (requiereInstrumento(a) ? rojo('Tabla de instrumentos del protocolo (bloque 2)') : 'No aplica (ensayo sin medición)');
    return 'Criticidad: ' + criticidad + ' · Prerrequisitos: ' + prerrequisitos
      + ' · Instrumentos: ' + instrumentos;
  }

  // Filas de la tabla de verificación: si el ensayo lleva análisis estadístico
  // (data-analisis), la tabla de recolección sale VACÍA para llenar a mano en
  // ejecución (misma cantidad de filas que puntos, sin repetir el procedimiento).
  function puntosTabla(art, e) {
    const pts = puntosVerificacion(e);
    if (art && art.analisis) return pts.map(() => '');
    return pts;
  }

  // Títulos sin código de banco (el código vive solo en la tabla Resumen).
  // Cubre EQ-IQ-001, EQ-OQ-COM-001, EQ-PQ-LF-004, EST-OQ-010, ALM-DQ-001, etc.
  const tituloLimpio = (art) => String(art.titulo || art.id || '')
    .replace(/^[A-Z]{2,5}(?:-[A-Z]{2,5})+-\d{2,4}\s*[—–-]\s*/, '').trim();

  function fechaTexto(f) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f || ''));
    if (!m) return '';
    return m[3] + '/' + MESES[+m[2] - 1] + '/' + m[1];
  }

  // ---------------------------------------------------------------
  // Índice del DQ: tabla generada (no campo TOC) para controlar el diseño
  // y adaptar tipografía/espaciado a la cantidad de entradas.
  // ---------------------------------------------------------------
  function tocTitulo(s) {
    const t = norm(s).replace(/:+$/, '');
    if (!t) return '';
    const small = { de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, y: 1, o: 1, en: 1, a: 1, al: 1, por: 1, para: 1, con: 1, sin: 1 };
    return t.split(/\s+/).map(function (w, i) {
      const plano = w.replace(/[.,;:()%]/g, '');
      const letras = plano.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
      const todoMayus = !!letras && letras === letras.toUpperCase();
      if (!todoMayus) return w; // caja mixta y códigos
      if (i && small[plano.toLowerCase()]) return w.toLowerCase();
      if (/[0-9]/.test(plano) && /[A-Z]/.test(plano)) return w; // ALM-IQ-001
      if (plano.indexOf('/') >= 0) return w; // IQ/OQ/PQ, Y/O
      if (/^[A-Z]{2,4}$/.test(plano)) return w; // GMP, URS, HVAC, IQ
      const low = w.toLocaleLowerCase('es');
      return low.charAt(0).toLocaleUpperCase('es') + low.slice(1);
    }).join(' ');
  }

  function tocTabla(entries) {
    const n = entries.length;
    const size = 22; // 11 pt: mismo tamaño que el texto del protocolo
    const after = n <= 15 ? 40 : n <= 30 ? 20 : 0;
    const rpr = (bold) => '<w:rPr>' + _rFonts()
      + (bold ? '<w:b/><w:bCs/>' : '') + '<w:color w:val="000000" /><w:sz w:val="' + size + '" /><w:szCs w:val="' + size + '" /></w:rPr>';
    const ppr = (align, bold) => '<w:pPr><w:spacing w:after="' + after + '" w:line="240" w:lineRule="auto" />'
      + (align ? '<w:jc w:val="' + align + '" />' : '') + rpr(bold) + '</w:pPr>';
    const textP = (text, align, bold) => '<w:p>' + ppr(align, bold) + '<w:r>' + rpr(bold) + '<w:t xml:space="preserve">' + esc(text) + '</w:t></w:r></w:p>';
    const pageP = (bm) => '<w:p>' + ppr('center', false)
      + '<w:r>' + rpr(false) + '<w:fldChar w:fldCharType="begin" /></w:r>'
      + '<w:r>' + rpr(false) + '<w:instrText xml:space="preserve"> PAGEREF ' + bm + ' \\h </w:instrText></w:r>'
      + '<w:r>' + rpr(false) + '<w:fldChar w:fldCharType="separate" /></w:r>'
      + '<w:r>' + rpr(false) + '<w:t>#</w:t></w:r>'
      + '<w:r>' + rpr(false) + '<w:fldChar w:fldCharType="end" /></w:r></w:p>';
    const tcb = '<w:tcBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000" />'
      + '<w:left w:val="single" w:sz="4" w:space="0" w:color="000000" />'
      + '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000" />'
      + '<w:right w:val="single" w:sz="4" w:space="0" w:color="000000" /></w:tcBorders>';
    const cell = (w, content, shade) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa" />'
      + tcb + (shade ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2" />' : '')
      + '<w:vAlign w:val="center" /></w:tcPr>' + content + '</w:tc>';
    const rows = entries.map((e, i) => '<w:tr><w:trPr><w:cantSplit /><w:trHeight w:val="476" /></w:trPr>'
      + cell(1200, textP(e.num, 'center', e.level === 1))
      + cell(8810, textP(e.title, 'left', e.level === 1))
      + cell(800, pageP(e.bm || ('_SigmaToc' + (i + 1))))
      + '</w:tr>').join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="10810" w:type="dxa" /><w:tblInd w:w="-661" w:type="dxa" />'
      + '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="BFBFBF" />'
      + '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="BFBFBF" />'
      + '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="D9D9D9" /></w:tblBorders>'
      + '<w:tblLayout w:type="fixed" />'
      + '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1" /></w:tblPr>'
      + '<w:tblGrid><w:gridCol w:w="1200" /><w:gridCol w:w="8810" /><w:gridCol w:w="800" /></w:tblGrid>'
      + '<w:tr><w:trPr><w:trHeight w:val="432" /><w:tblHeader /></w:trPr>'
      + cell(1200, textP('ACÁPITE', 'center', true), true)
      + cell(8810, textP('DESCRIPCIÓN', 'left', true), true)
      + cell(800, textP('PÁG.', 'center', true), true)
      + '</w:tr>' + rows + '</w:tbl>';
  }

  // Todo el texto del cuerpo a 11 pt (w:sz=22), salvo los símbolos de
  // formulario (□/☐/✓), que se dejan en su tamaño para que sigan visibles.
  // Solo se aplica a word/document.xml: header/footer son partes aparte.
  function fijarTexto11(xml) {
    return String(xml || '').replace(/<w:r\b[\s\S]*?<\/w:r>/g, function (run) {
      const textos = [];
      const reTexto = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
      let m;
      while ((m = reTexto.exec(run))) textos.push(m[1]);
      const texto = textos.join('');
      if (!texto.trim()) return run;
      if (/^[\s\u25A1\u2610\u2611\u2612\u2713\u2714\u2717\u2718]+$/.test(texto)) return run;
      let out = run.replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/g, function (m, inner) {
        const limpio = inner.replace(/<w:sz\b[^>]*\/>/g, '').replace(/<w:szCs\b[^>]*\/>/g, '');
        return '<w:rPr>' + limpio + '<w:sz w:val="22" /><w:szCs w:val="22" /></w:rPr>';
      });
      out = out.replace(/<w:rPr\/>/g, '<w:rPr><w:sz w:val="22" /><w:szCs w:val="22" /></w:rPr>');
      out = out.replace(/<w:r(\s[^>]*)?>(<w:t)/g, '<w:r$1><w:rPr><w:sz w:val="22" /><w:szCs w:val="22" /></w:rPr>$2');
      return out;
    });
  }

  function tocBookmark(xml, id, name) {
    const m = /^(<w:p\b[^>]*>)([\s\S]*?)(<\/w:p>)$/.exec(xml);
    if (!m) return xml;
    const body = m[2];
    const ppr = /^<w:pPr>[\s\S]*?<\/w:pPr>/.exec(body);
    const at = ppr ? ppr[0].length : 0;
    return m[1] + body.slice(0, at) + '<w:bookmarkStart w:id="' + id + '" w:name="' + name + '" />'
      + body.slice(at) + '<w:bookmarkEnd w:id="' + id + '" />' + m[3];
  }

  // ---------------------------------------------------------------
  // DQ: scaffold desde la plantilla DQ-1-400AAAA.
  // Genera el documento con los datos del borrador (schema) y deja las
  // secciones técnicas 7.1–7.8 para completar después. No usa banco DQ.
  // ---------------------------------------------------------------
  async function generarDQScaffold(plantillaU8, draft, entidad, ensayosDQ, branding) {
    const d = Object.assign({}, draft || {});
    if (!String(d.organizacion || '').trim() && branding && branding.orgName) d.organizacion = branding.orgName;
    const nombre = String(d.descripcion || '').trim() || (entidad && entidad.nombre) || 'EQUIPO';
    const marca = String(d.marca || d.producto || d.grado || '').trim() || 'N/A';
    const modelo = String(d.modelo || d.concentracion || d.clasificacionIso || '').trim() || 'N/A';
    const area = String(d.area || d.ubicacion || '').trim() || '—';
    const codigo = String(d.codigo || '').trim() || '—';
    const version = String(d.versionProtocolo || '').trim() || '01';
    const fecha = fechaTexto(d.fecha);

    const archivos = await leerZip(plantillaU8);
    const partes = archivos.filter((a) => a.nombre === 'word/document.xml'
      || /^word\/header\d+\.xml$/.test(a.nombre)
      || /^word\/footer\d+\.xml$/.test(a.nombre));

    const reemplazarTodas = (xml, buscar, valor, despuesDe) => {
      let out = xml;
      for (let i = 0; i < 50; i++) {
        const r = reemplazarTexto(out, buscar, valor, despuesDe);
        if (!r.n || r.xml === out) break;
        out = r.xml;
      }
      return out;
    };
    const reemplazarExacto = (xml, buscar, valor) => {
      const re = new RegExp('(<w:t(?:\\s[^>]*)?>)' + buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(<\\/w:t>)', 'g');
      return xml.replace(re, (m, a, b) => a + esc(valor) + b);
    };

    partes.forEach((p) => {
      let x = dec(p.datos);
      x = reemplazarTodas(x, 'NOMBRE DEL EQUIPO', nombre.toUpperCase());
      x = reemplazarTodas(x, 'MARCA', marca, 'MARCA:');
      x = reemplazarTodas(x, 'MODELO', modelo, 'MODELO:');
      x = reemplazarTodas(x, 'CÓDIGO', codigo, 'CÓDIGO:');
      // Cajetín: DOCUMENTO NO. = DQ-CÓDIGO del schema (igual que IQ/OQ/PQ).
      if (String(d.codigo || '').trim()) x = reemplazarTodas(x, '1/400AAAA', codigo);
      x = reemplazarTodas(x, 'SELECCIONA EL ÁREA', area);
      x = reemplazarTodas(x, 'SIN MARCA NI MODELO', '');
      if (fecha) x = reemplazarTodas(x, '01/Oct/2026', fecha);
      x = reemplazarExacto(x, 'AA', version);
      p.datos = enc(x);
    });

    // Índice generado: reemplaza el campo TOC del modelo por una tabla
    // con bookmarks + PAGEREF (Word actualiza las páginas al abrir).
    const docPart = archivos.find((a) => a.nombre === 'word/document.xml');
    if (docPart) {
      cargarEstilos(archivos);
      const docXml = dec(docPart.datos);
      const iBody = docXml.indexOf('<w:body>') + 8;
      const fBody = docXml.lastIndexOf('</w:body>');
      const parts = hijos(docXml.slice(iBody, fBody));
      const inf = parts.map(info);
      const entries = [];
      let h1 = 0, h2 = 0;
      parts.forEach((p, i) => {
        const x = inf[i];
        if (!x || x.tag !== 'w:p' || !x.texto) return;
        if (x.estilo === 'Heading1') {
          h1++; h2 = 0;
          entries.push({ level: 1, num: String(h1), title: tocTitulo(x.texto), idx: i });
        } else if (x.estilo === 'Heading2' && h1) {
          h2++;
          entries.push({ level: 2, num: h1 + '.' + h2, title: tocTitulo(x.texto), idx: i });
        }
      });
      const tocAt = parts.findIndex((p) => p.tag === 'w:p' && /TOC \\o/.test(p.xml));
      if (entries.length && tocAt >= 0) {
        entries.forEach((e, i) => {
          e.bm = '_SigmaToc' + (i + 1);
          parts[e.idx].xml = tocBookmark(parts[e.idx].xml, 60000 + i, e.bm);
        });
        parts[tocAt].xml = tocTabla(entries);
        docPart.datos = enc(fijarTexto11(docXml.slice(0, iBody) + parts.map((p) => p.xml).join('') + docXml.slice(fBody)));
      }
    }

    // El índice del DQ usa PAGEREF: Word actualiza las páginas al abrir.
    const settPart = archivos.find((a) => a.nombre === 'word/settings.xml');
    if (settPart) {
      let sx = dec(settPart.datos);
      if (!/<w:updateFields\b/.test(sx)) {
        const ancla = ['<w:hdrShapeDefaults', '<w:footnotePr', '<w:endnotePr', '<w:compat', '<w:docVars', '<w:rsids', '</w:settings>']
          .find((t) => sx.indexOf(t) >= 0);
        sx = sx.replace(ancla, '<w:updateFields w:val="true"/>' + ancla);
        settPart.datos = enc(sx);
      }
    }

    // Almacenes conserva su contenido DQ: se anexa al documento base con el
    // formato de la plantilla, en vez de generar un documento aparte.
    if (Array.isArray(ensayosDQ) && ensayosDQ.length) {
      const dp = archivos.find((a) => a.nombre === 'word/document.xml');
      if (dp) {
        const run = (t, bold) => '<w:r><w:rPr>' + _rFonts()
          + (bold ? '<w:b/>' : '') + '<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>'
          + '<w:t xml:space="preserve">' + esc(String(t || '')) + '</w:t></w:r>';
        const par = (t, bold) => '<w:p><w:pPr><w:spacing w:after="80"/></w:pPr>' + run(t, bold) + '</w:p>';
        // Sin regex de etiquetas: CodeQL lo trata como sanitización incompleta.
        const soloTexto = (html) => {
          const s0 = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/&nbsp;/g, ' ');
          let out = '';
          for (let i = 0; i < s0.length;) {
            const a = s0.indexOf('<', i);
            if (a < 0) { out += s0.slice(i); break; }
            out += s0.slice(i, a);
            const b = s0.indexOf('>', a);
            if (b < 0) break;
            i = b + 1;
          }
          return out.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
        };
        let anexo = par('ANEXO — ENSAYOS DE DISEÑO', true);
        for (const e of ensayosDQ) {
          anexo += par(e.id + ' — ' + String(e.titulo || '').replace(new RegExp('^' + e.id + ' — '), ''), true);
          for (const sec of e.secciones || []) {
            for (const linea of soloTexto(sec.html)) anexo += par(linea, false);
          }
        }
        let dx = dec(dp.datos);
        const fB = dx.lastIndexOf('</w:body>');
        dx = dx.slice(0, fB) + anexo + dx.slice(fB);
        dp.datos = enc(dx);
      }
    }

    reemplazarOrgEnArchivos(archivos, String(d.organizacion || '').trim() || 'la organización');
    aplicarLogosEnArchivos(archivos, branding);
    aplicarFuenteEnArchivos(archivos);
    const bytes = await escribirZip(archivos);
    const aviso = Array.isArray(ensayosDQ) && ensayosDQ.length
      ? 'DQ generado desde la plantilla con los ensayos de diseño del banco; complete los datos de sitio antes de aprobar.'
      : 'DQ generado como documento base; complete las secciones técnicas antes de ejecutar.';
    return { bytes, avisos: [aviso] };
  }

  // ---------------------------------------------------------------
  // H-05 (auditoría FDA): tabla de límites preaprobados.
  // Cada valor por defecto "[n]" del banco tiene aquí su entrada con parámetro,
  // valor, unidad, fuente y versión. `aplicarLimites` sustituye el token en el
  // protocolo y anexa la tabla de trazabilidad; lo que no tenga entrada sale
  // en `limitesPendientes` y se rotula en el Paso 3 (nunca silencioso).
  // Estado inicial "provisional": confirmar cada valor contra la URS aprobada
  // y cambiar estado a "aprobado" con la versión de la URS como fuente.
  // ---------------------------------------------------------------
  const LIMITES = [
    { fam: 'horno-secado', clave: 'ho_temp_descarga', id: 'EQ-OQ-HO-008', token: '40', parametro: 'Temperatura segura de descarga', valor: '40', unidad: '°C', fuente: 'banco de ensayos', version: 'EQ-OQ-HO 2026-10-06 v1', estado: 'provisional — confirmar contra URS' },
    { fam: 'mezclador', clave: 'mz_err_vel', id: 'EQ-OQ-MZ-006', token: '2', parametro: 'Error de velocidad de agitación', valor: '2', unidad: '% (tolerancia ±)', fuente: 'banco de ensayos', version: 'EQ-OQ-MZ 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'mezclador', clave: 'mz_t_corto', id: 'EQ-OQ-MZ-007', token: '1', parametro: 'Tiempo corto de prueba / tolerancia de tiempo', valor: '1', unidad: 'min / %', fuente: 'banco de ensayos', version: 'EQ-OQ-MZ 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'mezclador', clave: 'mz_t_medio', id: 'EQ-OQ-MZ-007', token: '10', parametro: 'Tiempo medio de prueba', valor: '10', unidad: 'min', fuente: 'banco de ensayos', version: 'EQ-OQ-MZ 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'mezclador', clave: 'mz_t_largo', id: 'EQ-OQ-MZ-007', token: '30', parametro: 'Tiempo largo de prueba', valor: '30', unidad: 'min', fuente: 'banco de ensayos', version: 'EQ-OQ-MZ 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_rsd_humedad', id: 'EQ-PQ-LF-004', token: '5', parametro: 'RSD de humedad entre ubicaciones', valor: '5', unidad: '%', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_intervalo_muestreo', id: 'EQ-PQ-LF-005', token: '10', parametro: 'Intervalo de muestreo / superposición de curvas', valor: '10', unidad: 'min / %', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_intervalo_dp', id: 'EQ-PQ-LF-010', token: '15', parametro: 'Intervalo de registro de ΔP', valor: '15', unidad: 'min', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_rendimiento', id: 'EQ-PQ-LF-011', token: '95', parametro: 'Rendimiento mínimo', valor: '95', unidad: '%', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_perdida_finos', id: 'EQ-PQ-LF-011', token: '2', parametro: 'Pérdida máxima de finos', valor: '2', unidad: '%', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_intervalo_temp', id: 'EQ-PQ-LF-012', token: '10', parametro: 'Intervalo de registro de temperatura', valor: '10', unidad: 'min', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_intervalo_sonda', id: 'EQ-PQ-LF-013', token: '5', parametro: 'Intervalo de registro por sonda', valor: '5', unidad: 'min', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'lecho-fluido', clave: 'lf_deltaT', id: 'EQ-PQ-LF-013', token: '3', parametro: 'ΔT máximo entre sondas', valor: '3', unidad: '°C', fuente: 'banco de ensayos', version: 'EQ-PQ-LF 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'mezclador', clave: 'pqmz_rendimiento', id: 'EQ-PQ-MZ-014', token: '98', parametro: 'Rendimiento mínimo', valor: '98', unidad: '%', fuente: 'banco de ensayos', version: 'EQ-PQ-MZ 2026-10-05 v2', estado: 'provisional — confirmar contra URS' },
    { fam: 'estabilidad', clave: 'est_sobreimpulso', id: 'EST-OQ-010', token: '2', parametro: 'Sobreimpulso máximo', valor: '2', unidad: '°C', fuente: 'banco de ensayos', version: 'EST-OQ-CAM 2026-10-06 v1', estado: 'provisional — confirmar contra URS' },
    // Procesos PQ: tamaño de lote, número de lotes y % de muestreo por etapa.
    // Son propuestas: el responsable los confirma antes de generar.
    { fam: 'procesos', clave: 'lotes_ppq', id: 'PRO-PQ-GEN-011', token: 'lotes_ppq', parametro: 'Número de lotes de validación', valor: '3', unidad: 'lotes', fuente: 'FDA 2011 / EU GMP Anexo 15', version: 'propuesta', estado: 'provisional — confirmar por riesgo' },
    { fam: 'procesos', clave: 'tamano_lote', id: 'PRO-PQ-GEN-011', token: 'tamano_lote', parametro: 'Tamaño de lote', valor: '________', unidad: 'unidades', fuente: 'registro maestro de lote', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'comprimidos', clave: 'porcentaje_mezcla', id: 'PRO-PQ-CMP-014', token: 'porcentaje_mezcla', parametro: 'Muestreo de mezcla/granulación', valor: '0,1', unidad: '% del lote', fuente: 'plan de muestreo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'comprimidos', clave: 'porcentaje_compresion', id: 'PRO-PQ-CMP-014', token: 'porcentaje_compresion', parametro: 'Muestreo de compresión', valor: '0,05', unidad: '% del lote', fuente: 'plan de muestreo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'comprimidos', clave: 'porcentaje_recubrimiento', id: 'PRO-PQ-CMP-014', token: 'porcentaje_recubrimiento', parametro: 'Muestreo de recubrimiento', valor: '0,05', unidad: '% del lote', fuente: 'plan de muestreo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'comprimidos', clave: 'porcentaje_empaque', id: 'PRO-PQ-CMP-014', token: 'porcentaje_empaque', parametro: 'Muestreo de empaque', valor: '0,01', unidad: '% del lote', fuente: 'plan de muestreo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'tamano_lote_min', id: 'PRO-PQ-GEN-012', token: 'tamano_lote_min', parametro: 'Tamaño de lote mínimo', valor: '________', unidad: 'unidades', fuente: 'registro maestro de lote', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'tamano_lote_max', id: 'PRO-PQ-GEN-012', token: 'tamano_lote_max', parametro: 'Tamaño de lote máximo', valor: '________', unidad: 'unidades', fuente: 'registro maestro de lote', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'tren_equipos', id: 'PRO-PQ-GEN-012', token: 'tren_equipos', parametro: 'Tren de equipos', valor: '________', unidad: 'equipos', fuente: 'lista de equipos de la línea', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'peor_caso', id: 'PRO-PQ-GEN-012', token: 'peor_caso', parametro: 'Condición de peor caso', valor: '________', unidad: 'condición', fuente: 'análisis de riesgo del proceso', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'yield_min', id: 'PRO-PQ-GEN-013', token: 'yield_min', parametro: 'Rendimiento mínimo por etapa', valor: '95', unidad: '%', fuente: 'desarrollo del proceso', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'hold_time_max', id: 'PRO-PQ-GEN-013', token: 'hold_time_max', parametro: 'Tiempo máximo de espera', valor: '72', unidad: 'h', fuente: 'estudio de hold time', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'capability_min', id: 'PRO-PQ-GEN-014', token: 'capability_min', parametro: 'Cpk/Ppk mínimo', valor: '1,33', unidad: 'índice', fuente: 'política de Calidad', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'cpv_plan', id: 'PRO-PQ-GEN-014', token: 'cpv_plan', parametro: 'Plan de verificación continua', valor: '________', unidad: 'código/versión', fuente: 'plan CPV aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'proveedores_protocolo', id: 'PRO-PQ-GEN-021', token: 'proveedores_protocolo', parametro: 'Programa de calificación de proveedores', valor: '________', unidad: 'código/versión', fuente: 'programa aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'proveedores_criticos', id: 'PRO-PQ-GEN-021', token: 'proveedores_criticos', parametro: 'Proveedores críticos aprobados', valor: '________', unidad: 'lista', fuente: 'lista de proveedores aprobados', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'almacen_areas', id: 'PRO-PQ-GEN-022', token: 'almacen_areas', parametro: 'Áreas de almacenamiento', valor: '________', unidad: 'lista', fuente: 'plano de áreas', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'almacen_protocolo', id: 'PRO-PQ-GEN-022', token: 'almacen_protocolo', parametro: 'Calificación de áreas de almacenamiento', valor: '________', unidad: 'código/versión', fuente: 'protocolo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'almacen_mapeo', id: 'PRO-PQ-GEN-022', token: 'almacen_mapeo', parametro: 'Mapeo T/HR de áreas de almacenamiento', valor: '________', unidad: 'código/versión', fuente: 'informe de mapeo', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'sistemas_apoyo', id: 'PRO-PQ-GEN-023', token: 'sistemas_apoyo', parametro: 'Sistemas de apoyo crítico', valor: '________', unidad: 'lista', fuente: 'inventario de sistemas', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'salas_limpias', id: 'PRO-PQ-GEN-023', token: 'salas_limpias', parametro: 'Salas limpias', valor: '________', unidad: 'lista/clase', fuente: 'plano y clasificación', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'sistemas_protocolo', id: 'PRO-PQ-GEN-023', token: 'sistemas_protocolo', parametro: 'Calificación de sistemas y salas limpias', valor: '________', unidad: 'código/versión', fuente: 'protocolo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'cma_primas', id: 'PRO-PQ-GEN-015', token: 'cma_primas', parametro: 'Atributos críticos de materias primas', valor: '________', unidad: 'atributos/rangos', fuente: 'desarrollo y certificados', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'area_temp_min', id: 'PRO-PQ-GEN-016', token: 'area_temp_min', parametro: 'Temperatura mínima del área', valor: '15', unidad: '°C', fuente: 'diseño del área', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'area_temp_max', id: 'PRO-PQ-GEN-016', token: 'area_temp_max', parametro: 'Temperatura máxima del área', valor: '25', unidad: '°C', fuente: 'diseño del área', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'area_hr_max', id: 'PRO-PQ-GEN-016', token: 'area_hr_max', parametro: 'Humedad relativa máxima del área', valor: '65', unidad: '% HR', fuente: 'diseño del área', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'comprimidos', clave: 'metal_sensibilidad', id: 'PRO-PQ-CMP-019', token: 'metal_sensibilidad', parametro: 'Sensibilidad del detector de metales', valor: '1,5', unidad: 'mm', fuente: 'validación del detector', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'capsulas', clave: 'calibre_capsula', id: 'PRO-PQ-CAP-005', token: 'calibre_capsula', parametro: 'Calibre de la cápsula', valor: '________', unidad: 'calibre (000–5)', fuente: 'especificación del producto', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'limpieza_protocolo', id: 'PRO-PQ-GEN-017', token: 'limpieza_protocolo', parametro: 'Protocolo de limpieza', valor: '________', unidad: 'código/versión', fuente: 'protocolo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'transporte_protocolo', id: 'PRO-PQ-GEN-018', token: 'transporte_protocolo', parametro: 'Protocolo de transporte', valor: '________', unidad: 'código/versión', fuente: 'protocolo aprobado', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'escala_justificacion', id: 'PRO-PQ-GEN-019', token: 'escala_justificacion', parametro: 'Justificación del cambio de escala', valor: '________', unidad: 'condición', fuente: 'change control', version: 'propuesta', estado: 'provisional — confirmar' },
    { fam: 'procesos', clave: 'recalificacion_frecuencia', id: 'PRO-PQ-GEN-020', token: 'recalificacion_frecuencia', parametro: 'Frecuencia de recalificación', valor: '36', unidad: 'meses', fuente: 'política de Calidad', version: 'propuesta', estado: 'provisional — confirmar' },
  ];

  function limitesDe(id) {
    return LIMITES.filter((l) => l.id === id);
  }

  // Mejora #1: parámetros por entidad. Cada entrada LIMITES tiene `clave`
  // (estable) y `fam` (familia/entidad). El Paso 2 pide el valor con fuente
  // URS; el motor sustituye el valor del borrador o bloquea si falta.
  function campoParam(clave) {
    return 'param_' + String(clave || '').trim();
  }

  function valorParam(draft, clave) {
    const v = draft ? draft[campoParam(clave)] : null;
    const t = String(v == null ? '' : v).trim();
    return t ? t : null;
  }

  function ursFuente(draft) {
    const u = String((draft && draft.ursCodigo) || '').trim() || '?';
    const uv = String((draft && draft.ursVersion) || '').trim() || '?';
    const ok = u !== '?' && uv !== '?';
    return { texto: 'URS ' + u + ' v' + uv, ok };
  }

  // Parámetros de una familia/entidad para el Paso 2 (orden del banco).
  function parametrosFamilia(famId, grupoId) {
    const fam = String(famId || '').trim();
    const grupo = String(grupoId || '').trim();
    const vistos = {};
    return LIMITES.filter((l) => (l.fam === fam || (grupo && l.fam === grupo)) && !vistos[l.clave] && (vistos[l.clave] = true))
      .map((l) => ({
        clave: l.clave,
        label: l.parametro,
        unidad: l.unidad,
        defecto: l.valor,
        ayuda: l.parametro + ' (' + l.unidad + '). Fuente: ' + l.fuente + '. '
          + (/provisional|confirmar/i.test(l.estado || '') ? 'Confirmar antes de firmar.' : ''),
      }));
  }

  // Sustituye "[token]" por el valor del borrador (aprobado con fuente URS)
  // o por el valor de catálogo (provisional). Sin valor en ningún lado,
  // el token sobrevive y `paramsFaltantes` lo reporta para bloquear.
  function aplicarLimites(items, draft) {
    const d = draft || {};
    const urs = ursFuente(d);
    return (items || []).map((it) => {
      const ls = it && it.id ? limitesDe(it.id) : [];
      if (!ls.length) return it;
      const cl = Object.assign({}, it);
      cl.secciones = (it.secciones || []).map((s) => {
        let html = String(s.html || '');
        ls.forEach((l) => {
          const v = valorParam(d, l.clave);
          html = html.split('[' + l.token + ']').join(v != null ? v : l.valor);
        });
        return Object.assign({}, s, { html });
      });
      cl.limitesAplicados = ls.map((l) => {
        const v = valorParam(d, l.clave);
        if (v == null) return l;
        return Object.assign({}, l, {
          valor: v,
          fuente: urs.texto,
          version: urs.texto,
          estado: urs.ok ? 'aprobado' : 'confirmado en borrador — pendiente URS',
        });
      });
      return cl;
    });
  }

  const RE_LIMITE = /\[[0-9][^\]]*\]/;
  // Tokens "[n]" sin entrada en la tabla + entradas provisionales del conjunto.
  function limitesPendientes(items) {
    const sinEntrada = [];
    const provisionales = [];
    (items || []).forEach((it) => {
      if (!it || !it.id || (it.bloque !== 2 && it.bloque !== 3)) return;
      const plano = (it.secciones || []).map((s) => String(s.html || '').replace(/<[^>]+>/g, ' ')).join(' ');
      const toks = plano.match(/\[[0-9][^\]]*\]/g) || [];
      toks.forEach((t) => {
        const token = t.replace(/^\[|\]$/g, '');
        if (!limitesDe(it.id).some((l) => l.token === token)) sinEntrada.push(it.id + ' ' + t);
      });
      limitesDe(it.id).forEach((l) => {
        if (!/^aprobado/i.test(l.estado || '')) provisionales.push(it.id + ' [' + l.token + ']');
      });
    });
    return { sinEntrada, provisionales };
  }

  // Un ensayo aplica si su `familia` es la forma o su grupo, y si su
  // `subtipo` coincide con el elegido en el paso 2. Sin entidad (tests)
  // entran todos, como antes.
  function aplicaEnsayo(i, entId, grupo, draft) {
    if (!i) return false;
    if (i.familia && entId && i.familia !== entId && i.familia !== grupo) return false;
    const sub = String((draft && draft.subtipo) || '').trim();
    if (i.subtipo && i.subtipo !== sub) return false;
    const gran = String((draft && draft.tipoGranulacion) || '').trim();
    if (i.granulacion && gran) {
      const lista = String(i.granulacion).split(',').map((x) => x.trim()).filter(Boolean);
      if (lista.indexOf(gran) < 0) return false;
    }
    return true;
  }

  // Resumen de pendientes para el Paso 3 (misma selección que generar()).
  // Con borrador, los valores confirmados salen de pendientes.
  function limitesResumen(fase, catId, entId, cond, draft, grupo) {
    try {
      const b = mezclarComun(banco(catId), fase, catId);
      const items = ((b.fases && b.fases[fase]) || []).filter((i) => i.id && (i.bloque === 2 || i.bloque === 3)
        && pasaCondicion(i.cond, cond || 'ambas') && aplicaEnsayo(i, entId, grupo, draft));
      return limitesPendientes(aplicarLimites(items, draft));
    } catch (e) { return { sinEntrada: [], provisionales: [] }; }
  }

  // Parámetros sin valor en el borrador (bloquean la descarga, mejora #1/#2).
  function paramsFaltantes(fase, catId, entId, cond, draft, grupo) {
    try {
      const b = mezclarComun(banco(catId), fase, catId);
      const items = ((b.fases && b.fases[fase]) || []).filter((i) => i.id && (i.bloque === 2 || i.bloque === 3)
        && pasaCondicion(i.cond, cond || 'ambas') && aplicaEnsayo(i, entId, grupo, draft));
      const d = draft || {};
      const falt = [];
      items.forEach((it) => {
        limitesDe(it.id).forEach((l) => {
          if (valorParam(d, l.clave) == null) falt.push({ id: it.id, token: l.token, clave: l.clave, label: l.parametro, unidad: l.unidad });
        });
      });
      return falt;
    } catch (e) { return []; }
  }

  // Pendientes del protocolo concreto: se listan para que el responsable los
  // resuelva antes de la ejecución. Nunca se completan solos ni se inventan.
  function pendientesProtocolo(ensayos) {
    const lista = ensayos || [];
    const ids = (xs) => xs.slice(0, 6).map((x) => x.id).join(', ')
      + (xs.length > 6 ? ' y ' + (xs.length - 6) + ' más' : '')
      + (xs.length > 1 ? ' (' + xs.length + ' ensayos)' : '');
    const texto = (e, prefijo) => {
      const s = (e.secciones || []).find((x) => String(x.et || '').startsWith(prefijo));
      return String((s && s.html) || '');
    };
    const out = [];
    const sinPlan = lista.filter((e) => e.analisis === 'si' && !texto(e, 'Plan estadístico'));
    if (sinPlan.length) out.push('Análisis sin plan estadístico: ' + ids(sinPlan));
    const pend = lista.filter((e) => /\bpor\s+(?:definir|evaluar|confirmar)\b|\bpendiente\s+(?:de\s+(?:confirmar|confirmación|definir|definición|aprobar|aprobación|validar|validación)|del\s+responsable|por\s+(?:definir|confirmar|evaluar))\b|\bpendiente\s*[.;]?$/i.test(texto(e, 'Criterio')));
    if (pend.length) out.push('Criterio con valor por definir: ' + ids(pend));
    const sinInst = lista.filter((e) => requiereInstrumento(e) && !String(e.instrumentos || '').trim());
    if (sinInst.length) out.push('Instrumentos y prerrequisitos sin declarar: ' + ids(sinInst));
    // Ensayos que solo aplican a una parte del alcance (p. ej. endotoxinas en WFI):
    // el responsable confirma el alcance antes de ejecutar; no se borra el ensayo.
    const restringidos = lista.filter((e) => String(e.aplica || '').trim());
    if (restringidos.length) {
      out.push('Alcance restringido, confirmar antes de ejecutar: '
        + restringidos.map((e) => e.id + ' (aplica a ' + String(e.aplica).trim() + ')').join(', '));
    }
    return out;
  }

  // H-08/H-11 (auditoría FDA): bloques fijos al final de cada protocolo.
  // Se concatenan tras los ensayos del banco: salen como últimas secciones 7.x,
  // fuera del resumen (fijo:true) y sin código de banco.
  function bloquesFijos(fase, ensayosProtocolo) {
    const F = String(fase || '').toUpperCase();
    if (FASES.indexOf(F) < 0) return [];
    const desv = {
      kind: 'ensayo', id: '', bloque: 3, cond: 'ambas', fijo: 'desv',
      titulo: 'DESVIACIONES Y REENSAYOS',
      secciones: [
        { et: 'Objetivo', html: '<strong>Objetivo:</strong><br>Establecer el tratamiento de toda desviación y reensayo: el resultado original permanece intacto, se asigna causa y se aprueba antes de reensayar.' },
        { et: 'Procedimiento', html: '<strong>Procedimiento:</strong><br>1) Registrar la desviación en el momento de detectarla sin alterar el dato original<br>2) Clasificar la desviación (crítica, mayor o menor) y evaluar su impacto en los resultados<br>3) Investigar y asignar causa (asignable) de forma documentada<br>4) Definir disposición y acción correctiva con aprobación previa del revisor<br>5) Reensayar solo con aprobación previa: el reensayo no sustituye el resultado original' },
        { et: 'Criterios de aceptación', html: '<strong>Criterios de aceptación:</strong><br>Toda desviación queda registrada con causa asignable y disposición aprobada.<br>Ningún reensayo sustituye un resultado original sin aprobación previa documentada.' },
        { et: 'Documentos entregables', html: '<strong>Documentos entregables:</strong><br>- Registro de desviaciones y reensayos (anexo del informe)' },
        { et: 'Referencia', html: '<strong>Referencia:</strong><br>21 CFR 211.192; 21 CFR 211.100(b).' },
      ],
    };
    const inf = {
      kind: 'ensayo', id: '', bloque: 3, cond: 'ambas', fijo: 'informe',
      titulo: 'INFORME DE CALIFICACIÓN Y DICTAMEN DE LIBERACIÓN',
      secciones: [
        { et: 'Objetivo', html: '<strong>Objetivo:</strong><br>Plantilla del informe final de la calificación ' + F + ' con el dictamen de liberación del equipo.' },
        { et: 'Procedimiento', html: '<strong>Procedimiento:</strong><br>1) Consignar los resultados por ensayo (Cumple / No cumple) con referencia a la evidencia<br>2) Listar las desviaciones con su disposición y los reensayos ejecutados<br>3) Emitir la conclusión de la calificación<br>4) Firmar el dictamen de liberación o no liberación del equipo<br>Dictamen: ______ (LIBERADO / NO LIBERADO)<br>Nombre: ______ Firma: ______ Fecha: ______' },
        { et: 'Criterios de aceptación', html: '<strong>Criterios de aceptación:</strong><br>El informe contiene resultados por ensayo, desviaciones con disposición, conclusión y dictamen firmado.' },
        { et: 'Documentos entregables', html: '<strong>Documentos entregables:</strong><br>- Informe de calificación firmado con dictamen de liberación' },
        { et: 'Referencia', html: '<strong>Referencia:</strong><br>21 CFR 211.180; 21 CFR 211.194; EU GMP Anexo 15.' },
      ],
    };
    const di = {
      kind: 'ensayo', id: '', bloque: 3, cond: 'ambas', fijo: 'integridad',
      titulo: 'INTEGRIDAD DE DATOS Y REGISTROS',
      secciones: [
        { et: 'Objetivo', html: '<strong>Objetivo:</strong><br>Asegurar que los datos y registros generados durante la calificación cumplen los principios ALCOA+ y, cuando aplica, 21 CFR Parte 11 y EU GMP Anexo 11.' },
        { et: 'Procedimiento', html: '<strong>Procedimiento:</strong><br>1) Registrar los datos de forma contemporánea, legible, original, atribuible y completa (ALCOA+)<br>2) Corregir cualquier error con tachado de una línea, valor corregido, motivo, fecha y firma; nunca borrar ni sobrescribir<br>3) Verificar que el audit trail del equipo está activo y registra usuario, fecha, hora, valor anterior y valor nuevo<br>4) Verificar que las firmas electrónicas, si aplican, están vinculadas al registro y no son reutilizables<br>5) Verificar el respaldo y la restauración de los datos del equipo según el procedimiento aprobado<br>6) Revisar los registros por una segunda persona antes de cerrar el informe' },
        { et: 'Criterios de aceptación', html: '<strong>Criterios de aceptación:</strong><br>El 100 % de los datos es trazable a la persona, fecha, hora e instrumento.<br>No existen borrados, sobrescrituras ni registros incompletos.<br>El audit trail y el respaldo están activos y verificados.<br>La revisión por segunda persona está firmada.' },
        { et: 'Documentos entregables', html: '<strong>Documentos entregables:</strong><br>- Registro de revisión de datos y trazabilidad<br>- Evidencia de audit trail y de respaldo/restauración' },
        { et: 'Referencia', html: '<strong>Referencia:</strong><br>21 CFR Parte 11; EU GMP Anexo 11; PIC/S PI 041; OMS TRS 1033 Anexo 5; ALCOA+.' },
      ],
    };
    const nota = {
      kind: 'ensayo', id: '', bloque: 3, cond: 'ambas', fijo: 'nota',
      titulo: 'NOTA AL ANALISTA — DATOS DE SITIO Y EJECUCIÓN',
      secciones: [
        { et: 'Objetivo', html: '<strong>Objetivo:</strong><br>Dejar constancia de los datos que completa el analista durante la ejecución y de los que ya están definidos en este protocolo y no se redefinen.' },
        ...(Array.isArray(ensayosProtocolo) ? [(() => {
          const pend = pendientesProtocolo(ensayosProtocolo);
          const html = pend.length
            ? '<strong>Nota:</strong><br>Pendientes de este protocolo (' + pend.length + '):<br>' + pend.map((t) => '- <span class="por-confirmar">' + t + '</span>').join('<br>')
              + '<br>Los pendientes en rojo deben resolverse y aprobarse antes de la ejecución; el analista no los define durante la corrida.'
            : '<strong>Nota:</strong><br>Pendientes de este protocolo: Ninguno. El contenido está completo; el analista solo agrega datos de sitio y ejecución.';
          return { et: 'Pendientes', html };
        })()] : []),
        { et: 'Procedimiento', html: '<strong>Procedimiento:</strong><br>1) Identificar el equipo: marca, modelo, código interno, número de serie y ubicación; verificar que coinciden con la entidad del protocolo<br>2) Registrar la fecha, la hora y el turno reales de cada verificación, y las condiciones ambientales cuando el ensayo lo exija<br>3) Completar la tabla de instrumentos con el ID de cada instrumento usado y su certificado de calibración vigente<br>4) Anexar los datos crudos y el reporte estadístico generado, con su identificador y fecha<br>5) Registrar desviaciones y reensayos con su disposición, según el bloque de desviaciones<br>6) Completar las firmas por rol (ejecutor, revisor, aprobador) con nombre, fecha y hora' },
        { et: 'Criterios de aceptación', html: '<strong>Criterios de aceptación:</strong><br>Todos los campos de sitio y ejecución están completos, legibles y trazables a la persona, fecha y equipo.<br>Los criterios de aceptación, los límites y el plan estadístico son los de este protocolo y la URS/AR referenciada; el analista no los define ni los ajusta después de ver los datos.<br>Si un criterio no puede aplicarse, se registra una desviación con disposición aprobada; no se declara «No Aplica» sin aprobación previa de Calidad.' },
        { et: 'Documentos entregables', html: '<strong>Documentos entregables:</strong><br>- Protocolo ejecutado con datos crudos y reporte estadístico anexos<br>- Registro de desviaciones y reensayos<br>- Informe de calificación firmado con dictamen de liberación' },
        { et: 'Referencia', html: '<strong>Referencia:</strong><br>21 CFR 211.160(b); 21 CFR 211.194(a); EU GMP Anexo 15; ALCOA+; URS/AR del sistema o equipo.' },
      ],
    };
    return [desv, di, inf, nota];
  }

  // H-09 (auditoría FDA): anexo de trazabilidad URS–riesgo–ensayo.
  function rtmLineas(d, items) {
    const u = String((d && d.ursCodigo) || '').trim();
    const uv = String((d && d.ursVersion) || '').trim();
    const r = String((d && d.riesgoCodigo) || '').trim();
    const rv = String((d && d.riesgoVersion) || '').trim();
    if (!u && !r) return [];
    const out = ['TRAZABILIDAD URS–RIESGO–ENSAYO: URS ' + (u || '—') + ' v' + (uv || '—')
      + ' · Análisis de riesgo ' + (r || '—') + ' v' + (rv || '—')];
    (items || []).forEach((it) => {
      if (it && it.id) out.push(it.id + ' → URS ' + (u || '—') + ' · Riesgo ' + (r || '—'));
    });
    return out;
  }

  // Líneas de trazabilidad para el anexo (valor, unidad, fuente y versión).
  function lineasLimites(items) {
    const vistos = {};
    const out = [];
    (items || []).forEach((it) => {
      (it && it.limitesAplicados || []).forEach((l) => {
        const k = it.id + ' [' + l.token + ']';
        if (vistos[k]) return;
        vistos[k] = true;
        out.push('LÍMITE ' + it.id + ': ' + l.parametro + ' = ' + l.valor + ' ' + l.unidad
          + ' (' + l.fuente + ' ' + l.version + ', ' + l.estado + ')');
      });
    });
    return out;
  }

  // ---------------------------------------------------------------
  // Generación
  // ---------------------------------------------------------------
  function localizarProcedimiento(parts, inf) {
    const iProc = inf.findIndex((x) => x.estilo === 'Heading1' && /^PROCEDIMIENTO/.test(sinEsp(x.texto).toUpperCase()));
    if (iProc < 0) throw new Error('La plantilla no tiene la sección "PROCEDIMIENTO DE CALIFICACIÓN".');
    let iFin = inf.findIndex((x, i) => i > iProc && x.estilo === 'Heading1');
    if (iFin < 0) iFin = parts.length - 1;
    const subs = [];
    for (let i = iProc + 1; i < iFin; i++) {
      if (inf[i].estilo === 'Heading2' && inf[i].numId) {
        if (subs.length) subs[subs.length - 1].fin = i;
        const t = sinEsp(inf[i].texto).toUpperCase();
        // Las plantillas actuales ya no traen "Definición USP"; el tipo se conserva
        // para modelos históricos (si no, esa sección se trataría como ensayo).
        const tipo = /^DEFINICI[ÓO]NUSP/.test(t) ? 'usp'
          : /REQUISITOSPREVIO/.test(t) ? 'req'
            : /^RESUMEN/.test(t) ? 'resumen' : 'ensayo';
        subs.push({ ini: i, fin: iFin, tipo });
      }
    }
    return { iProc, iFin, subs };
  }

  function plantillasEnsayo(parts, inf, subs, mainNum) {
    const T = {};
    const rango = [];
    subs.filter((s) => s.tipo === 'ensayo').forEach((s) => { for (let i = s.ini; i < s.fin; i++) rango.push(i); });
    const busca = (f) => { const i = rango.find(f); return i == null ? null : parts[i].xml; };
    const primerEnsayo = subs.find((s) => s.tipo === 'ensayo');
    T.h2 = primerEnsayo ? parts[primerEnsayo.ini].xml : '';
    T.objetivo = busca((i) => inf[i].ilvl === 2 && /^Objetivo:/.test(inf[i].texto));
    T.etiqueta = busca((i) => inf[i].ilvl === 2 && /^Procedimiento:?$/.test(inf[i].texto));
    T.paso = busca((i) => inf[i].ilvl === 3 && inf[i].numId === mainNum && inf[i].texto);
    T.sub = busca((i) => inf[i].tag === 'w:p' && inf[i].numId && inf[i].numId !== mainNum && inf[i].texto);
    T.nota = busca((i) => inf[i].tag === 'w:p' && !inf[i].numId && /^Nota/.test(inf[i].texto));
    T.vacio = busca((i) => inf[i].tag === 'w:p' && !inf[i].texto && !/<w:drawing|<w:pict/.test(parts[i].xml));
    T.conclusion = busca((i) => inf[i].tag === 'w:tbl' && /^CONCLUSI[ÓO]N DE LA PRUEBA/.test(inf[i].texto));
    T.registro = busca((i) => inf[i].tag === 'w:tbl' && /^Tabla\s*#/.test(inf[i].texto));
    const res = subs.find((s) => s.tipo === 'resumen');
    if (res) {
      for (let i = res.ini; i < res.fin; i++) {
        if (inf[i].tag === 'w:tbl' && /^Tabla/.test(inf[i].texto)) { T.verificacion = parts[i].xml; break; }
      }
    }
    const faltan = ['objetivo', 'etiqueta', 'paso', 'conclusion', 'verificacion'].filter((k) => !T[k]);
    if (faltan.length) throw new Error('La plantilla no tiene los elementos de ensayo: ' + faltan.join(', '));
    if (!T.vacio) T.vacio = '<w:p/>';
    if (!T.nota) T.nota = T.paso.replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');
    return T;
  }

  function marcarTablaLarga(tbl) {
    let primera = true;
    return tbl.replace(/<w:tr\b[\s\S]*?<\/w:tr>/g, (tr) => {
      let out = tr;
      if (!/<w:trPr>/.test(out)) out = out.replace(/^<w:tr\b[^>]*>/, (m) => m + '<w:trPr></w:trPr>');
      const extras =
        (primera && !out.includes('<w:tblHeader') ? '<w:tblHeader/>' : '') +
        (!out.includes('<w:cantSplit') ? '<w:cantSplit/>' : '');
      out = out.replace('<w:trPr>', '<w:trPr>' + extras);
      primera = false;
      return out;
    });
  }

  function tablaVerificacion(tpl, caption, titulo, puntos) {
    const fs = filas(tpl);
    const cab = celdas(fs[0]);
    cab[0] = textoCelda(cab[0], caption);
    if (cab.length > 1 && titulo) cab[1] = textoCelda(cab[1], titulo);
    const base = fs[2] || fs[fs.length - 1];
    const datos = (puntos.length ? puntos : ['']).map((pt, i) => {
      const c = celdas(clonar(base));
      c[0] = textoCelda(c[0], String(i + 1));
      if (c.length > 2) c[1] = textoCelda(c[1], pt);
      return conCeldas(clonar(base), c);
    });
    return marcarTablaLarga(conFilas(clonar(tpl), [conCeldas(fs[0], cab), fs[1]].concat(datos)));
  }

  function tablaRegistro(tpl, caption, titulo, draft, ctx) {
    const d = draft || {};
    const fs = filas(tpl);
    const cab = celdas(fs[0]);
    cab[0] = textoCelda(cab[0], caption);
    cab[1] = textoCelda(cab[1], titulo);
    const valores = [
      String(d.ubicacion || ctx.entidad || ''),
      String(d.duracionEstudio || ''),
      String(d.intervaloRegistro || ''),
      ctx.rango || '',
    ];
    const params = fs.slice(1, 5).map((f, k) => {
      const c = celdas(f);
      if (c.length > 1 && valores[k]) c[1] = textoCelda(c[1], valores[k]);
      return conCeldas(f, c);
    });
    let n = parseInt(d.cantidadDataLoggers, 10);
    if (!(n > 0)) n = OPC.itemsRegistroPorDefecto;
    n = Math.min(n, OPC.maxItemsRegistro);
    const primera = fs[6], resto = fs[7] || fs[6];
    const items = [];
    for (let i = 0; i < n; i++) {
      const base = i === 0 ? primera : resto;
      const c = celdas(clonar(base));
      c[0] = textoCelda(c[0], String(i + 1));
      items.push(conCeldas(clonar(base), c));
    }
    return marcarTablaLarga(conFilas(clonar(tpl), [conCeldas(fs[0], cab)].concat(params, [fs[5]], items)));
  }

  // Firmantes T0 (Realizado, automático) y T2 (Revisor Gerente, combobox).
  // T1 y T3 quedan fijos como en el modelo. Devuelve avisos.
  function llenarFirmas(parts, inf, draft) {
    const avisos = [];
    const f = (draft && draft.firmantes) || {};
    const r0 = f.realizado || {};
    const r2 = f.revisor || {};
    const n0 = [String(r0.nombre || '').trim(), r0.cargo ? '(' + String(r0.cargo).trim() + ')' : ''].filter(Boolean).join(' ');
    const nombre0 = n0 ? n0.replace(/^(.+?) \(/, '$1 / (') : '';
    let puesto2 = String(r2.puesto || '').trim();
    if (!puesto2 && r2.area) puesto2 = 'Gerente de ' + String(r2.area).trim();
    const nombre2 = String(r2.nombre || '').trim() ? String(r2.nombre).trim() + (puesto2 ? ' / (' + puesto2 + ')' : '') : '';
    const iF = inf.findIndex((x) => x.estilo === 'Heading1' && /^FIRMA/.test(sinEsp(x.texto).toUpperCase()));
    if (iF < 0) return avisos;
    const tbls = [];
    for (let i = iF + 1; i < parts.length && tbls.length < 4; i++) {
      if (parts[i].tag === 'w:tbl') tbls.push(i);
      if (inf[i].estilo === 'Heading1') break;
    }
    const poner = (ti, nombre) => {
      if (ti == null || !nombre) return false;
      const fs = filas(parts[ti].xml);
      if (fs.length < 2) return false;
      const c = celdas(fs[1]);
      if (!c.length) return false;
      // La celda del modelo trae 2 párrafos (nombre + cargo viejo): se reemplaza
      // TODO el contenido por un solo párrafo con el nombre real, en negro.
      const tcPr = (/<w:tcPr>[\s\S]*?<\/w:tcPr>/.exec(c[0]) || [''])[0];
      const primerP = /<w:p[ >][\s\S]*?<\/w:p>/.exec(c[0]);
      const nuevoP = primerP ? textoParrafo(primerP[0], nombre)
        : '<w:p><w:r><w:t xml:space="preserve">' + esc(nombre) + '</w:t></w:r></w:p>';
      c[0] = c[0].slice(0, c[0].indexOf('>') + 1) + tcPr + nuevoP + '</w:tc>';
      c[0] = c[0].replace(/w:val="FF0000"/g, 'w:val="000000"');
      parts[ti] = { tag: 'w:tbl', xml: conFilas(parts[ti].xml, [fs[0], conCeldas(fs[1], c)].concat(fs.slice(2))) };
      return true;
    };
    if (nombre0) poner(tbls[0], nombre0);
    else avisos.push('Sin Realizado automático: la tabla de firmas conserva el modelo.');
    if (nombre2) poner(tbls[2], nombre2);
    else avisos.push('Sin Revisor Gerente: la tabla T2 conserva el modelo.');
    return avisos;
  }

  // Firmas en la fuente configurada, 11 pt blindado: reescribe fuentes+tamaño
  // de cada run de la sección FIRMA DE APROBACIÓN (conserva negrita, color y resto).
  function _rprFirma11() {
    return _rFonts().replace(/\s*\/>$/, '/>') + '<w:sz w:val="22"/><w:szCs w:val="22"/>';
  }
  function fijarTahoma11(xml) {
    const firma11 = _rprFirma11();
    let out = String(xml || '').replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/g, (m, inner) => {
      const limpio = inner
        .replace(/<w:rFonts\b[^>]*\/>/g, '')
        .replace(/<w:sz\b[^>]*\/>/g, '')
        .replace(/<w:szCs\b[^>]*\/>/g, '');
      return '<w:rPr>' + firma11 + limpio + '</w:rPr>';
    });
    out = out.replace(/<w:r(\s[^>]*)?>(<w:t)/g, '<w:r$1><w:rPr>' + firma11 + '</w:rPr>$2');
    return out;
  }

  function blindarFirmas(parts, inf) {
    const iF = inf.findIndex((x) => x.estilo === 'Heading1' && /^FIRMA/.test(sinEsp(x.texto).toUpperCase()));
    if (iF < 0) return 0;
    let n = 0;
    for (let i = iF; i < parts.length; i++) {
      if (i > iF && inf[i].estilo === 'Heading1') break;
      const antes = parts[i].xml;
      parts[i] = { tag: parts[i].tag, xml: fijarTahoma11(antes) };
      if (parts[i].xml !== antes) n++;
    }
    return n;
  }

  async function generar(fase, plantillaU8, banco, draft, entidad, filtroCond, branding) {
    if (FASES.indexOf(fase) < 0) throw new Error('Fase no soportada por plantilla: ' + fase);
    const filtro = filtroCond || 'ambas';
    const d = Object.assign({}, draft || {});
    if (!String(d.organizacion || '').trim() && branding && branding.orgName) d.organizacion = branding.orgName;
    const avisos = [];
    BM = 90000;

    // ---- banco ----
    const items = (banco && banco.fases && banco.fases[fase]) || [];
    // Filtro por familia: los artículos con `familia` solo entran si la entidad
    // elegida coincide (entidad.id); sin familia = común a todas. Sin entidad
    // (tests) entran todos.
    const entId = String((entidad && entidad.id) || '').trim();
    const esProceso = !!(entidad && String(entidad.grupo || '').trim());
    const esArea = !!(entidad && entidad.sinRango);
    const ensayosTodos = items.filter((i) => i.id && (i.bloque === 2 || i.bloque === 3) && i.kind !== 'tabla' && pasaCondicion(i.cond, filtro)
      && aplicaEnsayo(i, entId, entidad && entidad.grupo, d));
    const artReq = ensayosTodos.find((a) => /requisitos previos/i.test(a.titulo || ''));
    // H-05: los valores "[n]" se sustituyen desde la tabla de límites (trazables).
    // H-08/H-11: bloques fijos de desviaciones e informe al final (fuera del resumen).
    const ensayosFiltrados = aplicarLimites(ensayosTodos.filter((a) => a !== artReq), d);
    const ensayos = ensayosFiltrados.concat(bloquesFijos(fase, ensayosFiltrados));
    const ctx = contexto(d, entidad, filtro, ensayosTodos);
    if (!ctx.rango && !esProceso && !esArea) avisos.push('Sin rango de temperatura/HR en el borrador: se imprime el rango del banco.');
    if (!ensayos.length) avisos.push('El banco no tiene ensayos ' + fase + ' para la condición seleccionada.');
    // La referencia normativa depende del tipo de equipo (M/Q/L). Si la entidad
    // no lo declara y el banco usa la marca refnorma, se avisa: evita que un
    // equipo se califique con la norma de otro tipo por olvido.
    if (entidad && !entidad.tipo && bancoUsaRefNormativa(banco)) {
      avisos.push('La entidad no declara tipo (M = producción, Q = estabilidad, L = analítico): se usa la referencia normativa analítica por defecto.');
    }

    // ---- plantilla ----
    const archivos = await leerZip(plantillaU8);
    cargarEstilos(archivos);
    const get = (n) => archivos.find((a) => a.nombre === n);
    const setTxt = (n, s) => { get(n).datos = enc(s); };
    const docXml = dec(get('word/document.xml').datos);
    const iBody = docXml.indexOf('<w:body>') + 8;
    const fBody = docXml.lastIndexOf('</w:body>');
    let parts = hijos(docXml.slice(iBody, fBody));
    let inf = parts.map(info);
    const H1s = inf.map((x, i) => (x.estilo === 'Heading1' ? i : -1)).filter((i) => i >= 0);
    const mainNum = inf[H1s[0]].numId;
    const loc = localizarProcedimiento(parts, inf);
    const T = plantillasEnsayo(parts, inf, loc.subs, mainNum);

    // numeración de la sección de procedimiento (H1 n.º)
    const nProc = H1s.indexOf(loc.iProc) + 1;

    // numbering.xml: listas de sub-ítems que reinician (a, b, c…) por grupo
    let numXml = dec(get('word/numbering.xml').datos);
    let subNumAbs = null, subIlvl = null, nextNum = 0;
    if (T.sub) {
      const sid = /<w:numId w:val="(\d+)"/.exec(pPrDe(T.sub))[1];
      subIlvl = +/<w:ilvl w:val="(\d+)"/.exec(pPrDe(T.sub))[1];
      const mm = new RegExp('<w:num w:numId="' + sid + '"[^>]*>\\s*<w:abstractNumId w:val="(\\d+)"').exec(numXml);
      subNumAbs = mm ? mm[1] : null;
      nextNum = Math.max.apply(null, (numXml.match(/<w:num w:numId="(\d+)"/g) || ['0']).map((x) => +x.replace(/\D/g, ''))) + 1;
    }
    const numsNuevos = [];
    function nuevaListaSub() {
      if (!subNumAbs) return null;
      const id = nextNum++;
      numsNuevos.push('<w:num w:numId="' + id + '"><w:abstractNumId w:val="' + subNumAbs + '"/><w:lvlOverride w:ilvl="' + subIlvl
        + '"><w:startOverride w:val="1"/></w:lvlOverride></w:num>');
      return String(id);
    }

    // ---- construir procedimiento ----
    const recortar = (arr) => { while (arr.length && arr[arr.length - 1].tag === 'w:p' && !info(arr[arr.length - 1]).texto && !/<w:drawing|<w:pict/.test(arr[arr.length - 1].xml)) arr.pop(); return arr; };
    const nuevo = [];
    const toc = {}; // marcador -> texto de índice
    let nSub = 0;
    let conclusiones = 0;

    const P = (xml) => nuevo.push({ tag: 'w:p', xml });
    const TBL = (xml) => nuevo.push({ tag: 'w:tbl', xml });

    nuevo.push({ tag: 'w:p', xml: ajustarPPrEn(parts[loc.iProc].xml, { salto: true }) });
    loc.subs.filter((s) => s.tipo === 'usp' || s.tipo === 'req').forEach((s) => {
      nSub++;
      const seg = recortar(parts.slice(s.ini, s.fin).map((x) => ({ tag: x.tag, xml: x.xml })));
      const bm = '_SigmaSec' + nProc + '_' + nSub;
      seg[0] = { tag: 'w:p', xml: conMarcador(seg[0].xml, bm) };
      toc[bm] = s.tipo === 'usp' ? 'Definición USP' : 'Evaluación de requisitos previos a la calificación';
      nuevo.push(...seg);
      conclusiones += seg.filter((x) => x.tag === 'w:tbl' && /^CONCLUSI/.test(norm(texto(x.xml)))).length;
    });

    // Tablas (no de conclusión) de la sección del modelo cuyo título contiene la clave
    function tablasDelModelo(clave) {
      const k = sinEsp(clave).toUpperCase();
      const s = loc.subs.find((x) => x.tipo === 'ensayo' && sinEsp(inf[x.ini].texto).toUpperCase().indexOf(k) >= 0);
      if (!s) return [];
      const out = [];
      for (let i = s.ini; i < s.fin; i++) {
        if (inf[i].tag === 'w:tbl' && !/^CONCLUSI/.test(inf[i].texto)) out.push(parts[i].xml);
      }
      return out;
    }

    const resumenFilas = [];
    const refsEnsayo = [];
    const normRef = (t) => String(t || '').toUpperCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
    // El primer ensayo no fuerza salto: 7 y 7.1 quedan juntos. Del segundo
    // en adelante se mantiene el salto por ensayo.
    let primerEnsayo = true;
    ensayos.forEach((art) => {
      nSub++;
      const e = estructura(art, ctx);
      const tit = tituloLimpio(art);
      const bm = '_SigmaSec' + nProc + '_' + nSub;
      toc[bm] = tit;
      // Solo ensayos del banco: código + título al Resumen; referencia a la tabla.
      if (!art.fijo) {
        resumenFilas.push({ id: art.id, tit });
        if (e.referencia && !refsEnsayo.some((r) => normRef(r) === normRef(e.referencia))) refsEnsayo.push(e.referencia);
      }
      const saltoEnsayo = debeSaltar(art) && !primerEnsayo;
      primerEnsayo = false;
      P(parrafo(T.h2, [{ t: tit.toUpperCase() + ':', b: true }], { salto: saltoEnsayo, marcador: bm }));
      if (OPC.incluirCodigoEnsayo && !art.fijo) {
        P(parrafo(T.nota, [{ t: 'Código del ensayo en el banco: ', b: true }, { t: art.id }], { sinNum: true, runNormal: 1 }));
      }
      if (e.objetivo) {
        // Etiqueta sola en su línea (igual que Procedimiento/Criterios) + texto debajo
        // en SUBNIVEL (7.2.1.1): mismo numId, ilvl +1 respecto a la etiqueta.
        const mNiv = /<w:ilvl w:val="(\d+)"/.exec(pPrDe(T.etiqueta) || '');
        const oTxt = { runNormal: 1 };
        if (mNiv) oTxt.ilvl = +mNiv[1] + 1;
        P(parrafo(T.etiqueta, [{ t: 'Objetivo:', b: true }]));
        P(parrafo(T.objetivo, [{ t: e.objetivo }], oTxt));
      }
      const lista = (etq, its) => {
        if (!its.length) return;
        P(parrafo(T.etiqueta, [{ t: etq, b: true }]));
        let subId = null;
        its.forEach((it, k) => {
          if (it.nivel === 1) {
            if (T.sub) {
              if (!subId || (its[k - 1] && its[k - 1].nivel !== 1)) subId = nuevaListaSub();
              P(parrafo(T.sub, [{ t: it.t }], { numId: subId }));
            } else P(parrafo(T.paso, [{ t: it.t }], { ilvl: 4 }));
          } else P(parrafo(T.paso, [{ t: it.t }]));
        });
      };
      lista('Procedimiento:', e.procedimiento);
      if (e.plan) P(parrafo(T.nota, [{ t: 'Plan estadístico: ', b: true }, { t: e.plan }], { sinNum: true, runNormal: 1 }));
      lista('Criterios de aceptación:', e.criterios.map((t) => ({ nivel: 0, t })));
      lista('Documentos entregables:', e.entregables);
      e.otros.forEach((t) => P(parrafo(T.nota, [{ t }], { sinNum: true, runNormal: 1 })));
      e.notas.forEach((t) => P(parrafo(T.nota, [{ t: 'Nota: ', b: true }, { t }], { sinNum: true, runNormal: 1 })));
      if (e.referencia) P(parrafo(T.nota, [{ t: 'Referencia: ', b: true }, { t: e.referencia }], { sinNum: true, runNormal: 1 }));
      if (art.tabla) avisos.push(art.id + ': tiene una tabla propia en el banco que no se incluye (se usa la tabla del modelo).');
      P(clonar(T.vacio));
      const caption = 'Tabla ' + nProc + '.' + nSub + '-1';
      // Tablas propias del modelo: el artículo indica qué sección del modelo copiar
      // (data-tabla-modelo="IDENTIFICACIÓN DEL EQUIPO"); se clonan todas sus tablas.
      const tModelo = art.tablaModelo ? tablasDelModelo(art.tablaModelo) : [];
      if (art.tablaModelo && !tModelo.length) avisos.push(art.id + ': no se encontró en el modelo la sección "' + art.tablaModelo + '"; se usa lista de verificación.');
      if (tModelo.length) {
        if (debeSaltarTabla(art.id, 'modelo')) P(saltoPrevio());
        tModelo.forEach((tx, k) => {
          if (k) P(clonar(T.vacio));
          const fs = filas(tx);
          const cab = celdas(fs[0]);
          cab[0] = textoCelda(cab[0], 'Tabla ' + nProc + '.' + nSub + '-' + (k + 1));
          TBL(conFilas(clonar(tx), [conCeldas(fs[0], cab)].concat(fs.slice(1))));
        });
        P(clonar(T.vacio));
        if (debeSaltarTabla(art.id, 'conclusion')) P(saltoPrevio());
        TBL(juntar(clonar(T.conclusion)));
        conclusiones++;
        return;
      }
      const usaRegistro = art.tablaTipo ? art.tablaTipo === 'registro'
        : (fase !== 'IQ' && !!T.registro && OPC.reRegistro.test(tit + ' ' + e.objetivo));
      // F2: cabecera del resultado antes del salto de página, para que la tabla
      // siga abriendo página (el salto queda inmediatamente antes de la tabla).
      P(parrafo(T.nota, [
        { t: 'Cabecera del resultado: ', b: true },
        { t: cabeceraResultado(art) },
      ], { sinNum: true, runNormal: 1 }));
      if (debeSaltarTabla(art.id, usaRegistro ? 'registro' : 'verificacion')) P(saltoPrevio());
      if (usaRegistro && T.registro) TBL(tablaRegistro(T.registro, caption, tit, d, ctx));
      else TBL(tablaVerificacion(T.verificacion, caption, tit, puntosTabla(art, e)));
      P(clonar(T.vacio));
      if (debeSaltarTabla(art.id, 'conclusion')) P(saltoPrevio());
      TBL(juntar(clonar(T.conclusion)));
      conclusiones++;
    });

    // Resumen (modelo) con una fila por ensayo
    const sRes = loc.subs.find((s) => s.tipo === 'resumen');
    if (sRes) {
      nSub++;
      const seg = parts.slice(sRes.ini, sRes.fin).map((x) => ({ tag: x.tag, xml: x.xml }));
      const bm = '_SigmaSec' + nProc + '_' + nSub;
      toc[bm] = 'Resumen';
      seg[0] = { tag: 'w:p', xml: conMarcador(ajustarPPrEn(seg[0].xml, { salto: true }), bm) };
      const it = seg.findIndex((x) => x.tag === 'w:tbl' && /^Tabla/.test(norm(texto(x.xml))));
      if (it >= 0) {
        const tb = seg[it].xml;
        const fs = filas(tb);
        const cab = celdas(fs[0]);
        cab[0] = textoCelda(cab[0], 'Tabla ' + nProc + '.' + nSub + '-1');
        const base = fs[2] || fs[fs.length - 1];
        // Encabezado de la columna: código + título del ensayo.
        const hdr = celdas(clonar(fs[1]));
        if (hdr.length > 2) hdr[1] = textoCelda(hdr[1], 'Código — Especificaciones');
        const datos = resumenFilas.map((f, i) => {
          const c = celdas(clonar(base));
          c[0] = textoCelda(c[0], String(i + 1));
          c[1] = textoCelda(c[1], f.id + ' — ' + f.tit);
          return conCeldas(clonar(base), c);
        });
        seg[it] = { tag: 'w:tbl', xml: conFilas(tb, [conCeldas(fs[0], cab), conCeldas(fs[1], hdr)].concat(datos)) };
      }
      conclusiones += seg.filter((x) => x.tag === 'w:tbl' && /^CONCLUSI/.test(norm(texto(x.xml)))).length;
      nuevo.push(...seg);
    }

    parts = parts.slice(0, loc.iProc).concat(nuevo, parts.slice(loc.iFin));
    inf = parts.map(info);

    // ---- requisitos previos (IQ/PQ sección 6 · OQ en el procedimiento) ----
    const iReq = inf.findIndex((x) => x.estilo === 'Heading2' && /REQUISITOSPREVIO/.test(sinEsp(x.texto).toUpperCase()));
    if (iReq >= 0 && artReq) {
      const e = estructura(artReq, ctx);
      const pts = puntosVerificacion(e);
      for (let i = iReq + 1; i < parts.length && inf[i].estilo !== 'Heading1' && inf[i].estilo !== 'Heading2'; i++) {
        if (inf[i].tag === 'w:p' && /^Objetivo:/.test(inf[i].texto) && e.objetivo) {
          // Etiqueta sola en su línea + texto debajo en SUBNIVEL (misma lista, ilvl +1)
          const mNi = /<w:ilvl w:val="(\d+)"/.exec(pPrDe(parts[i].xml) || '');
          const oTx = { runNormal: 1 };
          if (mNi) oTx.ilvl = +mNi[1] + 1;
          parts.splice(i, 1,
            { tag: 'w:p', xml: parrafo(parts[i].xml, [{ t: 'Objetivo:', b: true }]) },
            { tag: 'w:p', xml: parrafo(parts[i].xml, [{ t: e.objetivo }], oTx) });
          inf = parts.map(info);
          i++; // el bucle avanza al párrafo de texto ya procesado
        }
        if (inf[i].tag === 'w:tbl' && /^Tabla/.test(inf[i].texto) && /Requisito/i.test(inf[i].texto)) {
          const fs = filas(parts[i].xml);
          const base = fs[2];
          const datos = pts.map((t, k) => {
            const c = celdas(clonar(base));
            if (c.length > 2) { c[0] = textoCelda(c[0], String(k + 1)); c[1] = textoCelda(c[1], t); }
            else c[0] = textoCelda(c[0], t);
            return conCeldas(clonar(base), c);
          });
          parts[i] = { tag: 'w:tbl', xml: conFilas(parts[i].xml, fs.slice(0, 2).concat(datos)) };
          break;
        }
      }
    } else if (iReq >= 0) {
      avisos.push('El banco no tiene un ensayo "Requisitos previos" ' + fase + ': se mantiene la tabla de requisitos del modelo.');
    }
    inf = parts.map(info);

    // ---- datos de la entidad (portada, alcance, descripción, historial) ----
    const nombre = String(d.descripcion || '').trim() || (entidad && entidad.nombre) || '';
    const fecha = fechaTexto(d.fecha);
    const codigo = String(d.codigo || '').trim();
    const version = String(d.versionProtocolo || '').trim();
    const iPrimerH1 = H1s.length ? inf.findIndex((x) => x.estilo === 'Heading1') : 0;
    for (let i = 0; i < iPrimerH1; i++) {
      let x = parts[i].xml;
      if (nombre) x = reemplazarTexto(x, 'NOMBRE DEL EQUIPO', nombre.toUpperCase()).xml;
      x = reemplazarTexto(x, 'MARCA', String(d.marca || d.producto || d.grado || 'N/A'), 'MARCA:').xml;
      x = reemplazarTexto(x, 'MODELO', String(d.modelo || d.concentracion || d.clasificacionIso || 'N/A'), 'MODELO:').xml;
      const area = String(d.area || d.ubicacion || '').trim();
      if (area) x = reemplazarTexto(x, 'ÁREA', area, 'ÁREA:').xml;
      if (codigo) x = reemplazarTexto(x, 'CÓDIGO', codigo, 'CÓDIGO:').xml;
      parts[i] = { tag: parts[i].tag, xml: x };
    }
    if (!nombre) avisos.push('Sin descripción de la entidad: la portada conserva "NOMBRE DEL EQUIPO".');
    if (!(d.area || d.ubicacion)) avisos.push('Sin área/ubicación: la portada conserva "ÁREA".');

    const iAlc = inf.findIndex((x) => x.estilo === 'Heading1' && /^ALCANCE/.test(sinEsp(x.texto).toUpperCase()));
    if (iAlc >= 0 && inf[iAlc + 1] && inf[iAlc + 1].tag === 'w:p' && nombre) {
      const org = String(d.organizacion || '').trim() || 'la organización';
      const alc = 'Esta calificación aplica a ' + nombre
        + (d.modelo ? ', modelo ' + d.modelo : '')
        + (codigo ? ', código ' + codigo : '')
        + (d.ubicacion ? ', ubicado en el área de ' + d.ubicacion : '')
        + ' de ' + org;
      parts[iAlc + 1] = { tag: 'w:p', xml: textoParrafo(parts[iAlc + 1].xml, alc) };
    }

    const iDesc = inf.findIndex((x) => x.tag === 'w:p' && /^DESCRIPCI[ÓO]N:?$/i.test(sinEsp(x.texto)));
    if (iDesc >= 0) {
      const iT = inf.findIndex((x, i) => i > iDesc && x.tag === 'w:p' && sinEsp(x.texto) === 'Texto');
      const dtxt = [nombre, d.tipo ? 'Tipo: ' + d.tipo : '', ctx.rango ? 'Rango de operación: ' + ctx.rango : ''].filter(Boolean).join('. ');
      if (iT >= 0 && dtxt) parts[iT] = { tag: 'w:p', xml: textoParrafo(parts[iT].xml, dtxt + '.') };
      const iUso = inf.findIndex((x, i) => i > iDesc && x.tag === 'w:p' && /^USO:?$/i.test(sinEsp(x.texto)));
      const iT2 = iUso >= 0 ? inf.findIndex((x, i) => i > iUso && x.tag === 'w:p' && sinEsp(x.texto) === 'Texto') : -1;
      if (iT2 >= 0 && d.usoPrevisto) parts[iT2] = { tag: 'w:p', xml: textoParrafo(parts[iT2].xml, String(d.usoPrevisto)) };
      else avisos.push('Sin uso previsto en el borrador: la sección 6 conserva "Texto" en USO.');
      avisos.push('La imagen de la entidad no se inserta automáticamente ("' + (esProceso ? 'Diagrama de flujo del proceso' : (esArea ? 'Imagen del área' : 'Imagen del equipo')) + '").');
    }

    // ---- responsabilidad del gerente: título dinámico según la gerencia del revisor (T2) ----
    const _revG = (d.firmantes && d.firmantes.revisor) || {};
    let _puestoG = String(_revG.puesto || '').trim();
    if (!_puestoG && _revG.area) _puestoG = 'Gerente de ' + String(_revG.area).trim();
    if (_puestoG) {
      const iGer = inf.findIndex((x) => x.estilo === 'Heading2'
        && sinEsp(x.texto).toUpperCase() === 'ESRESPONSABILIDADDELGERENTEDEÁREA:');
      if (iGer >= 0) {
        // Solo la gerencia en negrita, como el modelo ("...del Analista...")
        parts[iGer] = { tag: 'w:p', xml: parrafo(parts[iGer].xml, [
          { t: 'Es Responsabilidad del ' },
          { t: _puestoG, b: true },
          { t: ':' },
        ]) };
      }
    }

    // ---- referencias y anexos del banco ----
    const iRef = inf.findIndex((x) => x.estilo === 'Heading1' && /^REFERENCIAS/.test(sinEsp(x.texto).toUpperCase()));
    const refArt = items.find((i) => i.bloque === 6 && i.tabla && pasaCondicion(i.cond, filtro)
      && aplicaEnsayo(i, entId, entidad && entidad.grupo, d));
    const nRef = H1s.length ? inf.filter((x, i) => x.estilo === 'Heading1' && i <= iRef).length : 9;
    if (iRef >= 0 && refArt && parts[iRef + 1] && parts[iRef + 1].tag === 'w:tbl') {
      const vacio = (s) => !String(s || '').replace(/[_\s—-]/g, '');
      const refs = refArt.tabla.rows.filter((r) => !vacio(r[1])).map((r) => {
        const v = r[2] && !vacio(r[2]) ? ' — ' + r[2] : '';
        return String(r[1]).toUpperCase() + v.toUpperCase();
      });
      // Referencias propias de cada ensayo del banco, tras las del banco.
      refsEnsayo.forEach((t) => {
        const u = String(t).toUpperCase();
        if (!refs.some((r) => normRef(r) === normRef(u))) refs.push(u);
      });
      if (refs.length) {
        const fs = filas(parts[iRef + 1].xml);
        const base = fs[1];
        const datos = refs.map((t, k) => {
          const c = celdas(clonar(base));
          c[0] = textoCelda(c[0], nRef + '.' + (k + 1));
          c[1] = textoCelda(c[1], t);
          return conCeldas(clonar(base), c);
        });
        parts[iRef + 1] = { tag: 'w:tbl', xml: conFilas(parts[iRef + 1].xml, [fs[0]].concat(datos)) };
      }
    }
    if (refsEnsayo.length && !(iRef >= 0 && refArt && parts[iRef + 1] && parts[iRef + 1].tag === 'w:tbl')) {
      avisos.push('Referencias de ' + refsEnsayo.length + ' ensayo(s) sin tabla de referencias en el modelo; se conservan en cada ensayo.');
    }
    const iAnx = inf.findIndex((x) => x.estilo === 'Heading1' && /^ANEXOS/.test(sinEsp(x.texto).toUpperCase()));
    const anxDiv = items.find((i) => !i.id && i.bloque === 8 && aplicaEnsayo(i, entId, entidad && entidad.grupo, d));
    if (iAnx >= 0 && anxDiv && parts[iAnx + 1] && parts[iAnx + 1].tag === 'w:tbl') {
      // H-05/H-09: al anexo se suman los límites aplicados y la trazabilidad URS–riesgo.
      const anx = lineas(congelar(anxDiv.html, ctx)).filter((l) => !/^ANEXOS$/i.test(l))
        .concat(lineasLimites(ensayos)).concat(rtmLineas(d, ensayosTodos));
      const fs = filas(parts[iAnx + 1].xml);
      const base = fs[1];
      const total = anx.length || (fs.length - 1);
      const datos = [];
      for (let k = 0; k < total; k++) {
        const c = celdas(clonar(base));
        c[0] = textoCelda(c[0], (nRef + 1) + '.' + (k + 1));
        c[1] = textoCelda(c[1], anx[k] || '');
        datos.push(conCeldas(clonar(base), c));
      }
      parts[iAnx + 1] = { tag: 'w:tbl', xml: conFilas(parts[iAnx + 1].xml, [fs[0]].concat(datos)) };
    }
    const iHist = inf.findIndex((x) => x.estilo === 'Heading1' && /^HISTORIAL/.test(sinEsp(x.texto).toUpperCase()));
    const ccHist = String(d.controlCambios || '').trim();
    if (iHist >= 0 && (fecha || ccHist)) {
      for (let i = iHist + 1; i < parts.length; i++) {
        if (parts[i].tag === 'w:tbl') {
          let hxml = fecha ? reemplazarTexto(parts[i].xml, 'DD/Mmm/AAAA', fecha).xml : parts[i].xml;
          // Control de cambios del grid → celda CAMBIOS de la última página
          if (ccHist) {
            const fs = filas(hxml);
            if (fs.length > 1) {
              const c = celdas(fs[1]);
              if (c.length > 2) {
                if (version) c[0] = textoCelda(c[0], version);
                c[2] = textoCelda(c[2], 'Creación por control de cambios #' + ccHist);
                hxml = conFilas(hxml, [fs[0], conCeldas(fs[1], c)].concat(fs.slice(2)));
              }
            }
          } else if (version) {
            const fs = filas(hxml);
            if (fs.length > 1) {
              const c = celdas(fs[1]);
              if (c.length > 0) {
                c[0] = textoCelda(c[0], version);
                hxml = conFilas(hxml, [fs[0], conCeldas(fs[1], c)].concat(fs.slice(2)));
              }
            }
          }
          parts[i] = { tag: 'w:tbl', xml: hxml };
          break;
        }
      }
    }

    // ---- índice (tabla manual del modelo con números de página por campo PAGEREF) ----
    inf = parts.map(info);
    const iToc = inf.findIndex((x) => x.tag === 'w:tbl' && /^ACÁPITE/.test(x.texto));
    if (iToc >= 0) {
      const fs = filas(parts[iToc].xml);
      const nombresModelo = {};
      fs.forEach((f) => {
        const c = celdas(f).map((x) => norm(texto(x)));
        if (c.length === 3 && /^\d+$/.test(c[0])) nombresModelo[c[0]] = c[1];
        if (c.length === 4 && /^6\.\d+$/.test(c[1])) nombresModelo[c[1]] = c[2];
      });
      const entradas = [];
      let h1 = 0, h2 = 0, h1Texto = '';
      parts.forEach((x, i) => {
        const y = inf[i];
        if (y.estilo === 'Heading1' && y.numId) {
          h1++; h2 = 0; h1Texto = sinEsp(y.texto).toUpperCase();
          const bm = '_SigmaH1_' + h1;
          let hx = /_SigmaSec/.test(x.xml) ? x.xml : conMarcador(x.xml, bm);
          // Cada acápite numerado abre página nueva (salvo el 1.º y H1 vacíos/exceptuados)
          if (h1 > 1 && sinEsp(y.texto).replace(/:/g, '') && debeSaltarH1(h1)) hx = ajustarPPrEn(hx, { salto: true });
          parts[i] = { tag: 'w:p', xml: hx };
          entradas.push({ nivel: 1, num: String(h1), texto: nombresModelo[String(h1)] || y.texto.replace(/\s*:\s*$/, ''), bm });
        } else if (y.estilo === 'Heading2' && y.numId) {
          h2++;
          if (!/^(DESCRIPCI|PROCEDIMIENTO)/.test(h1Texto)) return;
          const num = h1 + '.' + h2;
          let bm = (/w:name="(_SigmaSec[^"]+)"/.exec(x.xml) || [])[1];
          if (!bm) {
            bm = '_SigmaH2_' + h1 + '_' + h2;
            let hx = conMarcador(x.xml, bm);
            // H2 del modelo: salto solo si la tabla lo pide (default en flujo)
            if (debeSaltarH2(num)) hx = ajustarPPrEn(hx, { salto: true });
            parts[i] = { tag: 'w:p', xml: hx };
          }
          entradas.push({ nivel: 2, num, texto: toc[bm] || nombresModelo[num] || y.texto.replace(/\s*:\s*$/, ''), bm });
        }
      });
      const filasToc = entradas.map((e) => ({
        level: e.nivel, num: e.num, title: tocTitulo(e.texto), bm: e.bm,
      }));
      parts[iToc] = { tag: 'w:tbl', xml: tocTabla(filasToc) };
    }

    // ---- firmas T0/T2 dinámicas (T1/T3 fijas) + fuente configurada 11 blindada ----
    llenarFirmas(parts, inf, d).forEach((a) => avisos.push(a));
    blindarFirmas(parts, inf);
    inf = parts.map(info);

    // ---- encabezado ----
    archivos.filter((a) => /^word\/header\d+\.xml$/.test(a.nombre)).forEach((a) => {
      let x = dec(a.datos);
      // DOCUMENTO NO.: FASE-CÓDIGO (el modelo trae "PQ-1/400AAAA" → queda "PQ-1000625")
      if (codigo) x = reemplazarTexto(x, '1/400AAAA', codigo).xml;
      // VERSIÓN del cajetín: run exacto ">AA<" (buscar "AA" a secas rompería "DD/MMM/AAAA")
      if (version) x = x.split('>AA<').join('>' + esc(version) + '<');
      // Fecha del cajetín en mayúsculas (30/SEP/2026); el historial queda como está
      if (fecha) x = reemplazarTexto(x, 'DD/MMM/AAAA', fecha.toUpperCase()).xml;
      if (nombre) x = reemplazarTexto(x, 'NOMBRE DEL EQUIPO', nombre.toUpperCase()).xml;
      // Título genérico: solo la descripción (nunca marca/modelo en el encabezado)
      x = reemplazarTexto(x, ' SIN MARCA NI MODELO', '').xml;
      x = reemplazarTexto(x, 'CALIFICACION DE ', 'CALIFICACIÓN DE ').xml; // tilde ausente en el encabezado de los modelos
      // Encabezado 100% negro: los valores del modelo vienen en rojo (FF0000)
      x = x.replace(/w:val="FF0000"/g, 'w:val="000000"');
      a.datos = enc(x);
    });
    if (!codigo) avisos.push('Sin código: el número de documento conserva "1/400AAAA".');
    if (!version) avisos.push('Sin versión: el cajetín y el historial conservan "AA"/"01".');
    if (!fecha) avisos.push('Sin fecha: la fecha de emisión conserva "DD/MMM/AAAA".');
    avisos.push('Versión del documento ("AA") y número de solicitud del historial se completan manualmente.');

    // ---- comodín '*:conclusion': TODA tabla de conclusión abre página nueva ----
    // (banco por ID/salto ya puesto, más las que vienen del modelo: sección 6,
    // USP/req, resumen). No duplica: si la previa ya trae salto, se respeta.
    if (SALTO_TABLA['*:conclusion']) {
      const esSalto = (x) => x && x.tag === 'w:p' && x.xml.includes('pageBreakBefore');
      const conSalto = [];
      parts.forEach((x, k) => {
        if (x.tag === 'w:tbl' && /^CONCLUSI/.test(norm(texto(x.xml))) && !esSalto(conSalto[conSalto.length - 1])) {
          conSalto.push({ tag: 'w:p', xml: saltoPrevio() });
        }
        conSalto.push(x);
      });
      parts = conSalto;
      inf = parts.map(info);
    }

    // ---- ensamblar ----
    let cuerpoXml = fijarTexto11(parts.map((x) => x.xml).join(''));
    const tipoEnt = String(d.tipo || '').trim() + ' ' + String((entidad && (entidad.nombre || entidad.id)) || '');
    if (fase === 'IQ' && /cuarto\s*fr[ií]o|congelador/i.test(tipoEnt)) cuerpoXml = quitarHumedad(cuerpoXml);
    setTxt('word/document.xml', docXml.slice(0, iBody) + cuerpoXml + docXml.slice(fBody));
    if (numsNuevos.length) setTxt('word/numbering.xml', numXml.replace('</w:numbering>', numsNuevos.join('') + '</w:numbering>'));
    // docDefaults a 11pt: ningún run heredado puede mostrar 12pt en Word
    const stGet = get('word/styles.xml');
    if (stGet) {
      const stx = dec(stGet.datos).replace(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/, (m) =>
        m.replace(/w:sz w:val="24"/g, 'w:sz w:val="22"').replace(/w:szCs w:val="24"/g, 'w:szCs w:val="22"'));
      setTxt('word/styles.xml', stx);
    }
    let sett = dec(get('word/settings.xml').datos);
    if (!/<w:updateFields\b/.test(sett)) {
      const ancla = ['<w:hdrShapeDefaults', '<w:footnotePr', '<w:endnotePr', '<w:compat', '<w:docVars', '<w:rsids', '</w:settings>']
        .find((t) => sett.indexOf(t) >= 0);
      sett = sett.replace(ancla, '<w:updateFields w:val="true"/>' + ancla);
      setTxt('word/settings.xml', sett);
    }
    reemplazarOrgEnArchivos(archivos, String(d.organizacion || '').trim() || 'la organización');
    aplicarLogosEnArchivos(archivos, branding);
    aplicarFuenteEnArchivos(archivos);
    const bytes = await escribirZip(archivos);
    return {
      bytes, fase, avisos,
      // Solo ensayos del banco: los bloques fijos (desviaciones/informe) van aparte.
      ensayos: ensayos.filter((a) => !a.fijo).map((a) => a.id),
      requisitos: artReq ? artReq.id : null,
      conclusiones,
    };

    function ajustarPPrEn(pXml, o) {
      const ppr = pPrDe(pXml);
      return pXml.replace(ppr, ajustarPPr(ppr, o));
    }
  }

  function soporta(fase) {
    return FASES.indexOf(fase) >= 0;
  }

  function banco(cat) {
    try {
      if (cat === 'equipos' && typeof BancoEquipos !== 'undefined') return BancoEquipos;
      if (cat === 'estabilidad' && typeof BancoEstabilidad !== 'undefined') return BancoEstabilidad;
      if (cat === 'sistemas' && typeof BancoSistemas !== 'undefined') return BancoSistemas;
      if (cat === 'procesos' && typeof BancoProcesos !== 'undefined') return BancoProcesos;
      if (cat === 'areas') return (typeof BancoAreas !== 'undefined' && BancoAreas) ? BancoAreas : { version: '', fases: {} };
      if (cat === 'software') return (typeof BancoSoftware !== 'undefined' && BancoSoftware) ? BancoSoftware : { version: '', fases: {} };
      if (typeof BancoAlmacenes !== 'undefined') return BancoAlmacenes;
      if (typeof GeneradorDocx !== 'undefined' && GeneradorDocx.banco) return GeneradorDocx.banco();
    } catch (e) { /* sigue */ }
    return { version: '', fases: {} };
  }

  // Nombre de archivo: FASE-CÓDIGO EQUIPO.docx con el charset que acepta el
  // backend ([A-Za-z0-9._ -]). Sin esto, una entidad con tilde o "/" hace que
  // el registro responda 400 y el archivo no se descargue (fail-closed).
  function nombreArchivo(fase, draft, entidad, cat) {
    const limpio = (s) => String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9._ -]+/g, ' ')
      .replace(/\s+/g, ' ').trim().toUpperCase();
    const prefijo = (cat === 'procesos' && String(fase).toUpperCase() === 'PQ')
      ? 'PROT-'
      : String(fase || '').trim().toUpperCase() + '-';
    let codigo = limpio(draft && draft.codigo) || 'SIN-CODIGO';
    if (codigo.indexOf(prefijo) === 0 && codigo.length > prefijo.length) codigo = codigo.slice(prefijo.length);
    const equipo = (limpio(draft && draft.descripcion) || limpio(entidad && entidad.nombre) || limpio(entidad && entidad.id) || 'EQUIPO').slice(0, 120);
    return prefijo + codigo.slice(0, 40) + ' ' + equipo + '.docx';
  }

  // Rótulos fijos de la plantilla PQ que hablan de equipo. Se reemplazan en
  // el .docx generado para procesos; no se toca el banco ni el texto de los
  // ensayos. «equipos e instrumentos» se conserva: ahí el equipo es real.
  const REEMPLAZOS_PROCESO = [
    ['Definición y Características del Equipo', 'Definición y Características del Proceso'],
    ['Características del Equipo', 'Características del Proceso'],
    ['Descripcion del Equipo', 'Descripción del Proceso'],
    ['DESCRIPCIÓN DEL EQUIPO Y REQUISITOS PREVIOS A LA CALIFICACIÓN', 'DESCRIPCIÓN DEL PROCESO Y REQUISITOS PREVIOS A LA VALIDACIÓN'],
    ['DESCRIPCION Y USO PREVISTO DEL EQUIPO', 'DESCRIPCIÓN Y USO PREVISTO DEL PROCESO'],
    ['Imagen del equipo', 'Diagrama de flujo del proceso'],
    ['PROCEDIMIENTO DE CALIFICACIÓN DE DESEMPEÑO', 'PROCEDIMIENTO DE VALIDACIÓN DE PROCESOS'],
    ['PROCEDIMIENTO DE CALIFICACION DE DESEMPEÑO', 'PROCEDIMIENTO DE VALIDACIÓN DE PROCESOS'],
    ['CALIFICACION DE DESEMPEÑO', 'VALIDACIÓN DE PROCESOS'],
    ['Calificacion de Desempeño', 'Validación de Procesos'],
    ['Calificación de Desempeño del equipo', 'Validación de Procesos'],
    ['CALIFICACIÓN DE DESEMPEÑO DEL PROCESO', 'PROTOCOLO DE VALIDACIÓN DE PROCESOS'],
    ['desempeño del equipo', 'desempeño del proceso'],
    ['que el equipo cumple', 'que el proceso cumple'],
    ['equipo objeto del ensayo', 'proceso objeto del ensayo'],
    ['si el equipo entrega datos digitales', 'si el sistema entrega datos digitales'],
    ['calificación de este equipo', 'validación de este proceso'],
    ['del equipo.', 'del proceso.'],
    ['que el equipo seleccionado', 'que el proceso seleccionado'],
    ['audit trail del equipo', 'audit trail del proceso'],
    ['datos del equipo', 'datos del proceso'],
    ['liberación del equipo', 'liberación del proceso'],
    ['liberación o no liberación del equipo', 'liberación o no liberación del proceso'],
    ['Identificar el equipo: marca, modelo, código interno, número de serie y ubicación', 'Identificar el proceso: producto, concentración, código, lote y línea'],
    ['trazables a la persona, fecha y equipo', 'trazables a la persona, fecha y proceso'],
    ['URS/AR del sistema o equipo', 'URS/AR del proceso'],
    ['MARCA:', 'PRODUCTO:'],
    ['MODELO:', 'CONCENTRACIÓN:'],
    ['Esta calificación aplica a', 'Este protocolo aplica a'],
    ['CALIFICACIÓN DE DESEMPEÑO', 'PROTOCOLO DE VALIDACIÓN DE PROCESOS'],
    ['informe final de la validación PQ', 'informe final de la validación del proceso'],
    ['Recalificación', 'Revalidación'],
    ['RECALIFICACIÓN', 'REVALIDACIÓN'],
    ['recalificación', 'revalidación'],
    ['Calificación', 'Validación'],
    ['CALIFICACIÓN', 'VALIDACIÓN'],
    ['calificación', 'validación'],
    ['RECALIFICACION', 'REVALIDACION'],
    ['Recalificacion', 'Revalidacion'],
    ['recalificacion', 'revalidacion'],
    ['CALIFICACION', 'VALIDACION'],
    ['Calificacion', 'Validacion'],
    ['calificacion', 'validacion'],
    ['informe final de la validación PQ', 'informe final de la validación del proceso'],
    ['validación PQ', 'validación del proceso'],
  ];

  async function adaptarProceso(u8) {
    const archivos = await leerZip(u8);
    for (const f of archivos) {
      if (!/^word\/(?:document|header\d*|footer\d*)\.xml$/i.test(f.nombre)) continue;
      let xml = dec(f.datos);
      for (const par of REEMPLAZOS_PROCESO) {
        const r = reemplazarTexto(xml, par[0], par[1]);
        xml = r.xml;
      }
      f.datos = enc(xml);
    }
    return escribirZip(archivos);
  }

  // Rótulos de la plantilla de equipos que se adaptan a la calificación de áreas.
  const REEMPLAZOS_AREA = [
    ['NOMBRE DEL EQUIPO', 'NOMBRE DEL ÁREA'],
    ['DEL EQUIPO', 'DEL ÁREA'],
    ['del Equipo', 'del Área'],
    ['del equipo', 'del área'],
    ['calificación de este equipo', 'calificación de esta área'],
    ['Calificación de este equipo', 'Calificación de esta área'],
    ['Identificar el equipo:', 'Identificar el área:'],
    ['marca, modelo, código interno, número de serie y ubicación', 'grado, clase ISO, código interno y ubicación'],
    ['persona, fecha y equipo', 'persona, fecha y área'],
    ['URS/AR del sistema o equipo', 'URS/AR del área'],
    ['que el equipo cumple', 'que el área cumple'],
    ['que el equipo seleccionado', 'que el área seleccionada'],
    ['que el equipo opera', 'que el área opera'],
    ['asociada al equipo y al proceso', 'asociada al área y al proceso'],
    ['asociados al equipo, proceso o instalación', 'asociados al área, proceso o instalación'],
    ['relacionada con el equipo', 'relacionada con el área'],
    ['Esta calificación aplica a', 'Esta calificación aplica al área'],
    ['MARCA:', 'GRADO:'],
    ['MODELO:', 'ISO 14644-1:'],
    ['Definición y Características del Equipo', 'Definición y Características del Área'],
    ['Descripcion del Equipo', 'Descripción del Área'],
    ['DESCRIPCION Y USO PREVISTO DEL EQUIPO', 'DESCRIPCIÓN Y USO PREVISTO DEL ÁREA'],
    ['Imagen del equipo', 'Imagen del área'],
  ];

  async function adaptarAreas(u8) {
    const archivos = await leerZip(u8);
    for (const f of archivos) {
      if (!/^word\/(?:document|header\d*|footer\d*)\.xml$/i.test(f.nombre)) continue;
      let xml = dec(f.datos);
      for (const par of REEMPLAZOS_AREA) {
        for (let i = 0; i < 20; i++) {
          const r = reemplazarTexto(xml, par[0], par[1]);
          if (!r.n || r.xml === xml) break;
          xml = r.xml;
        }
      }
      f.datos = enc(xml);
    }
    return escribirZip(archivos);
  }

  async function descargar(fase, draft, entidad, filtroCond, cat, onBeforeDownload, branding) {
    const resp = await fetch(plantilla(fase, cat), { cache: 'no-store' });
    if (!resp.ok) throw new Error('No se encontró la plantilla ' + plantilla(fase, cat) + ' (' + resp.status + ').');
    const u8 = new Uint8Array(await resp.arrayBuffer());
    const r = await generar(fase, u8, mezclarComun(banco(cat), fase, cat), draft, entidad, filtroCond, branding);
    if (cat === 'procesos') r.bytes = await adaptarProceso(r.bytes);
    if (cat === 'areas') r.bytes = await adaptarAreas(r.bytes);
    const filename = nombreArchivo(fase, draft, entidad, cat);
    if (typeof onBeforeDownload === 'function') await onBeforeDownload({ bytes: r.bytes, filename: filename, fase: fase });
    const blob = new Blob([r.bytes], { type: MIME_DOCX });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) { /* nada */ } }, 4000);
    return r;
  }

  async function descargarDQ(draft, entidad, onBeforeDownload, ensayosDQ, branding, cat) {
    const resp = await fetch(PLANTILLAS.DQ, { cache: 'no-store' });
    if (!resp.ok) throw new Error('No se encontró la plantilla ' + PLANTILLAS.DQ + ' (' + resp.status + ').');
    const u8 = new Uint8Array(await resp.arrayBuffer());
    const r = await generarDQScaffold(u8, draft, entidad, ensayosDQ, branding);
    if (cat === 'areas') r.bytes = await adaptarAreas(r.bytes);
    const filename = nombreArchivo('DQ', draft, entidad);
    if (typeof onBeforeDownload === 'function') await onBeforeDownload({ bytes: r.bytes, filename: filename, fase: 'DQ' });
    const blob = new Blob([r.bytes], { type: MIME_DOCX });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { URL.revokeObjectURL(url); a.remove(); } catch (e) { /* nada */ } }, 4000);
    return r;
  }

  // Núcleo compartido: estabilidad IQ hereda los ensayos comunes (bloques 2-3
  // sin familia) del IQ de equipos; los específicos van después. Referencias y
  // anexos salen del archivo propio (no del núcleo). Sin duplicar contenido.
  function mezclarComun(bancoBase, fase, cat) {
    if (cat !== 'estabilidad' || fase !== 'IQ') return bancoBase;
    let nucleo = [];
    try {
      if (typeof BancoEquipos !== 'undefined' && BancoEquipos.fases) {
        nucleo = (BancoEquipos.fases[fase] || []).filter((i) => i.id && (i.bloque === 2 || i.bloque === 3) && !i.familia);
      }
    } catch (e) { /* sin núcleo: solo específicos */ }
    if (!nucleo.length || !bancoBase || !bancoBase.fases) return bancoBase;
    const fases = {};
    Object.keys(bancoBase.fases).forEach((f) => { fases[f] = bancoBase.fases[f]; });
    fases[fase] = nucleo.concat(bancoBase.fases[fase] || []);
    return { version: bancoBase.version, fases };
  }

  return {
    FASES, PLANTILLAS, PLANTILLAS_CAT, OPC, SALTO_PAGINA, SALTO_H1, SALTO_H2, SALTO_TABLA, REFS_NORMATIVAS, refNormativa, soporta, configurar, generar, descargar, banco, mezclarComun, generarDQScaffold, descargarDQ, nombreArchivo, aplicaEnsayo, adaptarProceso, adaptarAreas,
    requiereInstrumento, LIMITES, limitesDe, aplicarLimites, limitesPendientes, limitesResumen, paramsFaltantes, parametrosFamilia, bloquesFijos, rtmLineas,
    _interno: { leerZip, escribirZip, hijos, aplicarLogosEnArchivos, aplicarFuenteEnArchivos, reemplazarOrgEnArchivos, texto, reemplazarEnParrafo, congelar, lineas, parrafo, estructura, puntosVerificacion, puntosTabla, cabeceraResultado, fechaTexto, crc32, llenarFirmas, fijarTahoma11, fijarTexto11, quitarHumedad, debeSaltar, debeSaltarH1, debeSaltarH2, debeSaltarTabla, saltoPrevio, generoDe, ajustarArticulos },
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PlantillaDocx;
