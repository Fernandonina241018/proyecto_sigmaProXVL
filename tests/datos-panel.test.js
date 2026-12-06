import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { Window } from 'happy-dom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');

// Harness mínimo del panel .datos: solo la lógica nueva (delegación + sync).
function loadDatosHarness() {
  const window = new Window();
  const document = window.document;
  document.body.innerHTML =
    '<div id="panelDatos">' +
    '<div class="estado" id="estado"><span class="pt"></span><span class="nom">Sin dataset</span><span class="cnt"></span></div>' +
    '<div class="drop" id="drop" role="button" tabindex="0" data-act="abrir"></div>' +
    '<input type="file" id="fileInput">' +
    '<div class="mr" role="button" tabindex="0" data-act="csv"></div>' +
    '<div class="mr" role="button" tabindex="0" data-act="json"></div>' +
    '<div class="mr" role="button" tabindex="0" data-act="excel"></div>' +
    '<div class="mr" role="button" tabindex="0" data-act="pegar"></div>' +
    '<div class="mr" role="button" tabindex="0" data-act="generar"></div>' +
    '<div class="mr" role="button" tabindex="0" data-act="ampliar"></div>' +
    '<div class="mr dis" id="filaLimpiar" role="button" tabindex="-1" data-act="limpiar"></div>' +
    '<div class="mr conf" id="confLimpiar" hidden>' +
    '<span class="fl">¿Limpiar el dataset?</span>' +
    '<span class="lk" role="button" tabindex="0" data-act="cancelar-limpiar">Cancelar</span>' +
    '<span class="lk pel" role="button" tabindex="0" data-act="confirmar-limpiar">Sí, limpiar</span>' +
    '</div>' +
    '<span class="lk" id="borrarTodo" role="button" tabindex="0" data-act="borrar-todo"><span>Borrar todo</span></span>' +
    '<div id="listaRec"></div>' +
    '</div>' +
    '<div class="dataset-preview-tooltip" id="datasetTooltipEl"></div>' +
    '<button id="btnSendToTrabajo"></button>' +
    '<button id="btnFilterRows"></button>' +
    '<button id="btnExport"></button>';
  const calls = [];
  const sandbox = {
    console,
    window, document,
    DOMParser: window.DOMParser,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    setTimeout, clearTimeout, setInterval, clearInterval,
    showToast: (m) => { calls.push(['toast', String(m)]); },
    escapeHtml: (s) => String(s),
    handleFile: (f) => { calls.push(['handleFile', f && f.name]); },
    showPasteModal: () => { calls.push(['pegar']); },
    generateSampleData: () => { calls.push(['generar']); },
    ampliarDatos: () => { calls.push(['ampliar']); },
    limpiarDataset: () => { calls.push(['limpiar']); },
    clearRecentFiles: () => { calls.push(['borrar-todo']); },
    showExportModal: () => { calls.push(['export']); },
    showFilterModal: () => { calls.push(['filtrar']); },
    sendToTrabajo: () => { calls.push(['trabajo']); },
    loadPage: (name) => { calls.push(['page', name]); },
    trabajoSheets: [],
    trabajoActiveSheetIndex: 0,
    trabajoActiveCell: { row: 0, col: 0 },
    trabajoPage: 0,
    datosFilteredRows: [],
    _persistAllData: () => {},
    // Invariante definida en indexx-globals.js; el test de normalización la cubre aparte.
    _normalizeDataset: (h, r) => ({ headers: (h || []).slice(), rows: (r || []).slice() }),
    datosCurrentData: null,
    datosCurrentFileName: '',
    datosRecentFiles: [],
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(core, 'indexx-datos.js'), 'utf-8'), sandbox);
  return { sandbox, document, calls };
}

