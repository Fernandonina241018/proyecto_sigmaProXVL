// Shell V7 del área de Validaciones + mini-router por hash.
// Suite en node sin DOM: stubs mínimos para cargar indexx-validaciones.js.
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { createRequire } from 'module';
import { describe, test, expect, beforeEach } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');

function fakeEl() {
  const el = {
    style: {},
    dataset: {},
    textContent: '',
    innerHTML: '',
    id: '',
    addEventListener: () => {},
    removeEventListener: () => {},
    appendChild: (c) => c,
    remove: () => {},
    getAttribute: () => null,
    setAttribute: () => {},
    removeAttribute: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
  };
  return el;
}

let appEl = null;
let mainEl = null;
const listeners = {};

function resetStubs() {
  appEl = null;
  mainEl = fakeEl();
  globalThis.window = globalThis;
  globalThis.location = { hash: '' };
  globalThis.addEventListener = (ev, fn) => { listeners[ev] = fn; };
  globalThis.dispatchEvent = () => true;
  globalThis.document = {
    getElementById: (id) => (id === 'validaciones-app' ? appEl : null),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    createElement: () => {
      const el = fakeEl();
      el.querySelector = () => mainEl;
      el.querySelectorAll = () => [];
      return el;
    },
    body: { appendChild: (c) => { appEl = fakeEl(); appEl.querySelector = () => mainEl; appEl.querySelectorAll = () => []; return c; } },
    readyState: 'complete',
  };
  delete globalThis.Auth;
  delete globalThis.AreaSelect;
  delete globalThis.Validaciones;
  delete globalThis.ValidacionesManifest;
  delete globalThis.BancoAreas;
}

resetStubs();
vm.runInThisContext(readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8'));

describe('Validaciones V7', () => {
  beforeEach(() => {
    resetStubs();
  });

  test('parseRoute valida rutas y cae a banco', () => {
    expect(Validaciones.parseRoute('#/banco')).toBe('banco');
    expect(Validaciones.parseRoute('#/generador')).toBe('generador');
    expect(Validaciones.parseRoute('#/documentacion')).toBe('documentacion');
    // Fase 4: Firmas se retira del menú hasta que exista la Fase 3.
    expect(Validaciones.parseRoute('#/firmas')).toBe('banco');
    expect(Validaciones.parseRoute('#/otro')).toBe('banco');
    expect(Validaciones.parseRoute('')).toBe('banco');
  });

  test('VAL-04: estado visible distingue borrador incompleto de listo', () => {
    const completo = { ursCodigo: 'URS-1', ursVersion: '1', riesgoCodigo: 'R-1', riesgoVersion: '1' };
    expect(Validaciones.estadoIntegridad(0, 0, completo)).toEqual({
      pendientes: 0, listo: true, texto: 'Datos completos · listo para generar',
    });
    const est = Validaciones.estadoIntegridad(2, 1, { ...completo, ursVersion: '' });
    expect(est.pendientes).toBe(4);
    expect(est.listo).toBe(false);
    expect(est.texto).toContain('Borrador incompleto');
    const html = Validaciones.viewEntidad('almacenes');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
  });

  test('7 categorías SIN enlaces a docs (flujo ciego)', () => {
    expect(Validaciones.CATS.length).toBe(7);
    for (const c of Validaciones.CATS) {
      expect(c.href).toBeUndefined();
      // procesos tiene comprimidos; las demás formas se cargan con sus ensayos.
      expect(Validaciones.getEntidades(c.id).length).toBeGreaterThan(0);
      expect(Validaciones.getSchema(c.id).length).toBeGreaterThanOrEqual(6);
    }
    // <base target="_blank"> en index.html: los enlaces in-app deben forzar _self
    const src = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    const catLine = src.split('\n').find((l) => l.indexOf('class="category') >= 0) || '';
    expect(catLine).toContain('target="_self"');
    // Las categorías siguen sin enlazar a docs; el enlace a docs vive solo
    // en la vista Documentación (Fase 4).
    expect(catLine).not.toContain('docs/');
  });

  test('procesos: comprimidos en el grupo sólidos', () => {
    expect(Validaciones.getEntidades('procesos').map((e) => e.id)).toEqual([
      'comprimidos', 'capsulas', 'granulados', 'polvos',
      'cremas', 'pomadas', 'geles', 'soluciones', 'suspensiones', 'emulsiones',
    ]);
    const html = Validaciones.viewEntidad('procesos');
    expect(html).toContain('Seleccione la forma farmacéutica');
    expect(html).toContain('data-ent="comprimidos"');
    expect(html).toContain('data-ent="capsulas"');
    expect(html).toContain('data-ent="granulados"');
    expect(html).toContain('data-ent="polvos"');
    expect(html).toContain('data-ent="cremas"');
    expect(html).toContain('data-ent="soluciones"');
    expect(html).toContain('data-grupo="solidos"');
    expect(html).toContain('data-grupo="semisolidos"');
    expect(html).toContain('data-grupo="liquidos"');
    expect(html).toContain('v7-tren');
    expect(Validaciones.getSchema('procesos').map((f) => f.k)).toContain('subtipo');
    expect(Validaciones.getSchema('procesos').map((f) => f.k)).toContain('tipoGranulacion');
    expect(Validaciones.getSchema('procesos').map((f) => f.k)).toEqual(expect.arrayContaining(['metodoCodigo', 'metodoVersion']));
    expect(Validaciones.getSchema('procesos').find((f) => f.k === 'subtipo').opciones).toContain('Liberación modificada');
    expect(Validaciones.getSchema('procesos').find((f) => f.k === 'subtipo').opcionesPorGrupo).toEqual({
      semisolidos: ['Crema', 'Pomada', 'Gel'],
      liquidos: ['Solución', 'Suspensión', 'Emulsión'],
    });
    expect(Validaciones.getSchema('procesos').find((f) => f.k === 'tipoGranulacion').opciones).toEqual(expect.arrayContaining(['Húmeda', 'Seca', 'Doble húmeda', 'Húmeda + seca', 'No aplica']));
    expect(Validaciones.getSchema('procesos').find((f) => f.k === 'tipoGranulacion').grupos).toEqual(['solidos']);
    expect(html).toContain('Protocolo de validación');
    expect(html).toContain('value="PQ"');
    expect(Validaciones.faseLabel('PQ', 'procesos')).toBe('Protocolo de validación');
    expect(Validaciones.faseLabel('PQ', 'equipos')).toBe('PQ');
  });

  test('procesos: grupo → forma (combobox filtrado)', () => {
    expect(Validaciones.GRUPOS_PROCESOS.map((g) => g.id)).toEqual(['solidos', 'semisolidos', 'liquidos']);
    const vacio = Validaciones.viewEntidad('procesos');
    expect(vacio).toContain('class="v7-grupo"');
    expect(vacio).toContain('<option value="solidos">Sólidos</option>');
    expect(vacio).toContain('<option value="semisolidos">Semisólidos</option>');
    expect(vacio).toContain('<option value="liquidos">Líquidos</option>');
    // La forma no se puede elegir hasta que haya grupo.
    expect(vacio).toMatch(/class="v7-ent-input"[^>]*disabled/);

    Validaciones.ENTIDADES.procesos.push({ id: 'sachets', nombre: 'Sachets', grupo: 'solidos' });
    try {
      const html = Validaciones.viewEntidad('procesos');
      expect(html).toContain('data-ent="sachets"');
      expect(html).toContain('data-grupo="solidos"');
    } finally {
      Validaciones.ENTIDADES.procesos.pop();
    }
  });

  test('tren de equipos: checklist por etapa en todos los grupos', () => {
    for (const g of Validaciones.GRUPOS_PROCESOS.map((x) => x.id)) {
      const etapas = Validaciones.TREN_EQUIPOS[g];
      expect(Array.isArray(etapas), g).toBe(true);
      expect(etapas.length, g).toBeGreaterThan(0);
      for (const et of etapas) {
        for (const id of et.ids) {
          const e = Validaciones.getEntidades('equipos').find((x) => x.id === id);
          expect(e, id).toBeTruthy();
          expect(e.tipo, id).toBe('M');
        }
      }
      const html = Validaciones.trenHtml(g);
      expect(html, g).toContain('data-tren=');
      expect(html, g).toContain('v7-tren-resumen');
    }
    expect(Validaciones.trenHtml('solidos')).not.toContain('data-tren="hplc"');
    expect(Validaciones.trenHtml('liquidos')).not.toContain('data-tren="autoclave"');
    expect(Validaciones.trenHtml('liquidos')).not.toContain('data-tren="liofilizador"');
    expect(Validaciones.trenHtml('semisolidos')).toContain('data-tren="sistema-cremas-vacio"');
  });

  test('tren de equipos: cada forma y tipo ve solo sus equipos', () => {
    const formas = ['comprimidos', 'capsulas', 'granulados', 'polvos'];
    for (const forma of formas) {
      const mapa = Validaciones.TREN_EQUIPOS[forma];
      expect(mapa && typeof mapa === 'object' && !Array.isArray(mapa), forma).toBe(true);
      for (const etapas of Object.values(mapa)) {
        for (const et of etapas) {
          for (const id of et.ids) {
            const e = Validaciones.getEntidades('equipos').find((x) => x.id === id);
            expect(e, forma + '/' + id).toBeTruthy();
            expect(e.tipo, forma + '/' + id).toBe('M');
          }
        }
      }
    }

    const humeda = Validaciones.trenHtml('comprimidos', 'solidos', 'Húmeda');
    expect(humeda).toContain('data-tren="lecho-fluido"');
    expect(humeda).toContain('data-tren="tableteadora"');
    expect(humeda).not.toContain('data-tren="compactadora-rodillos"');

    const seca = Validaciones.trenHtml('comprimidos', 'solidos', 'Seca');
    expect(seca).toContain('data-tren="compactadora-rodillos"');
    expect(seca).toContain('data-tren="molino"');
    expect(seca).not.toContain('data-tren="lecho-fluido"');

    const doble = Validaciones.trenHtml('comprimidos', 'solidos', 'Doble húmeda');
    expect(doble).toContain('data-tren="lecho-fluido"');
    expect(doble).toContain('2 ciclos');
    expect(doble).not.toContain('data-tren="compactadora-rodillos"');

    const noAplica = Validaciones.trenHtml('comprimidos', 'solidos', 'No aplica');
    expect(noAplica).toContain('data-tren="tableteadora"');
    expect(noAplica).not.toContain('data-tren="granulador"');

    expect(Validaciones.trenHtml('comprimidos', 'solidos')).toContain('Seleccione el tipo de granulación');

    const caps = Validaciones.trenHtml('capsulas', 'solidos', 'Seca');
    expect(caps).toContain('data-tren="encapsuladora"');
    expect(caps).not.toContain('data-tren="tableteadora"');
  });

  test('cada input del schema trae ayuda contextual', () => {
    for (const cat of ['almacenes', 'equipos', 'estabilidad', 'sistemas', 'procesos', 'software', 'areas']) {
      const html = Validaciones.viewEntidad(cat);
      const n = (html.match(/class="v7-help"/g) || []).length;
      expect(n, cat).toBeGreaterThanOrEqual(Validaciones.getSchema(cat).length);
      expect(html, cat).toContain('aria-describedby="v7-help-');
    }
    const proc = Validaciones.viewEntidad('procesos');
    expect(proc).toContain('aria-describedby="v7-help-producto"');
    expect(proc).toContain('Nombre del producto');
    const alm = Validaciones.viewEntidad('almacenes');
    expect(alm).toContain('aria-describedby="v7-help-temperaturaMin"');
    expect(alm).toContain('Límite inferior en °C');
  });

  test('estado de input: vacío requerido rojo, lleno verde', () => {
    expect(Validaciones.claseEstadoCampo(true, '')).toBe('v7-invalid');
    expect(Validaciones.claseEstadoCampo(true, '   ')).toBe('v7-invalid');
    expect(Validaciones.claseEstadoCampo(true, 'valor')).toBe('v7-valid');
    expect(Validaciones.claseEstadoCampo(false, '')).toBe('');
    expect(Validaciones.claseEstadoCampo(false, 'valor')).toBe('v7-valid');
    const proc = Validaciones.viewEntidad('procesos');
    expect(proc).toContain('v7-ctl');
    expect(proc).toContain('data-req="1"');
    expect(proc).toContain('enterkeyhint="next"');
    const alm = Validaciones.viewEntidad('almacenes');
    expect(alm).toContain('type="number"');
    expect(alm).toContain('inputmode="decimal"');
    expect(alm).toContain('inputmode="numeric"');
  });

  test('ruta de entidad válida y desconocida cae a banco', () => {
    expect(Validaciones.parseRoute('#/entidad/almacenes')).toBe('entidad/almacenes');
    expect(Validaciones.parseRoute('#/entidad/no-existe')).toBe('banco');
    expect(Validaciones.parseRoute('#/entidad')).toBe('banco');
  });

  test('entrar al módulo siempre cae al dashboard (banco)', () => {    globalThis.location.hash = '#/firmas';
    Validaciones.show();
    expect(globalThis.location.hash).toBe('#/banco');
    globalThis.location.hash = '#/entidad/equipos';
    Validaciones.show();
    expect(globalThis.location.hash).toBe('#/banco');
    globalThis.location.hash = '#/banco';
    Validaciones.show();
    expect(globalThis.location.hash).toBe('#/banco');
  });

  test('fecha con calendario flotante dd/Mmm/aaaa (flatpickr, con fallback nativo)', () => {    const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf-8');
    expect(html).toContain('flatpickr.min.css');
    expect(html).toContain('flatpickr.min.js');
    expect(html).toContain('l10n/es.js');
    expect(Validaciones.viewEntidad('equipos')).toContain('v7-fecha');
    const llamadas = [];
    globalThis.flatpickr = Object.assign(
      function (el, opts) { llamadas.push([el, opts]); },
      { l10ns: { es: {} } }
    );
    try {
      const el = fakeEl();
      el.getAttribute = (a) => (a === 'type' ? 'date' : null);
      el.value = '2026-10-14';
      expect(Validaciones.mejorarFecha(el)).toBe(true);
      expect(llamadas.length).toBe(1);
      expect(llamadas[0][1].altInput).toBe(true);
      expect(llamadas[0][1].altFormat).toBe('d/M/Y');
      expect(llamadas[0][1].dateFormat).toBe('Y-m-d');
      expect(llamadas[0][1].locale).toBe('es');
      el._flatpickr = {};
      expect(Validaciones.mejorarFecha(el)).toBe(false);
      expect(Validaciones.mejorarFecha(null)).toBe(false);
    } finally { delete globalThis.flatpickr; }
    expect(Validaciones.mejorarFecha(fakeEl())).toBe(false);
  });

  test('areas: salas limpias A/B/C/D cableadas con DQ/IQ/OQ/PQ', () => {
    globalThis.BancoAreas = require('../js/core/banco-areas-data.js');
    try {
      expect(Validaciones.CATS.map((c) => c.id)).toContain('areas');
      expect(Validaciones.getEntidades('areas').map((e) => e.id)).toEqual([
        'sala-limpia-a', 'sala-limpia-b', 'sala-limpia-c', 'sala-limpia-d',
      ]);
      expect(Validaciones.GEN_FASES.areas).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
      expect(Validaciones.GEN_CATS).toContain('areas');
      for (const fase of ['DQ', 'IQ', 'OQ', 'PQ']) {
        expect(Validaciones.estadoBancoFam(fase, 'areas', 'sala-limpia-a')).toBe('ok');
        expect(Validaciones.contarGen(fase, 'ambas', 'areas', 'sala-limpia-a')).toBeGreaterThan(0);
      }
      const ks = Validaciones.getSchema('areas').map((f) => f.k);
      for (const k of ['descripcion', 'codigo', 'ubicacion', 'grado', 'clasificacionIso', 'controlCambios', 'versionProtocolo']) expect(ks).toContain(k);
      expect(Validaciones.getSchema('areas').find((f) => f.k === 'grado').opciones).toEqual(['A', 'B', 'C', 'D']);
      const html = Validaciones.viewEntidad('areas');
      expect(html).toContain('Sala limpia grado A (ISO 5)');
      expect(html).toContain('>A (ISO 5)</option>');
      expect(html).toContain('>D (ISO 8)</option>');
      expect(html).toContain('Seleccione el área');
      expect(html).toContain('data-ent="sala-limpia-a"');
      expect(html).toContain('value="DQ"');
    } finally { delete globalThis.BancoAreas; }
  });

  test('sistemas: banco de agua purificada cableado (conteo y gate)', () => {    globalThis.BancoSistemas = require('../js/core/banco-sistemas-data.js');
    try {
      expect(Validaciones.contarGen('OQ', 'ambas', 'sistemas', 'agua-purificada')).toBe(33);
      expect(Validaciones.contarGen('PQ', 'ambas', 'sistemas', 'agua-purificada')).toBe(23);
      expect(Validaciones.contarGen('OQ', 'ambas', 'sistemas', 'hvac')).toBe(38);
      expect(Validaciones.contarGen('PQ', 'ambas', 'sistemas', 'hvac')).toBe(22);
      expect(Validaciones.contarGen('OQ', 'ambas', 'sistemas', 'vapor-limpio')).toBe(26);
      expect(Validaciones.contarGen('PQ', 'ambas', 'sistemas', 'vapor-limpio')).toBe(25);
      expect(Validaciones.contarGen('OQ', 'ambas', 'sistemas', 'aire-comprimido')).toBe(38);
      expect(Validaciones.contarGen('PQ', 'ambas', 'sistemas', 'aire-comprimido')).toBe(28);
      expect(Validaciones.contarGen('IQ', 'ambas', 'sistemas', 'agua-purificada')).toBeGreaterThan(0);
      expect(Validaciones.contarGen('IQ', 'ambas', 'sistemas', 'hvac')).toBeGreaterThan(0);
      expect(Validaciones.tieneBancoFam('OQ', 'sistemas', 'agua-purificada')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'sistemas', 'hvac')).toBe(true);
    } finally { delete globalThis.BancoSistemas; }
  });

  test('VAL-01/VAL-02: si la comprobación lanza, se bloquea', () => {
    globalThis.PlantillaDocx = {
      limitesResumen() { throw new Error('boom'); },
      paramsFaltantes() { throw new Error('boom'); }
    };
    try {
      expect(Validaciones.sinTablaPreaprobada('IQ', 'almacenes', 'e', 'ambas')).toBe(true);
      expect(Validaciones.faltantesParametrosBanco('IQ', 'almacenes', 'e', 'ambas', {})).toBe(null);
    } finally {
      delete globalThis.PlantillaDocx;
    }
  });

  test('VAL-01/VAL-02: sin error no bloquean', () => {
    globalThis.PlantillaDocx = {
      limitesResumen() { return { sinEntrada: [] }; },
      paramsFaltantes() { return []; }
    };
    try {
      expect(Validaciones.sinTablaPreaprobada('IQ', 'almacenes', 'e', 'ambas')).toBe(false);
      expect(Validaciones.faltantesParametrosBanco('IQ', 'almacenes', 'e', 'ambas', {})).toEqual([]);
    } finally {
      delete globalThis.PlantillaDocx;
    }
  });

  test('almacenes: condiciones USP y autofill de temperatura', () => {
    const list = Validaciones.getEntidades('almacenes');
    const cuarto = list.find((e) => e.id === 'cuarto-frio');
    const congelador = list.find((e) => e.id === 'congelador');
    expect(cuarto).toMatchObject({ tipo: 'Cuarto frío', tempMin: 2, tempMax: 8, humedad: false });
    expect(congelador).toMatchObject({ tipo: 'Congelador', tempMin: -25, tempMax: -10, humedad: false });
    expect(Validaciones.datosAlmacen(cuarto, {})).toEqual({ tipo: 'Cuarto frío', temperaturaMin: '2', temperaturaMax: '8', sinHumedad: true });
    expect(Validaciones.datosAlmacen(cuarto, { temperaturaMin: '3' })).toMatchObject({ temperaturaMin: '3', temperaturaMax: '8' });
    const ambiente = list.find((e) => e.id === 'almacen-ambiente-a');
    expect(Validaciones.datosAlmacen(ambiente, {})).toMatchObject({ tipo: 'Temperatura controlada', temperaturaMin: '15', temperaturaMax: '25', humedadMax: '65', sinHumedad: false });
    expect(Validaciones.datosAlmacen(list.find((e) => e.id === 'almacen-ambiente-b'), {}).tipo).toBe('Ambiente');
  });

  test('sistemas: fase IQ cableada (DQ+IQ+OQ+PQ)', () => {
    expect(Validaciones.GEN_FASES.sistemas).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
    const html = Validaciones.viewEntidad('sistemas');
    expect(html).toContain('value="IQ"');
  });

  test('sistemas: esquema trae código y ubicación (blindaje de generar)', () => {
    const ks = Validaciones.getSchema('sistemas').map((f) => f.k);
    ['descripcion', 'marca', 'modelo', 'codigo', 'ubicacion', 'ursCodigo', 'riesgoCodigo'].forEach((k) => expect(ks).toContain(k));
    // El sistema ya se eligió como entidad en el paso 1; el select duplicado
    // y los setpoints sin uso se retiraron.
    expect(ks).not.toContain('sistema');
    expect(ks).not.toContain('setpoints');
    expect(new Set(ks).size).toBe(ks.length);
  });

  test('planilla adaptativa: comunes + específicos por categoría', () => {
    const comun = ['responsable', 'fecha'];
    const eq = Validaciones.getSchema('equipos').map((f) => f.k);
    for (const k of comun) expect(eq).toContain(k);
    for (const k of ['marca', 'modelo', 'codigo', 'ubicacion', 'controlCambios', 'versionProtocolo']) expect(eq).toContain(k);
    const alm = Validaciones.getSchema('almacenes').map((f) => f.k);
    for (const k of ['codigo', 'descripcion', 'ubicacion', 'tipo', 'temperaturaMin', 'temperaturaMax', 'humedadMax', 'controlCambios', 'versionProtocolo']) expect(alm).toContain(k);
    expect(alm).not.toContain('humedadMin');
    expect(alm).not.toContain('marca');
    // sin duplicados en el esquema
    expect(new Set(alm).size).toBe(alm.length);
    // estabilidad: mismos campos de identificación que equipos (portada/encabezado completos)
    const est = Validaciones.getSchema('estabilidad').map((f) => f.k);
    for (const k of ['codigo', 'descripcion', 'marca', 'modelo', 'ubicacion', 'controlCambios', 'versionProtocolo']) expect(est).toContain(k);
    // Campos que nunca llegaban al documento se retiraron del formulario.
    for (const k of ['setpoint', 'camara', 'norma', 'serie']) expect(est).not.toContain(k);
    // campos numéricos reales: deben renderizar como <input type="number">
    const src2 = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    expect(src2).toContain("f.tipo === 'number'");
    expect(src2).toContain('type="number"');
  });

  test('formulario profesional: secciones, etiquetas con data-f y ruta', () => {
    const html = Validaciones.viewEntidad('almacenes');
    expect(html).toContain('Datos generales');
    expect(html).toContain('Datos específicos');
    expect(html).toContain('<fieldset');
    expect(html).toContain('data-f="temperaturaMin"');
    expect(html).toContain('type="number"');
    expect(html).toContain('Guardar borrador');
    expect(html).not.toContain('docs/banco-ensayos');
    expect(Validaciones.viewEntidad('no-existe')).toContain('vas a validar');
    // tipografía estilo iPhone solo en la planilla (no toca el .docx futuro)
    const css = readFileSync(join(__dirname, '..', 'css', 'validaciones-v7.css'), 'utf-8');
    expect(css).toContain('.v7-form-flow');
    expect(css).toContain('-apple-system');
  });

  test('paso 3 con generador; resto queda en Próximamente', () => {
    const alm = Validaciones.viewEntidad('almacenes');
    expect(alm).toContain('Protocolos a generar');
    expect(alm).toContain('class="gen-fase"');
    expect(alm).toContain('Generar y descargar');
    expect(alm).not.toContain('Generar (próximamente)');
    const sis = Validaciones.viewEntidad('sistemas');
    expect(sis).toContain('Protocolos a generar');
    expect(sis).toContain('Generar y descargar');
    expect(sis).not.toContain('Generar (próximamente)');
    const sw = Validaciones.viewEntidad('software');
    expect(sw).toContain('Protocolos a generar');
    expect(sw).toContain('Generar y descargar');
    expect(sw).not.toContain('próximamente');
    expect(Validaciones.GEN_FASES.software).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
    expect(Validaciones.getEntidades('software').map((e) => e.id)).toEqual(['cat3', 'cat4', 'cat5', 'excel']);
    // El generador exige codigo/fecha/URS/riesgo: deben estar en el schema visible.
    const swSchema = Validaciones.getSchema('software').map((f) => f.k);
    for (const k of ['descripcion', 'codigo', 'ubicacion', 'responsable', 'fecha', 'ursCodigo', 'ursVersion', 'riesgoCodigo', 'riesgoVersion', 'proveedor', 'versionSoftware', 'usoPrevisto', 'modalidad', 'versionProtocolo', 'controlCambios']) {
      expect(swSchema).toContain(k);
    }
    expect(sw).toContain('data-k="codigo"');
    expect(sw).toContain('data-k="versionProtocolo"');
    expect(sw).toContain('data-k="controlCambios"');
  });

  test('todos los schemas incluyen los campos base y los requeridos se renderizan', () => {
    const base = ['descripcion', 'codigo', 'ubicacion', 'responsable', 'fecha', 'ursCodigo', 'ursVersion', 'riesgoCodigo', 'riesgoVersion'];
    for (const cat of ['almacenes', 'equipos', 'estabilidad', 'sistemas', 'procesos', 'software', 'areas']) {
      const schema = Validaciones.getSchema(cat);
      const keys = schema.map((f) => f.k);
      for (const k of base) expect(keys).toContain(k);
      for (const k of ['versionProtocolo', 'controlCambios']) expect(keys).toContain(k);
      for (const k of ['ursCodigo', 'ursVersion', 'riesgoCodigo', 'riesgoVersion']) {
        expect(schema.filter((f) => f.k === k)[0].genReq).toBe(true);
      }
      const html = Validaciones.viewEntidad(cat);
      for (const f of schema.filter((x) => x.req)) {
        expect(html).toContain('data-k="' + f.k + '"');
      }
      expect(html).toContain('URS (código) <b>*</b>');
      expect(html).toContain('revisorGerente');
      expect(html).toContain('gerenciaArea');
    }
    expect(Validaciones.FASES_GEN).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
  });

  test('paso 3: estabilidad DQ+IQ/OQ+PQ (cámaras ICH Q1A)', () => {
    expect(Validaciones.GEN_FASES.estabilidad).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
    const html = Validaciones.viewEntidad('estabilidad');
    expect(html).toContain('Protocolos a generar');
    expect(html).toContain('value="DQ"');
    expect(html).toContain('value="IQ"');
    expect(html).toContain('value="OQ"');
    expect(html).toContain('value="PQ"');
  });

  test('paso 3: equipos DQ+IQ+OQ+PQ; almacenes todas', () => {
    expect(Validaciones.GEN_FASES.equipos).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
    expect(Validaciones.GEN_FASES.almacenes).toEqual(['DQ', 'IQ', 'OQ', 'PQ']);
    const html = Validaciones.viewEntidad('equipos');
    expect(html).toContain('Protocolos a generar');
    expect(html).toContain('value="DQ"');
    expect(html).toContain('value="IQ"');
    expect(html).toContain('value="OQ"');
    expect(html).toContain('value="PQ"');
  });

  test('contarGen filtra por entidad (familia), igual que generar()', () => {
    const require = createRequire(import.meta.url);
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    try {
      // lecho fluido OQ: común (2) + familia (11)
      expect(Validaciones.contarGen('OQ', 'ambas', 'equipos', 'lecho-fluido')).toBe(13);
      // autoclave OQ: común (2) + familia (18)
      expect(Validaciones.contarGen('OQ', 'ambas', 'equipos', 'autoclave')).toBe(20);
      // sin entidad: todo el banco OQ (antes inflaba el paso 3)
      expect(Validaciones.contarGen('OQ', 'ambas', 'equipos')).toBeGreaterThan(19);
    } finally {
      delete globalThis.BancoEquipos;
    }
  });

  test('viscosímetro: OQ con banco propio y PQ bloqueado (no lleva PQ)', () => {
    const require = createRequire(import.meta.url);
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    try {
      expect(Validaciones.estadoBancoFam('OQ', 'equipos', 'viscosimetro')).toBe('ok');
      expect(Validaciones.estadoBancoFam('PQ', 'equipos', 'viscosimetro')).toBe('sin-banco');
      // OQ: común (2) + familia (17)
      expect(Validaciones.contarGen('OQ', 'ambas', 'equipos', 'viscosimetro')).toBe(19);
    } finally {
      delete globalThis.BancoEquipos;
    }
  });

  test('contarGen estabilidad IQ suma núcleo común + específicos', () => {
    const require = createRequire(import.meta.url);
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    globalThis.BancoEstabilidad = require('../js/core/banco-estabilidad-data.js');
    try {
      const n = Validaciones.contarGen('IQ', 'ambas', 'estabilidad', 'cabina-est-acelerada');
      const nucleo = globalThis.BancoEquipos.fases.IQ
        .filter((i) => i.id && (i.bloque === 2 || i.bloque === 3) && !i.familia).length;
      expect(n).toBe(nucleo + 2);
    } finally {
      delete globalThis.BancoEquipos;
      delete globalThis.BancoEstabilidad;
    }
  });

  test('paso 1: combobox con buscador en todas las categorías', () => {
    for (const cat of ['almacenes', 'equipos', 'estabilidad', 'sistemas', 'software', 'areas']) {
      const html = Validaciones.viewEntidad(cat);
      expect(html).toContain('v7-ent-input');
      expect(html).toContain('v7-ent-list');
      expect(html).toContain('v7-ent-opt');
      expect(html).toContain('id="v7-ent-opt-0"');
      expect(html).not.toContain('v7-ents-dl');
      expect(html).not.toContain('<div class="v7-ents">');
    }
    const eq = Validaciones.viewEntidad('equipos');
    expect((eq.match(/v7-ent-opt/g) || []).length).toBeGreaterThan(10);
    const est = Validaciones.viewEntidad('estabilidad');
    expect(est).toContain('Cabina estabilidad acelerada');
    // La entidad declara su tipo (M = producción, Q = estabilidad, L = analítico):
    // de ahí sale la referencia normativa del protocolo.
    expect(Validaciones.entidadPorNombre('equipos', 'balanza analítica / precisión')).toEqual({ id: 'balanza', nombre: 'Balanza analítica / precisión', tipo: 'L' });
    expect(Validaciones.entidadPorNombre('estabilidad', 'cabina estabilidad acelerada (38–42 °c)')).toEqual({ id: 'cabina-est-acelerada', nombre: 'Cabina estabilidad acelerada (38–42 °C)', tipo: 'Q' });
    expect(Validaciones.entidadPorNombre('equipos', 'no existe')).toBe(null);
    expect(Validaciones.entidadPorNombre('equipos', '')).toBe(null);
  });

  test('firmantes: helpers de puesto y fieldset', () => {
    expect(Validaciones.puestoGerente('Calidad')).toBe('Gerente de Calidad');
    expect(Validaciones.puestoGerente('Gerente de Calidad')).toBe('Gerente de Calidad');
    expect(Validaciones.puestoGerente('', 'Analista')).toBe('Analista');
    expect(Validaciones.puestoGerente('')).toBe('');
    expect(Validaciones.areaDesdeCargo('Gerente de Calidad')).toBe('Calidad');
    expect(Validaciones.areaDesdeCargo('Gerente del Área Producción')).toBe('Área Producción');
    expect(Validaciones.areaDesdeCargo('Gerente Sr. Producción')).toBe('Sr. Producción');
    expect(Validaciones.puestoGerente('Sr. Producción')).toBe('Gerente Sr. Producción');
    expect(Validaciones.areaDesdeCargo('Analista')).toBe('Analista');
    expect(Validaciones.areaDesdeCargo('')).toBe('');
    expect(Validaciones.AREAS_GERENCIA.length).toBeGreaterThan(3);
    const h = Validaciones.firmantesHtml();
    // "Realizado por" duplicaba el Responsable automático del bloque común.
    expect(h).not.toContain('data-k="realizadoPor"');
    expect(h).toContain('data-k="revisorGerente"');
    expect(h).toContain('data-k="gerenciaArea"');
  });

  test('selección de protocolos persiste por entidad', () => {
    expect(Validaciones.saveGen('cuarto-frio', { fases: ['DQ', 'OQ'], cond: 'dina' })).toBe(true);
    expect(Validaciones.loadGen('cuarto-frio')).toEqual({ fases: ['DQ', 'OQ'], cond: 'dina' });
    expect(Validaciones.loadGen('otra')).toEqual({ fases: ['DQ', 'IQ', 'OQ', 'PQ'], cond: 'ambas' });
  });
  test('borrador por entidad persiste y queda aislado por usuario/categoría', () => {
    expect(Validaciones.saveDraft('cuarto-frio', { descripcion: 'CF-01' })).toBe(true);
    expect(Validaciones.loadDraft('cuarto-frio').descripcion).toBe('CF-01');
    expect(Validaciones.loadDraft('otra-entidad')).toEqual({});
    expect(Validaciones.getSchema('cuarto-frio')).toBeDefined();
    // mismo entId en otra categoría no comparte borrador
    expect(Validaciones.loadDraft('cuarto-frio', 'almacenes')).toEqual({});
  });

  test('cambio de entidad: la planilla arranca limpia, sin datos del equipo anterior', () => {
    const schema = [
      { k: 'codigo', tipo: 'text' },
      { k: 'marca', tipo: 'text' },
      { k: 'param_lf_deltaT', tipo: 'text' },
      { k: 'foto', tipo: 'file' },
    ];
    expect(Validaciones.valoresDesdeBorrador(schema, { codigo: 'AUT-02' })).toEqual({
      codigo: 'AUT-02', marca: '', param_lf_deltaT: '', foto: '',
    });
    expect(Validaciones.valoresDesdeBorrador(schema, null)).toEqual({
      codigo: '', marca: '', param_lf_deltaT: '', foto: '',
    });
  });

  test('validarDatos: obligatorios, números, fechas y rangos coherentes', () => {
    const schema = [
      { k: 'codigo', label: 'Código', tipo: 'text', req: true },
      { k: 'fecha', label: 'Fecha', tipo: 'date', req: true },
      { k: 'temperaturaMin', label: 'Temperatura mínima', tipo: 'number', req: true, min: -200, max: 300 },
      { k: 'temperaturaMax', label: 'Temperatura máxima', tipo: 'number', req: true, min: -200, max: 300 },
      { k: 'humedadMin', label: 'Humedad mínima', tipo: 'number', req: false, min: 0, max: 100 },
      { k: 'humedadMax', label: 'Humedad máxima', tipo: 'number', req: false, min: 0, max: 100 },
      { k: 'loggers', label: 'Loggers', tipo: 'number', req: false, min: 1, max: 1000, integer: true },
    ];
    expect(Validaciones.validarDatos(schema, {
      codigo: 'ALM-01', fecha: '2026-11-07', temperaturaMin: '2', temperaturaMax: '8',
      humedadMin: '40', humedadMax: '60', loggers: '4',
    })).toEqual([]);
    const malo = Validaciones.validarDatos(schema, {
      codigo: '', fecha: '07/11/2026', temperaturaMin: '10', temperaturaMax: '2',
      humedadMin: '70', humedadMax: '60', loggers: '1.5',
    });
    expect(malo.length).toBeGreaterThanOrEqual(5);
    expect(malo.join(' | ')).toMatch('Código es obligatorio');
    expect(malo.join(' | ')).toMatch('fecha válida');
    expect(malo.join(' | ')).toMatch('temperatura mínima debe ser menor');
    expect(malo.join(' | ')).toMatch('humedad mínima no puede ser mayor');
    expect(Validaciones.validarDatos([{ k: 'humedadMax', label: 'Humedad máxima', tipo: 'number', req: false, min: 0, max: 100 }], { humedadMax: '65' })).toEqual([]);
    expect(malo.join(' | ')).toMatch('entero');
    // Humedad: ambos extremos o ninguno.
    const unaHumedad = Validaciones.validarDatos(schema, {
      codigo: 'ALM-01', fecha: '2026-11-07', temperaturaMin: '2', temperaturaMax: '8', humedadMin: '40',
    });
    expect(unaHumedad.join(' | ')).toMatch('ambos extremos de humedad');
    expect(Validaciones.validarDatos(schema, null).length).toBeGreaterThan(0);
  });

  test('validarDatos: subtipo se valida contra las opciones de su grupo', () => {
    const sub = Validaciones.getSchema('procesos').find((f) => f.k === 'subtipo');
    const schema = [{ ...sub, req: true }];
    expect(Validaciones.validarDatos(schema, { subtipo: 'Crema' }, 'semisolidos')).toEqual([]);
    expect(Validaciones.validarDatos(schema, { subtipo: 'Solución' }, 'liquidos')).toEqual([]);
    expect(Validaciones.validarDatos(schema, { subtipo: 'Cápsula dura' }, 'semisolidos')).toContain('Subtipo de la forma tiene una opción no válida');
    expect(Validaciones.validarDatos(schema, { subtipo: 'Crema' }, 'solidos')).toContain('Subtipo de la forma tiene una opción no válida');
    expect(Validaciones.validarDatos(schema, { subtipo: 'Cápsula dura' }, 'solidos')).toEqual([]);
  });

  test('vista Protocolos: tabla de registro y estado vacío', () => {
    const html = Validaciones.viewProtocolos();
    expect(html).toContain('Protocolos');
    expect(html).toContain('SHA-256');
    expect(html).toContain('val-protocolos-body');
    expect(html).toContain('Cargando');
  });

  test('un solo handler de clic por vista de entidad (sin descargas duplicadas)', () => {
    const src = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    expect(src).not.toContain("main.addEventListener('click'");
    expect(src).toContain('content.onclick = null');
    expect(src).toContain('main.onclick = function');
  });

  test('rutas del shell de Validaciones', () => {
    expect(Validaciones.ROUTES.map((r) => r.id)).toEqual([
      'banco', 'protocolos', 'generador', 'documentacion',
      'calendario', 'reportes', 'configuracion', 'ayuda',
    ]);
  });

  test('apply validaciones muestra shell, estadistica la oculta', () => {
    Validaciones.apply('validaciones');
    expect(appEl).not.toBe(null);
    Validaciones.apply('estadistica');
  });

  test('con loader, apply espera al grupo validaciones antes de mostrar', async () => {
    globalThis.Auth = { getSession: () => ({ username: 'a', role: 'admin' }), getArea: () => 'validaciones' };
    let resolver = null;
    const cargas = [];
    globalThis.__sigmaLoadGroup = (nombre) => {
      cargas.push(nombre);
      return new Promise((res) => { resolver = res; });
    };
    globalThis.__sigmaGroupReady = () => false;
    const toastOriginal = globalThis.showToast;
    globalThis.showToast = () => {};
    const bancoOriginal = globalThis.BancoEquipos;
    globalThis.BancoEquipos = {}; // el grupo cargado lo define
    try {
      Validaciones.apply('validaciones');
      expect(cargas).toEqual(['validaciones']);
      expect(appEl).toBe(null); // todavía no se pintó el shell
      resolver();
      await new Promise((res) => setTimeout(res, 0));
      expect(appEl).not.toBe(null);
    } finally {
      globalThis.showToast = toastOriginal;
      if (bancoOriginal === undefined) delete globalThis.BancoEquipos;
      else globalThis.BancoEquipos = bancoOriginal;
      delete globalThis.__sigmaLoadGroup;
      delete globalThis.__sigmaGroupReady;
    }
  });

  test('evento sigma-area conmuta el shell', () => {
    expect(typeof listeners['sigma-area']).toBe('function');
    listeners['sigma-area']({ detail: { area: 'validaciones' } });
    expect(appEl).not.toBe(null);
  });

  test('no-admin ve En desarrollo, admin ve dashboard', () => {
    globalThis.Auth = { getSession: () => ({ username: 'u', role: 'user' }), getArea: () => 'validaciones' };
    Validaciones.apply('validaciones');
    expect(mainEl.innerHTML).toMatch('En desarrollo');
    globalThis.Auth = { getSession: () => ({ username: 'a', role: 'admin' }), getArea: () => 'validaciones' };
    Validaciones.apply('validaciones');
    expect(mainEl.innerHTML).toMatch('vas a validar');
  });

  test('sin DOM falla seguro', () => {
    const keep = globalThis.document;
    delete globalThis.document;
    expect(Validaciones.show()).toBe(false);
    globalThis.document = keep;
  });

  test('sin duplicidad con estabilidad: equipos sin cabina-estabilidad', () => {
    const ids = Validaciones.getEntidades('equipos').map((e) => e.id);
    expect(ids).not.toContain('cabina-estabilidad');
    const html = readFileSync(join(__dirname, '..', 'docs', 'banco-ensayos', 'equipos.html'), 'utf-8');
    expect(html).not.toContain('cabina-estabilidad');
    const est = Validaciones.getEntidades('estabilidad').map((e) => e.id);
    expect(est).toContain('cabina-est-acelerada');
  });

  test('horno-secado vive en equipos (movido desde estabilidad)', () => {
    const eq = Validaciones.getEntidades('equipos').map((e) => e.id);
    const est = Validaciones.getEntidades('estabilidad').map((e) => e.id);
    expect(eq).toContain('horno-secado');
    expect(est).not.toContain('horno-secado');
  });

  test('responsable automático desde login, como Realizado por', () => {
    const comun = Validaciones.SCHEMAS._comun.find((f) => f.k === 'responsable');
    expect(comun.auto).toBe('login');
    const html = Validaciones.viewEntidad('almacenes');
    expect(html).toContain('Responsable (automático)');
    expect(html).toContain('data-k="responsable" data-req="1" readonly');
    // pintarFirmantes llena responsable con el mismo usuario del login
    const src = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    const pf = src.slice(src.indexOf('function pintarFirmantes'));
    expect(pf.slice(0, 1600)).toContain('data-k="responsable"');
  });

  test('descripcion: autofill desde entidad + override manual + preview', () => {
    const R = Validaciones.resolverDescripcion;
    // vacío → rellena con la entidad, no manual
    expect(R('', 'Lecho fluido', '', false)).toEqual({ valor: 'Lecho fluido', manual: false });
    // igual a la entidad → limpio
    expect(R('Balanza', 'Balanza', '', false)).toEqual({ valor: 'Balanza', manual: false });
    // trae el nombre auto de la anterior → cambia a la nueva (cambio de entidad)
    expect(R('Lecho fluido', 'Balanza', 'Lecho fluido', false)).toEqual({ valor: 'Balanza', manual: false });
    // texto distinto = edición manual, se respeta
    expect(R('Lecho fluido Glatt', 'Lecho fluido', '', false)).toEqual({ valor: 'Lecho fluido Glatt', manual: true });
    expect(R('Lecho fluido Glatt', 'Balanza', 'Lecho fluido', true)).toEqual({ valor: 'Lecho fluido Glatt', manual: true });
    // el preview existe en el HTML del paso 2 (fuente del JS, sin DOM)
    const src2 = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    expect(src2).toContain('v7-desc-preview');
    expect(src2).toContain('Saldrá como: ');
  });

  test('H-01: OQ/PQ sin banco de familia se detecta (tieneBancoFam)', () => {
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    try {
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'etiquetadora')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'etiquetadora')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'sistema-cremas-vacio')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'sistema-cremas-vacio')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'secador-bandejas')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'detector-metales')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'detector-metales')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'blistera')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'reactor')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'mezclador')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'compactadora-rodillos')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'compactadora-rodillos')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'molino')).toBe(true);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'molino')).toBe(true);
      expect(Validaciones.tieneBancoFam('IQ', 'equipos', 'tableteadora')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'estabilidad', 'cabina-est-acelerada')).toBe(true);
      expect(Validaciones.tieneBancoFam('OQ', 'almacenes', 'cuarto-frio')).toBe(true);
    } finally { delete globalThis.BancoEquipos; }
  });

  test('fail-closed: banco ausente bloquea (no-cargado), no falla abierto', () => {
    delete globalThis.BancoEquipos;
    try {
      expect(Validaciones.estadoBancoFam('OQ', 'equipos', 'reactor')).toBe('no-cargado');
      expect(Validaciones.tieneBancoFam('OQ', 'equipos', 'reactor')).toBe(false);
      expect(Validaciones.tieneBancoFam('PQ', 'equipos', 'tableteadora')).toBe(false);
    } finally { delete globalThis.BancoEquipos; }
  });

  test('estadoBancoFam distingue ok / sin-banco', () => {
    globalThis.BancoEquipos = require('../js/core/banco-equipos-data.js');
    try {
      expect(Validaciones.estadoBancoFam('OQ', 'equipos', 'reactor')).toBe('ok');
      expect(Validaciones.estadoBancoFam('PQ', 'equipos', 'secador-bandejas')).toBe('ok');
      expect(Validaciones.estadoBancoFam('IQ', 'equipos', 'secador-bandejas')).toBe('ok');
    } finally { delete globalThis.BancoEquipos; }
  });

  test('H-09: esquema común trae URS y riesgo con código y versión', () => {
    const ks = Validaciones.SCHEMAS._comun.map((f) => f.k);
    ['ursCodigo', 'ursVersion', 'riesgoCodigo', 'riesgoVersion'].forEach((k) => expect(ks).toContain(k));
    const src3 = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    expect(src3).toContain('Complete URS y análisis de riesgo');
    expect(src3).toContain('Sin banco de familia');
  });

  test('#1/#2: UI pide parámetros del banco y bloquea sin ellos', () => {
    const src = readFileSync(join(core, 'indexx-validaciones.js'), 'utf-8');
    expect(src).toContain('v7-params');
    expect(src).toContain('Parámetros del banco (fuente: URS aprobada)');
    expect(src).toContain('paramsFaltantes');
    expect(src).toContain('Faltan ');
    expect(src).toContain('parámetro(s) del banco en el paso 2');
  });
});