describe('Panel datos F1: delegación data-act', () => {
  test('filas csv/json/excel fijan el accept del selector', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    const fi = document.getElementById('fileInput');
    document.querySelector('[data-act="csv"]').click();
    expect(fi.accept).toBe('.csv');
    document.querySelector('[data-act="json"]').click();
    expect(fi.accept).toBe('.json');
    document.querySelector('[data-act="excel"]').click();
    expect(fi.accept).toBe('.xlsx,.xls');
  });

  test('pegar abre el modal real; generar/ampliar/limpiar delegan', async () => {
    const { sandbox, document, calls } = loadDatosHarness();
    await vm.runInContext(
      'datosCurrentData = { headers: ["a"], rows: [[1]] }; datosCurrentFileName = "x.csv";',
      sandbox,
    );
    await vm.runInContext('initDatosPage()', sandbox);
    document.querySelector('[data-act="pegar"]').click();
    expect(document.getElementById('pasteTA')).not.toBeNull();
    document.querySelector('[data-act="generar"]').click();
    document.querySelector('[data-act="ampliar"]').click();
    document.querySelector('[data-act="limpiar"]').click();
    await new Promise((r) => setTimeout(r, 30));
    expect(calls).toContainEqual(['generar']);
    expect(calls).toContainEqual(['ampliar']);
    // F4: limpiar con datos muestra la confirmación inline (no llama directo)
    expect(document.getElementById('confLimpiar').hidden).toBe(false);
  });

  test('drop enruta al handleFile real (rechaza extensión mala) y quita .over', async () => {
    const { sandbox, document, calls } = loadDatosHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    const drop = document.getElementById('drop');
    drop.dispatchEvent(new sandbox.window.Event('dragover', { bubbles: true }));
    expect(drop.classList.contains('over')).toBe(true);
    const ev = new sandbox.window.Event('drop', { bubbles: true });
    ev.dataTransfer = { files: [{ name: 'a.xyz', size: 10 }] };
    drop.dispatchEvent(ev);
    expect(drop.classList.contains('over')).toBe(false);
    expect(calls.some((c) => c[0] === 'toast' && c[1].includes('Formato no soportado'))).toBe(true);
  });

  test('recablea las acciones del panel derecho (Trabajo/Filtrar/Exportar)', async () => {
    const { sandbox, document, calls } = loadDatosHarness();
    await vm.runInContext(
      'datosCurrentData = { headers: ["a"], rows: [["1"]], colTypes: ["text"] }; datosCurrentFileName = "x.csv";',
      sandbox,
    );
    await vm.runInContext('initDatosPage()', sandbox);

    document.getElementById('btnSendToTrabajo').click();
    expect(calls).toContainEqual(['page', 'trabajo']);

    document.getElementById('btnFilterRows').click();
    expect(document.getElementById('fltApply')).not.toBeNull();

    document.querySelectorAll('.modal-overlay').forEach((m) => m.remove());
    document.getElementById('btnExport').click();
    expect(document.getElementById('expGo')).not.toBeNull();
  });

  test('initDatosPage dos veces no duplica listeners (ni abre el selector dos veces)', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    await vm.runInContext('initDatosPage()', sandbox);
    const fi = document.getElementById('fileInput');
    let clicks = 0;
    fi.click = () => { clicks++; };
    document.querySelector('[data-act="csv"]').click();
    expect(clicks).toBe(1);
  });

});