describe('Validaciones — Fase 4 rutas completas', () => {
  beforeEach(() => { resetStubs(); });

  test('documentación lista documentos publicados y advierte sobre la vigencia formal', () => {
    const html = Validaciones.viewDocumentacion();
    expect(Validaciones.DOCS.length).toBeGreaterThan(0);
    expect(html).toContain('Protocolo maestro del banco de ensayos');
    expect(html).toContain('docs/banco-ensayos/PROTOCOLO_MAESTRO.md');
    expect(html).toMatch(/vigencia formal/i);
  });

  test('reportes, configuración y ayuda tienen contenido real, no "En construcción"', () => {
    const rutas = ['viewReportes', 'viewConfiguracion', 'viewAyuda'].map((k) => Validaciones[k]());
    rutas.forEach((html) => {
      expect(html).not.toContain('En construcción');
    });
    expect(Validaciones.viewReportes()).toContain('id="val-report"');
    expect(Validaciones.viewConfiguracion()).toContain('id="val-config-form"');
    expect(Validaciones.viewConfiguracion()).toContain('data-cfg="reviewRoles"');
    expect(Validaciones.viewConfiguracion()).toContain('data-cfg="logoHeader"');
    expect(Validaciones.viewConfiguracion()).toContain('data-logo-file="logoPortada"');
    expect(Validaciones.viewAyuda()).toContain('Preguntas frecuentes');
  });

  test('calendario marca los días con registros', () => {
    const html = Validaciones.calendarHtml(new Set([7]));
    expect(html).toMatch(/class="[^"]*event/);
  });

  test('gráfico: 7 puntos y estadísticas sin cifras inventadas', () => {
    const hoy = new Date();
    const key = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
    const svg = Validaciones.chartHtml([{ day: key, total: 3 }]);
    expect((svg.match(/chart-dot/g) || []).length).toBe(7);
    expect(svg).not.toContain('486');
  });

  test('reporte vacío no inventa conteos; con datos arma tablas', () => {
    expect(Validaciones.reportHtml(null)).toContain('Aún no hay protocolos');
    const html = Validaciones.reportHtml({
      total: 3,
      byPhase: [{ phase: 'OQ', total: 2 }, { phase: 'PQ', total: 1 }],
      byCategory: [{ category: 'equipos', total: 3 }],
      byEntity: [{ category: 'equipos', entity: 'reactor', total: 3 }],
      byUser: [{ username: 'ana', total: 3 }],
    });
    expect(html).toContain('Por fase');
    expect(html).toContain('OQ');
    expect(html).toContain('reactor');
  });
});