describe('Panel datos F3: recientes', () => {
  const SEED = '[{"name":"a.csv","type":"CSV","size":2048,"rows":[[1]],"headers":["h"],"totalRows":100},' +
    '{"name":"b.json","type":"JSON","size":512,"rows":[],"headers":[]}]';
  async function seedHarness() {
    const h = loadDatosHarness();
    await vm.runInContext('datosRecentFiles = ' + SEED + ';', h.sandbox);
    await vm.runInContext('renderRecentFiles();', h.sandbox);
    return h;
  }
  test('renderiza filas .rr con icono, tipo y quitar', async () => {
    const { document } = await seedHarness();
    const rows = document.querySelectorAll('#listaRec .rr');
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('.nm b').textContent).toBe('a.csv');
    expect(rows[0].querySelector('.tp').textContent).toBe('CSV');
    expect(rows[1].querySelector('.tp-json')).not.toBeNull();
    expect(rows[0].querySelector('[data-quitar]')).not.toBeNull();
    expect(rows[0].querySelector('use').getAttribute('href')).toBe('#i-file');
  });

  test('quitar elimina y persiste', async () => {
    const { sandbox, document } = await seedHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    document.querySelector('[data-quitar="a.csv"]').click();
    const len = await vm.runInContext('datosRecentFiles.length', sandbox);
    expect(len).toBe(1);
    expect(JSON.parse(sandbox.localStorage.getItem('datosRecentFiles')).length).toBe(1);
    expect(document.querySelectorAll('#listaRec .rr').length).toBe(1);
  });

  test('quitar el dataset actual limpia Datos, Trabajo y Análisis; conserva reportes/firmas', async () => {
    const { sandbox, document, calls } = await seedHarness();
    sandbox.trabajoSheets = [
      { name: 'a', sourceName: 'a', headers: ['h'], rows: [[1]] },
      { name: 'manual', headers: ['h'], rows: [[2]] },
    ];
    sandbox.trabajoActiveSheetIndex = 0;
    sandbox.datosCurrentData = { headers: ['h'], rows: [[1]] };
    sandbox.datosCurrentFileName = 'a.csv';
    sandbox.analisisResultOrigin = { name: 'a' };
    sandbox.invalidarAnalisisPorCambioDeFoco = (opts) => calls.push(['invalidar', opts]);
    sandbox.localStorage.setItem('__firma_current_html', '<p>firma</p>');
    sandbox.localStorage.setItem('__report_form_state', '{"rep-org":"X"}');
    await vm.runInContext('initDatosPage()', sandbox);

    document.querySelector('[data-quitar="a.csv"]').click();

    expect(await vm.runInContext('datosCurrentData', sandbox)).toBeNull();
    expect(await vm.runInContext('datosCurrentFileName', sandbox)).toBe('');
    expect(await vm.runInContext('trabajoSheets.map(function(s){ return s.name; })', sandbox)).toEqual(['manual']);
    expect(await vm.runInContext('trabajoActiveSheetIndex', sandbox)).toBe(0);
    expect(calls).toContainEqual(['invalidar', { keepSelectedTest: false, notify: false }]);
    expect(sandbox.localStorage.getItem('__firma_current_html')).toBe('<p>firma</p>');
    expect(sandbox.localStorage.getItem('__report_form_state')).toBe('{"rep-org":"X"}');
    expect(await vm.runInContext('datosRecentFiles.length', sandbox)).toBe(1);
  });

  test('quitar un dataset elimina sus gráficos y conserva los de otro', async () => {
    const { sandbox, document, calls } = await seedHarness();
    sandbox.trabajoSheets = [
      { name: 'a', sourceName: 'a', headers: ['h'], rows: [[1]] },
      { name: 'b', sourceName: 'b', headers: ['h'], rows: [[2]] },
    ];
    sandbox.trabajoActiveSheetIndex = 0;
    sandbox.datosCurrentData = { headers: ['h'], rows: [[1]] };
    sandbox.datosCurrentFileName = 'a.csv';
    sandbox.analisisResultOrigin = { name: 'a' };
    sandbox.invalidarAnalisisPorCambioDeFoco = (opts) => calls.push(['invalidar', opts]);
    sandbox._V = {
      gallery: [
        { id: 'a1', sourceFile: 'a.csv', sourceSheetName: 'a' },
        { id: 'b1', sourceFile: 'b.json', sourceSheetName: 'b' },
        { id: 'orphan', sourceFile: '', sourceSheetName: '' },
      ],
      _selectedForReport: ['a1', 'b1'],
    };
    sandbox._V_saveGallery = () => calls.push(['saveGallery']);
    sandbox.vizRefreshGallery = () => calls.push(['refreshGallery']);
    await vm.runInContext('initDatosPage()', sandbox);

    document.querySelector('[data-quitar="a.csv"]').click();

    expect(await vm.runInContext('_V.gallery.map(function(g){ return g.id; })', sandbox)).toEqual(['b1', 'orphan']);
    expect(await vm.runInContext('_V._selectedForReport', sandbox)).toEqual(['b1']);
    expect(calls).toContainEqual(['saveGallery']);
    expect(calls).toContainEqual(['refreshGallery']);
  });

  test('borrar todo elimina los datasets de Trabajo y conserva hojas manuales', async () => {
    const { sandbox, document, calls } = await seedHarness();
    sandbox.trabajoSheets = [
      { name: 'a', sourceName: 'a', headers: ['h'], rows: [[1]] },
      { name: 'b', sourceName: 'b', headers: ['h'], rows: [[2]] },
      { name: 'manual', headers: ['h'], rows: [[3]] },
    ];
    sandbox.trabajoActiveSheetIndex = 1;
    sandbox.datosCurrentData = { headers: ['h'], rows: [[2]] };
    sandbox.datosCurrentFileName = 'b.json';
    sandbox.analisisResultOrigin = { name: 'b' };
    sandbox.invalidarAnalisisPorCambioDeFoco = (opts) => calls.push(['invalidar', opts]);
    await vm.runInContext('initDatosPage()', sandbox);

    const bt = document.getElementById('borrarTodo');
    bt.click();
    bt.click();
    await new Promise((r) => setTimeout(r, 30));

    expect(await vm.runInContext('datosRecentFiles.length', sandbox)).toBe(0);
    expect(await vm.runInContext('trabajoSheets.map(function(s){ return s.name; })', sandbox)).toEqual(['manual']);
    expect(await vm.runInContext('datosCurrentFileName', sandbox)).toBe('');
    expect(calls).toContainEqual(['invalidar', { keepSelectedTest: false, notify: false }]);
  });

  test('clic en fila carga el reciente (marca act)', async () => {
    const { sandbox, document } = await seedHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    document.querySelector('[data-load="a.csv"]').click();
    await new Promise((r) => setTimeout(r, 30));
    const cur = await vm.runInContext('datosCurrentFileName', sandbox);
    expect(cur).toBe('a.csv');
    expect(document.querySelector('#listaRec .rr.act')).not.toBeNull();
  });

  test('sin recientes muestra vacío', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext('renderRecentFiles();', sandbox);
    expect(document.querySelector('#listaRec .vacio')).not.toBeNull();
  });
});

describe('Panel datos F4: confirms inline', () => {
  test('limpiar sin datos avisa y no muestra confirm', async () => {
    const { sandbox, document, calls } = loadDatosHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    document.querySelector('[data-act="limpiar"]').click();
    expect(calls.some((c) => c[0] === 'toast')).toBe(true);
    expect(document.getElementById('confLimpiar').hidden).toBe(true);
    expect(calls.filter((c) => c[0] === 'limpiar').length).toBe(0);
  });

  test('limpiar con datos: muestra, cancela y confirma', async () => {
    const { sandbox, document, calls } = loadDatosHarness();
    await vm.runInContext(
      'datosCurrentData = { headers: ["a"], rows: [[1]] }; datosCurrentFileName = "x.csv";',
      sandbox,
    );
    await vm.runInContext('initDatosPage()', sandbox);
    document.querySelector('[data-act="limpiar"]').click();
    expect(document.getElementById('filaLimpiar').hidden).toBe(true);
    expect(document.getElementById('confLimpiar').hidden).toBe(false);
    document.querySelector('[data-act="cancelar-limpiar"]').click();
    expect(document.getElementById('confLimpiar').hidden).toBe(true);
    expect(document.getElementById('filaLimpiar').hidden).toBe(false);
    document.querySelector('[data-act="limpiar"]').click();
    document.querySelector('[data-act="confirmar-limpiar"]').click();
    await new Promise((r) => setTimeout(r, 30));
    expect(calls).toContainEqual(['limpiar']);
  });

  test('borrar-todo en 2 pasos limpia recientes', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext(
      'datosRecentFiles = [{ name: "a.csv", type: "CSV", size: 10 }];',
      sandbox,
    );
    await vm.runInContext('initDatosPage()', sandbox);
    const bt = document.getElementById('borrarTodo');
    bt.click();
    expect(bt.textContent).toMatch('¿Confirmar?');
    bt.click();
    await new Promise((r) => setTimeout(r, 30));
    const len = await vm.runInContext('datosRecentFiles.length', sandbox);
    expect(len).toBe(0);
    expect(bt.textContent).toMatch('Borrar todo');
  });
});

describe('Panel datos F1: sync de estado', () => {
  test('sin datos: apagado y limpiar deshabilitado', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext('initDatosPage()', sandbox);
    expect(document.getElementById('estado').classList.contains('on')).toBe(false);
    expect(document.querySelector('#estado .nom').textContent).toBe('Sin dataset');
    const fila = document.getElementById('filaLimpiar');
    expect(fila.classList.contains('dis')).toBe(true);
    expect(fila.getAttribute('aria-disabled')).toBe('true');
  });

  test('con datos: encendido, nombre, conteo y limpiar habilitado', async () => {
    const { sandbox, document } = loadDatosHarness();
    await vm.runInContext(
      'datosCurrentData = { headers: ["a","b"], rows: [[1,2],[3,4],[5,6]] }; datosCurrentFileName = "x.csv";',
      sandbox,
    );
    await vm.runInContext('datosSyncPanel()', sandbox);
    expect(document.getElementById('estado').classList.contains('on')).toBe(true);
    expect(document.querySelector('#estado .nom').textContent).toBe('x.csv');
    expect(document.querySelector('#estado .cnt').textContent).toBe('3 filas · 2 col');
    const fila = document.getElementById('filaLimpiar');
    expect(fila.classList.contains('dis')).toBe(false);
    expect(fila.tabIndex).toBe(0);
  });

describe('tooltip de dataset al cambiar de página', () => {
  test('renderRecentFiles lo oculta y suprime el reingreso inmediato', () => {
    const { sandbox, document } = loadDatosHarness();
    sandbox.datosRecentFiles = [{ name: 'x.csv', headers: ['A'], rows: [['1']], totalRows: 1 }];
    sandbox.__evt = { target: { getBoundingClientRect: () => ({ right: 20, top: 20, left: 0 }) } };
    vm.runInContext('showDatasetPreview(__evt, 0)', sandbox);
    const tt = document.getElementById('datasetTooltipEl');
    expect(tt.classList.contains('visible')).toBe(true);
    vm.runInContext('renderRecentFiles()', sandbox);
    expect(tt.classList.contains('visible')).toBe(false);
    vm.runInContext('showDatasetPreview(__evt, 0)', sandbox);
    expect(tt.classList.contains('visible')).toBe(false);
  });

  test('loadPage oculta el tooltip de dataset antes de re-renderizar', () => {
    const ui = readFileSync(join(core, 'indexx-ui.js'), 'utf-8');
    const start = ui.indexOf('function loadPage(');
    expect(start).toBeGreaterThan(-1);
    expect(ui.slice(start, start + 800)).toContain('hideDatasetPreviewForRender()');
  });
});
});