describe('Validaciones — manifiesto dinámico', () => {
  const ens = (id, bloque = 3) => ({ id, kind: 'ensayo', bloque });

  function cargarBancos() {
    globalThis.BancoAlmacenes = {
      fases: {
        DQ: [ens('AL-DQ-1', 2), ens('AL-DQ-2', 2)],
        IQ: [ens('AL-IQ-1')],
        OQ: [],
        PQ: [{ kind: 'div', bloque: 1, clase: 'portada' }],
      },
    };
    globalThis.BancoEquipos = {
      fases: {
        DQ: [],
        IQ: [ens('EQ-IQ-1'), ens('EQ-IQ-2')],
        OQ: [ens('EQ-OQ-1'), ens('EQ-OQ-2'), ens('EQ-OQ-3')],
        PQ: [ens('EQ-PQ-1')],
      },
    };
    globalThis.BancoEstabilidad = {
      fases: {
        DQ: [],
        IQ: [],
        OQ: [ens('ES-OQ-1'), ens('ES-OQ-2')],
        PQ: [ens('ES-PQ-1'), ens('ES-PQ-2')],
      },
    };
    globalThis.BancoSistemas = {
      fases: {
        DQ: [],
        IQ: [ens('SI-IQ-1')],
        OQ: [ens('SI-OQ-1')],
        PQ: [ens('SI-PQ-1')],
      },
    };
  }

  beforeEach(() => {
    resetStubs();
    cargarBancos();
  });

  test('suma fases y categorías desde los bancos cargados', () => {
    const m = Validaciones.manifest();
    expect(m.total).toBe(16);
    expect(m.fases).toEqual({ DQ: 2, IQ: 4, OQ: 6, PQ: 4 });
    expect(m.categorias).toEqual({ almacenes: 3, equipos: 6, estabilidad: 4, sistemas: 3 });
  });

  test('el manifiesto dinámico gana al estático obsoleto', () => {
    globalThis.ValidacionesManifest = { total: 999, fases: { DQ: 99 }, categorias: {} };
    expect(Validaciones.manifest().total).toBe(16);
  });

  test('sin bancos cae al manifiesto estático y, sin él, a cero', () => {
    resetStubs();
    delete globalThis.BancoAlmacenes;
    delete globalThis.BancoEquipos;
    delete globalThis.BancoEstabilidad;
    delete globalThis.BancoSistemas;
    globalThis.ValidacionesManifest = { total: 7, fases: { DQ: 7 }, categorias: {} };
    expect(Validaciones.manifest().total).toBe(7);
    delete globalThis.ValidacionesManifest;
    const vacio = Validaciones.manifest();
    expect(vacio.total).toBe(0);
    expect(vacio.fases).toEqual({});
  });

  afterEach(() => {
    delete globalThis.BancoAlmacenes;
    delete globalThis.BancoEquipos;
    delete globalThis.BancoEstabilidad;
    delete globalThis.BancoSistemas;
    delete globalThis.ValidacionesManifest;
  });
});
