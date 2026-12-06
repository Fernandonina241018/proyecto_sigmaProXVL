// ════════════════════════════════════════════════════════════════
// indexx-datos.js — Data management: file loading, parsing,
//                    preview, filters, pagination, export
// ════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
// DATOS PAGE
// ════════════════════════════════════════════════════════════════
(function loadRecentSafe() {
  try { var s = localStorage.getItem('datosRecentFiles'); if (s) datosRecentFiles = JSON.parse(s); } catch(e){}
})();

function initDatosPage() {
  var panel = document.getElementById('panelDatos');
  var dropZone = document.getElementById('drop');
  var fileInput = document.getElementById('fileInput');

  // El panel se re-renderiza en cada loadPage. La marca evita duplicar
  // listeners si initDatosPage se agenda dos veces sobre el mismo DOM
  // (dos loadPage('datos') seguidos antes del setTimeout de 60 ms).
  var firstInit = !panel || !panel.dataset.datosInit;
  if (firstInit) {
    if (panel) panel.dataset.datosInit = '1';
    if (dropZone) {
      // El clic lo maneja la delegación [data-act="abrir"] del panel; aquí
      // solo drag & drop (evita abrir el selector dos veces por el mismo clic).
      dropZone.addEventListener('dragover', function(e){ e.preventDefault(); dropZone.classList.add('over'); });
      dropZone.addEventListener('dragleave', function(){ dropZone.classList.remove('over'); });
      dropZone.addEventListener('drop', function(e){ e.preventDefault(); dropZone.classList.remove('over'); if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]); });
    }
    if (fileInput) fileInput.addEventListener('change', function(e){ if (e.target.files.length > 0) handleFile(e.target.files[0]); });
    if (panel) {
      // Delegación: clic + teclado (Enter/Espacio) para [role=button]
      panel.addEventListener('click', function(e){
        var q = e.target.closest('[data-quitar]');
        if (q && panel.contains(q)) { quitarReciente(q.getAttribute('data-quitar')); return; }
        var l = e.target.closest('[data-load]');
        if (l && panel.contains(l)) {
          var idx = indiceReciente(l.getAttribute('data-load'));
          if (idx !== -1) { loadRecentFile(idx); renderRecentFiles(); }
          return;
        }
        var el = e.target.closest('[data-act]');
        if (!el || !panel.contains(el)) return;
        datosAccion(el.getAttribute('data-act'));
      });
      panel.addEventListener('keydown', function(e){
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); }
      });
      // Preview flotante al hover (recableado al markup .rr)
      panel.addEventListener('mouseover', function(e){
        var l = e.target.closest('[data-load]');
        if (!l || !panel.contains(l)) return;
        var idx = indiceReciente(l.getAttribute('data-load'));
        if (idx !== -1) showDatasetPreview(e, idx);
      });
      panel.addEventListener('mouseout', function(e){
        if (e.target.closest('[data-load]')) hideDatasetPreview();
      });
    }
  }

  // Acciones del panel derecho (Vista Previa). Se recrean en cada loadPage y
  // hay que recablearlas aquí: al migrar el panel izquierdo a data-act (F1)
  // se perdieron estos listeners y "Trabajo" quedó sin efecto. Se usa onclick
  // (propiedad) porque es idempotente si initDatosPage corre dos veces.
  var btnSend = document.getElementById('btnSendToTrabajo');
  if (btnSend) btnSend.onclick = sendToTrabajo;
  var btnFilter = document.getElementById('btnFilterRows');
  if (btnFilter) btnFilter.onclick = showFilterModal;
  var btnExport = document.getElementById('btnExport');
  if (btnExport) btnExport.onclick = showExportModal;

  renderRecentFiles();
  datosSyncPanel();
  if (datosCurrentData) updateDatosUI();
}

function abrirSelectorDatos(accept) {
  var fileInput = document.getElementById('fileInput');
  if (!fileInput) return;
  fileInput.accept = accept;
  fileInput.value = '';
  fileInput.click();
}

// Acciones del panel (data-act). Limpiar/borrar-todo usan confirm() nativo
// hasta F4, que los pasa a confirmación inline del diseño.
function datosAccion(a) {
  switch (a) {
    case 'abrir': abrirSelectorDatos('.csv,.json,.xlsx,.xls'); break;
    case 'csv': abrirSelectorDatos('.csv'); break;
    case 'json': abrirSelectorDatos('.json'); break;
    case 'excel': abrirSelectorDatos('.xlsx,.xls'); break;
    case 'pegar': showPasteModal(); break;
    case 'generar': generateSampleData(); break;
    case 'ampliar': ampliarDatos(); break;
    case 'limpiar': pedirConfLimpiar(); break;
    case 'cancelar-limpiar': cancelarConfLimpiar(); break;
    case 'confirmar-limpiar': confirmarConfLimpiar(); break;
    case 'borrar-todo': pedirConfBorrarTodo(); break;
  }
}

// F4 — confirmación inline para limpiar (reemplaza el confirm() nativo).
var _confLimpiarTimer = null;
function pedirConfLimpiar() {
  if (!((typeof datosCurrentData !== 'undefined') && datosCurrentData)) {
    showToast('⚠️ No hay datos cargados para limpiar');
    return;
  }
  var fila = document.getElementById('filaLimpiar');
  var conf = document.getElementById('confLimpiar');
  if (!fila || !conf) { limpiarDataset(); return; } // sin markup nuevo: flujo anterior
  // Aviso C: si hay gráficos del dataset, se eliminan al limpiar.
  var nCharts = 0;
  try {
    if (typeof Visualizacion !== 'undefined' && Visualizacion._countChartsForFile) {
      nCharts = Visualizacion._countChartsForFile(datosCurrentFileName);
    }
  } catch (e) {}
  var label = conf.querySelector('.fl');
  if (label) {
    label.textContent = nCharts > 0
      ? '¿Limpiar dataset? · ' + nCharts + (nCharts === 1 ? ' gráfico' : ' gráficos')
      : '¿Limpiar el dataset?';
    label.title = nCharts > 0
      ? 'Los gráficos de este dataset se eliminarán de la galería.'
      : '';
  }
  fila.hidden = true;
  conf.hidden = false;
  clearTimeout(_confLimpiarTimer);
  _confLimpiarTimer = setTimeout(cancelarConfLimpiar, 4000);
  var cancel = conf.querySelector('[data-act="cancelar-limpiar"]');
  if (cancel) cancel.focus();
}
function cancelarConfLimpiar() {
  clearTimeout(_confLimpiarTimer);
  var fila = document.getElementById('filaLimpiar');
  var conf = document.getElementById('confLimpiar');
  if (conf) conf.hidden = true;
  if (fila) fila.hidden = false;
}
function confirmarConfLimpiar() {
  cancelarConfLimpiar();
  limpiarDataset(true); // sin confirm nativo (ya confirmó inline)
}

// F4 — borrar-todo en 2 pasos inline (reemplaza el confirm() nativo).
var _borrarTodoTimer = null;
function pedirConfBorrarTodo() {
  var bt = document.getElementById('borrarTodo');
  if (!bt) { clearRecentFiles(); return; } // sin markup nuevo: flujo anterior
  if (bt.dataset.conf) {
    resetConfBorrarTodo();
    clearRecentFiles(true); // sin confirm nativo (ya confirmó inline)
    return;
  }
  bt.dataset.conf = '1';
  var label = bt.querySelector('span:last-child') || bt;
  label.textContent = '¿Confirmar?';
  clearTimeout(_borrarTodoTimer);
  _borrarTodoTimer = setTimeout(resetConfBorrarTodo, 3000);
}
function resetConfBorrarTodo() {
  clearTimeout(_borrarTodoTimer);
  var bt = document.getElementById('borrarTodo');
  if (!bt) return;
  delete bt.dataset.conf;
  var label = bt.querySelector('span:last-child') || bt;
  label.textContent = 'Borrar todo';
}

// Puente estado → panel .datos: lee los mismos globales que updateDatosUI,
// así cualquier carga/limpieza se refleja sin nuevos call sites.
function datosSyncPanel() {
  try {
    var panel = document.getElementById('panelDatos');
    if (!panel) return;
    var has = !!((typeof datosCurrentData !== 'undefined') && datosCurrentData);
    var estado = document.getElementById('estado');
    if (estado) estado.classList.toggle('on', has);
    var nom = estado && estado.querySelector('.nom');
    if (nom) {
      var n = has ? ((typeof datosCurrentFileName !== 'undefined' && datosCurrentFileName) || 'Dataset') : 'Sin dataset';
      nom.textContent = n;
      nom.title = n;
    }
    var cnt = estado && estado.querySelector('.cnt');
    if (cnt) {
      cnt.textContent = has
        ? (datosCurrentData.rows.length + ' filas · ' + datosCurrentData.headers.length + ' col')
        : '— filas · — col';
    }
    var fila = document.getElementById('filaLimpiar');
    if (fila) {
      fila.classList.toggle('dis', !has);
      fila.setAttribute('aria-disabled', String(!has));
      fila.tabIndex = has ? 0 : -1;
    }
  } catch (e) {}
}

function handleFile(file) {
  if (file.size > 10 * 1024 * 1024) {
    showToast('⚠️ El archivo excede el límite de 10 MB');
    return;
  }
  var ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'csv') parseCSV(file);
  else if (ext === 'json') parseJSON(file);
  else if (ext === 'xlsx' || ext === 'xls') parseXLSX(file);
  else showToast('⚠️ Formato no soportado. Usa CSV, JSON o Excel (.xlsx).');
}

function parseCSV(file) {
  Papa.parse(file, {
    complete: function(results) {
      var data = results.data;
      if (!data || data.length === 0) { showToast('⚠️ El archivo está vacío'); return; }
      var headers = data[0];
      var rows = data.slice(1).filter(function(r){ return r.some(function(c){ return c && c.trim(); }); });
      finishLoad(headers, rows, file.name, file.size);
    },
    error: function(err){ showToast('⚠️ Error CSV: ' + err.message, true); },
    skipEmptyLines: true
  });
}

function parseJSON(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var json = JSON.parse(e.target.result);
      var headers = [], rows = [];
      if (Array.isArray(json) && json.length > 0) {
        headers = Object.keys(json[0]);
        rows = json.map(function(item){ return headers.map(function(h){ return item[h] == null ? '' : item[h]; }); });
      } else if (typeof json === 'object') {
        headers = Object.keys(json);
        rows = [Object.values(json).map(function(v){ return String(v); })];
      }
      if (!headers.length) { showToast('⚠️ JSON inválido o vacío'); return; }
      finishLoad(headers, rows, file.name, file.size);
    } catch(err) { showToast('⚠️ Error JSON: ' + err.message, true); }
  };
  reader.readAsText(file);
}

// OPT-4: transformación pura sheet→{headers,rows}. El worker
// (js/core/xlsx-worker.js) la replica; mantener paridad.
function _xlsxSheetToRows(jsonData) {
  var headers = jsonData[0].map(function(h){ return String(h || ''); });
  var rows = jsonData.slice(1).filter(function(r){ return r.some(function(c){ return c !== ''; }); })
    .map(function(r){ return headers.map(function(_,i){ return r[i] == null ? '' : String(r[i]); }); });
  return { headers: headers, rows: rows };
}

function _parseXLSXSync(arrayBuffer, file) {
  // Ruta síncrona original — fallback si el Worker no está disponible o falla
  var data = new Uint8Array(arrayBuffer);
  // Simple XLSX parser using binary data inspection
  // Falls back to CSV-like parsing if XLSX lib not available
  if (typeof XLSX !== 'undefined') {
    var wb = XLSX.read(data, {type:'array'});
    var ws = wb.Sheets[wb.SheetNames[0]];
    var jsonData = XLSX.utils.sheet_to_json(ws, {header:1, defval:''});
    if (!jsonData.length) { showToast('⚠️ El archivo está vacío'); return; }
    var parsed = _xlsxSheetToRows(jsonData);
    finishLoad(parsed.headers, parsed.rows, file.name, file.size);
  } else {
    showToast('⚠️ Para archivos Excel, instala la librería SheetJS.', true);
  }
}

var _XLSX_WORKER_URL = 'js/core/xlsx-worker.js?v=1'; // bump ?v= al cambiar el worker
var _XLSX_WORKER_TIMEOUT_MS = 30000;

function parseXLSX(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var buffer = e.target.result;
      // OPT-4: parseo en Worker para no bloquear la UI con 19K+ filas.
      // Fail-open: sin Worker, error o timeout → ruta síncrona original.
      // El buffer se clona (no transfiere) para conservarlo en el fallback.
      if (typeof Worker !== 'undefined') {
        var done = false;
        var worker = null;
        var fallback = function() {
          if (done) return; done = true;
          _parseXLSXSync(buffer, file);
        };
        var timer = setTimeout(function() {
          if (done) return; done = true;
          try { if (worker) worker.terminate(); } catch(_){}
          _parseXLSXSync(buffer, file);
        }, _XLSX_WORKER_TIMEOUT_MS);
        try {
          worker = new Worker(_XLSX_WORKER_URL);
          worker.onmessage = function(ev) {
            if (done) return; done = true; clearTimeout(timer);
            try { worker.terminate(); } catch(_){}
            var msg = ev.data || {};
            if (msg.ok) {
              if (msg.cells > 500000) showToast('⚠️ Dataset grande (' + msg.rows.length + ' filas): procesando…');
              finishLoad(msg.headers, msg.rows, file.name, file.size);
            } else if (msg.error === 'empty') {
              showToast('⚠️ El archivo está vacío');
            } else {
              _parseXLSXSync(buffer, file);
            }
          };
          worker.onerror = function() { clearTimeout(timer); fallback(); };
          worker.postMessage({ buffer: buffer });
        } catch(err) {
          clearTimeout(timer);
          fallback();
        }
        return;
      }
      _parseXLSXSync(buffer, file);
    } catch(err) { showToast('⚠️ Error Excel: ' + err.message, true); }
  };
  reader.readAsArrayBuffer(file);
}

function finishLoad(headers, rows, filename, size) {
  datosFilters = []; datosSortCol = -1; datosSortAsc = true; datosPage = 0;
  var norm = _normalizeDataset(headers, rows);
  headers = norm.headers; rows = norm.rows;
  datosCurrentData = { headers: headers, rows: rows, colTypes: detectColTypes(headers, rows) };
  datosCurrentFileName = filename;
  datosSourceType = filename === 'datos_pegados.csv' ? 'paste' : 'file';
  addToRecentFiles({ name: filename, type: filename.split('.').pop().toUpperCase(), size: size || 0, rows: rows.length, date: new Date().toISOString() }, datosCurrentData);
  updateDatosUI();
  _persistAllData();
  try {
    if (typeof Logger !== 'undefined') {
      Logger.log('DATASET:LOAD', Logger.MODULES.DATOS, {
        filename: filename, rows: rows.length, cols: headers.length, source: datosSourceType
      });
    }
  } catch (_e) {}
}

// ── Column type detection (single-pass per column) ──
function detectColTypes(headers, rows) {
  return headers.map(function(_, ci) {
    var total = 0, nonEmpty = 0, nums = 0, dates = 0;
    for (var r = 0; r < rows.length; r++) {
      var v = rows[r][ci];
      if (v == null || v === '') continue;
      total++;
      nonEmpty++;
      if (!isNaN(parseFloat(v)) && isFinite(v)) nums++;
      else if (!isNaN(Date.parse(v))) dates++;
    }
    if (nonEmpty === 0) return 'empty';
    if (nums > nonEmpty * 0.8) return 'number';
    if (dates > nonEmpty * 0.8) return 'date';
    return 'text';
  });
}

function showPasteModal() {
  var modal = document.createElement('div'); modal.className = 'modal-overlay';
  modal.innerHTML = '<div class="modal-box">' +
    '<div class="modal-head"><div><h2 class="modal-title">Pegar datos</h2><p class="modal-sub">Desde Excel, Google Sheets, etc. (tabulaciones o comas)</p></div><button type="button" class="modal-close" aria-label="Cerrar" data-paste-close>×</button></div>' +
    '<textarea id="pasteTA" class="modal-textarea" style="min-height:200px" placeholder="Encabezado1\tEncabezado2\nValor1\tValor2"></textarea>' +
    '<div class="modal-actions"><button class="btn btn-secondary" id="pasteCancel">Cancelar</button><button class="btn btn-primary" id="pasteConfirm">Cargar</button></div></div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);
  document.getElementById('pasteCancel').addEventListener('click', function(){ modal.remove(); });
  modal.querySelector('[data-paste-close]').addEventListener('click', function(){ modal.remove(); });
  document.getElementById('pasteConfirm').addEventListener('click', function(){
    var text = document.getElementById('pasteTA').value;
    if (!text.trim()) { showToast('⚠️ No hay datos'); return; }
    parsePastedData(text); modal.remove();
  });
  modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
}

function parsePastedData(text) {
  var lines = text.trim().split('\n');
  var rows = lines.map(function(line){ return line.includes('\t') ? line.split('\t').map(function(c){ return c.trim(); }) : line.split(',').map(function(c){ return c.trim().replace(/^"|"$/g,''); }); });
  var headers = rows[0];
  var dataRows = rows.slice(1).filter(function(r){ return r.some(function(c){ return c && c.trim(); }); });
  finishLoad(headers, dataRows, 'datos_pegados.csv', text.length);
}

// ── Sort ──
function datosSetSort(colIdx) {
  if (datosSortCol === colIdx) datosSortAsc = !datosSortAsc;
  else { datosSortCol = colIdx; datosSortAsc = true; }
  datosPage = 0;
  renderDatosTable();
}

// ── Filters ──
function showFilterModal() {
  if (!datosCurrentData) { showToast('⚠️ Carga un dataset primero.'); return; }
  var modal = document.createElement('div'); modal.className = 'modal-overlay';
  var colOpts = datosCurrentData.headers.map(function(h,i){ return '<option value="' + i + '">' + escapeHtml(h) + '</option>'; }).join('');
  modal.innerHTML = '<div class="modal-box"><div class="modal-title">Agregar filtro</div>' +
    '<div class="modal-row"><span class="modal-label">Columna</span><select class="modal-select" id="fltCol">' + colOpts + '</select></div>' +
    '<div class="modal-row"><span class="modal-label">Operador</span><select class="modal-select" id="fltOp"><option value="contains">Contiene</option><option value="equals">Igual a</option><option value="gt">Mayor que</option><option value="lt">Menor que</option><option value="notempty">No vacío</option></select></div>' +
    '<div class="modal-row"><span class="modal-label">Valor</span><input id="fltVal" style="flex:1;background:var(--bg-primary);border:1px solid var(--border);border-radius:5px;color:var(--text-primary);font-size:12px;padding:5px 8px" placeholder="valor..."></div>' +
    '<div class="modal-actions"><button class="btn btn-secondary" id="fltCancel">Cancelar</button><button class="btn btn-primary" id="fltApply">Aplicar</button></div></div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);
  document.getElementById('fltCancel').addEventListener('click', function(){ modal.remove(); });
  document.getElementById('fltApply').addEventListener('click', function(){
    var col = parseInt(document.getElementById('fltCol').value);
    var op = document.getElementById('fltOp').value;
    var val = document.getElementById('fltVal').value;
    datosFilters.push({ col:col, op:op, val:val, label: datosCurrentData.headers[col] + ' ' + op + (val?' "'+val+'"':'') });
    datosPage = 0; renderDatosTable(); renderFilterBar(); modal.remove();
  });
  modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
}
function removeFilter(i) {
  datosFilters.splice(i, 1); datosPage = 0; renderDatosTable(); renderFilterBar();
}
function renderFilterBar() {
  var bar = document.getElementById('datosFilterBar');
  if (!bar) return;
  if (!datosFilters.length) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
  bar.style.display = 'flex';
  bar.className = 'filter-panel';
  bar.innerHTML = '<span style="font-size:11px;color:var(--text-faint)">Filtros:</span>' +
    datosFilters.map(function(f,i){ return '<div class="filter-chip">' + escapeHtml(f.label) + '<span class="filter-chip-x" onclick="removeFilter(' + i + ')">×</span></div>'; }).join('') +
    '<span style="font-size:11px;color:var(--text-faint);cursor:pointer;margin-left:4px" onclick="datosFilters=[];datosPage=0;renderDatosTable();renderFilterBar()">Limpiar todos</span>';
}
function applyFilters(rows) {
  return rows.filter(function(r) {
    return datosFilters.every(function(f) {
      var v = String(r[f.col] || '').toLowerCase();
      var fv = (f.val || '').toLowerCase();
      if (f.op === 'contains') return v.includes(fv);
      if (f.op === 'equals') return v === fv;
      if (f.op === 'gt') return parseFloat(r[f.col]) > parseFloat(f.val);
      if (f.op === 'lt') return parseFloat(r[f.col]) < parseFloat(f.val);
      if (f.op === 'notempty') return v.trim() !== '';
      return true;
    });
  });
}

// ── Pagination ──
function goPage(n) {
  var total = datosFilteredRows.length;
  var maxPage = Math.max(0, Math.ceil(total / datosPageSize) - 1);
  datosPage = Math.max(0, Math.min(n, maxPage));
  renderDatosTable();
}
function changePageSize(v) {
  datosPageSize = parseInt(v); datosPage = 0; renderDatosTable();
}

function updateDatosUI() {
  datosSyncPanel(); // refleja estado en el panel .datos (punto único)
  var nameEl = document.getElementById('datosDatasetName');
  var rowsEl = document.getElementById('datosRowCount');
  var colsEl = document.getElementById('datosColCount');
  var badge = document.getElementById('datosRecordBadge');
  var empty = document.getElementById('datosEmptyState');
  var container = document.getElementById('datosTableContainer');
  var pgBar = document.getElementById('datosPaginationBar');

  if (datosCurrentData) {
    if (nameEl) nameEl.textContent = datosCurrentFileName;
    if (rowsEl) rowsEl.textContent = datosCurrentData.rows.length;
    if (colsEl) colsEl.textContent = datosCurrentData.headers.length;
    if (badge) badge.textContent = datosCurrentData.rows.length + ' filas';
    if (empty) empty.style.display = 'none';
    if (container) container.style.display = 'block';
    if (pgBar) pgBar.style.display = 'flex';
    renderDatosTable();
    renderFilterBar();
  } else {
    if (nameEl) nameEl.textContent = 'Sin cargar';
    if (rowsEl) rowsEl.textContent = '—';
    if (colsEl) colsEl.textContent = '—';
    if (badge) badge.textContent = 'Sin datos';
    if (empty) empty.style.display = 'flex';
    if (container) container.style.display = 'none';
    if (pgBar) pgBar.style.display = 'none';
  }
}

function renderDatosTable() {
  var head = document.getElementById('datosTableHead');
  var body = document.getElementById('datosTableBody');
  var pgInfo = document.getElementById('pgInfo');
  var pgFirst = document.getElementById('pgFirst');
  var pgPrev = document.getElementById('pgPrev');
  var pgNext = document.getElementById('pgNext');
  var pgLast = document.getElementById('pgLast');
  if (!datosCurrentData || !head || !body) return;

  // Marca solo lo que cambia la lectura: las columnas numéricas.
  var types = datosCurrentData.colTypes || [];

  head.innerHTML = '<tr><th style="width:44px;cursor:default">#</th>' +
    datosCurrentData.headers.map(function(h, i) {
      var sortClass = datosSortCol === i ? (datosSortAsc ? 'sort-asc' : 'sort-desc') : '';
      var typ = types[i] || 'text';
      var typeMark = typ === 'number' ? '<span class="data-type" title="Numérico">#</span>' : '';
      return '<th class="' + (typ === 'number' ? 'num ' : '') + sortClass + '" style="cursor:pointer;white-space:nowrap" onclick="datosSetSort(' + i + ')" title="Clic para ordenar">' +
        typeMark + escapeHtml(h) + '</th>';
    }).join('') + '</tr>';

  // Apply filters then sort
  var rows = applyFilters(datosCurrentData.rows);
  if (datosSortCol >= 0) {
    var sc = datosSortCol, asc = datosSortAsc;
    rows = rows.slice().sort(function(a,b){
      var va = a[sc] || '', vb = b[sc] || '';
      var na = parseFloat(va), nb = parseFloat(vb);
      if (!isNaN(na) && !isNaN(nb)) return asc ? na-nb : nb-na;
      return asc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }
  datosFilteredRows = rows;

  var total = rows.length;
  var maxPage = Math.max(0, Math.ceil(total / datosPageSize) - 1);
  if (datosPage > maxPage) datosPage = maxPage;
  var start = datosPage * datosPageSize;
  var end = Math.min(start + datosPageSize, total);
  var pageRows = rows.slice(start, end);

  var html = '';
  for (var i = 0; i < pageRows.length; i++) {
    var r = pageRows[i];
    html += '<tr><td class="mono">' + (start + i + 1) + '</td>';
    for (var j = 0; j < datosCurrentData.headers.length; j++) {
      var v = r[j] == null ? '' : r[j];
      var cellType = types[j] || 'text';
      html += '<td' + (cellType === 'number' ? ' class="num"' : '') + '>' + escapeHtml(String(v)) + '</td>';
    }
    html += '</tr>';
  }
  if (!html) html = '<tr><td colspan="' + (datosCurrentData.headers.length+1) + '" style="text-align:center;color:var(--text-faint);padding:20px">Sin resultados</td></tr>';
  body.innerHTML = html;

  // Update pagination
  if (pgInfo) pgInfo.textContent = 'Mostrando ' + (total ? start+1 : 0) + '–' + end + ' de ' + total + (datosFilters.length ? ' (filtrado de ' + datosCurrentData.rows.length + ')' : '');
  if (pgFirst) pgFirst.disabled = datosPage === 0;
  if (pgPrev) pgPrev.disabled = datosPage === 0;
  if (pgNext) pgNext.disabled = datosPage >= maxPage;
  if (pgLast) pgLast.disabled = datosPage >= maxPage;

  // Update badge
  var badge = document.getElementById('datosRecordBadge');
  if (badge) { badge.textContent = total + ' filas' + (datosFilters.length ? ' (filtrado)' : ''); }
}

// ── Export modal ──
function showExportModal() {
  if (!datosCurrentData) { showToast('⚠️ No hay datos para exportar.'); return; }
  var modal = document.createElement('div'); modal.className = 'modal-overlay';
  var colChecks = datosCurrentData.headers.map(function(h,i){
    return '<label class="col-toggle"><input type="checkbox" checked data-ci="' + i + '"> ' + escapeHtml(h) + '</label>';
  }).join('');
  modal.innerHTML = '<div class="modal-box"><div class="modal-title">Exportar dataset</div>' +
    '<div class="modal-row"><span class="modal-label">Formato</span><select class="modal-select" id="expFmt"><option value="csv">CSV</option><option value="json">JSON</option><option value="tsv">TSV</option></select></div>' +
    '<div class="modal-row" style="align-items:flex-start"><span class="modal-label" style="padding-top:4px">Columnas</span><div class="modal-cols" id="expCols">' + colChecks + '</div></div>' +
    '<div class="modal-actions"><button class="btn btn-secondary" id="expCancel">Cancelar</button><button class="btn btn-primary" id="expGo">Exportar</button></div></div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);
  document.getElementById('expCancel').addEventListener('click', function(){ modal.remove(); });
  document.getElementById('expGo').addEventListener('click', function(){
    var fmt = document.getElementById('expFmt').value;
    var selCols = Array.from(document.querySelectorAll('#expCols input:checked')).map(function(el){ return parseInt(el.dataset.ci); });
    if (!selCols.length) { showToast('⚠️ Selecciona al menos una columna.'); return; }
    doExport(fmt, selCols); modal.remove();
  });
  modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
}
function doExport(fmt, selCols) {
  var rows = datosFilteredRows.length ? datosFilteredRows : datosCurrentData.rows;
  var headers = selCols.map(function(i){ return datosCurrentData.headers[i]; });
  var data = rows.map(function(r){ return selCols.map(function(i){ return r[i] == null ? '' : r[i]; }); });
  var content = '', ext = fmt, mime = 'text/plain';
  if (fmt === 'csv' || fmt === 'tsv') {
    var sep = fmt === 'tsv' ? '\t' : ',';
    content = headers.join(sep) + '\n' + data.map(function(r){ return r.map(function(c){ var s=String(c); return (fmt==='csv'&&(s.includes(',')||s.includes('"')))?'"'+s.replace(/"/g,'""')+'"':s; }).join(sep); }).join('\n');
    mime = 'text/' + (fmt === 'tsv' ? 'tab-separated-values' : 'csv') + ';charset=utf-8;';
  } else if (fmt === 'json') {
    content = JSON.stringify(data.map(function(r){ var o={}; headers.forEach(function(h,i){ o[h]=r[i]; }); return o; }), null, 2);
    mime = 'application/json'; ext = 'json';
  }
  var blob = new Blob([content], {type:mime});
  var link = document.createElement('a'); link.href = URL.createObjectURL(blob);
  link.download = datosCurrentFileName.replace(/\.[^.]+$/,'_export.' + ext); link.click(); URL.revokeObjectURL(link.href);
}

// ── Recent files ──
function addToRecentFiles(info, data) {
  datosRecentFiles = datosRecentFiles.filter(function(f){ return f.name !== info.name; });
  var entry = Object.assign({}, info);
  if (data && data.rows) { entry.headers = data.headers; entry.rows = data.rows.slice(0, 200); entry.totalRows = data.rows.length; }
  datosRecentFiles.unshift(entry);
  if (datosRecentFiles.length > 5) datosRecentFiles = datosRecentFiles.slice(0, 5);
  try { localStorage.setItem('datosRecentFiles', JSON.stringify(datosRecentFiles)); } catch(e){}
  renderRecentFiles();
}
function clearRecentFiles(skipConfirm) {
  // skipConfirm: el panel .datos ya confirmó inline en 2 pasos.
  if (!skipConfirm && !confirm('¿Eliminar todo el historial?')) return;
  var names = datosRecentFiles.map(function(f){ return f.name; });
  _borrarDatasetsCompletos(names);
  datosRecentFiles = [];
  try { localStorage.setItem('datosRecentFiles', '[]'); } catch(e){}
  renderRecentFiles();
}
// F3 — render al formato .rr del diseño (con sprite, sin emoji).
function renderRecentFiles() {
  hideDatasetPreviewForRender();
  var container = document.getElementById('listaRec');
  if (!container) return;
  if (!datosRecentFiles.length) {
    container.innerHTML = '<div class="vacio">Sin archivos recientes</div>';
    return;
  }
  var curName = (typeof datosCurrentFileName !== 'undefined') ? datosCurrentFileName : '';
  container.innerHTML = datosRecentFiles.map(function(file) {
    var t = String(file.type || '').toUpperCase();
    var icon = t === 'JSON' ? 'i-braces' : (t === 'XLSX' || t === 'XLS') ? 'i-table' : 'i-file';
    var kb = Math.max(1, Math.round((file.size || 0) / 1024));
    var filas = file.totalRows || (file.rows && file.rows.length) || 0;
    var act = curName && file.name === curName ? ' act' : '';
    return '<div class="rr' + act + '">' +
      '<div class="main" role="button" tabindex="0" data-load="' + escapeHtml(String(file.name)) + '">' +
        '<svg class="ic big"><use href="#' + icon + '"/></svg>' +
        '<div class="nm"><b title="' + escapeHtml(file.name) + '">' + escapeHtml(file.name) + '</b>' +
        '<i>' + kb + ' KB · ' + filas + ' filas</i></div>' +
        '<span class="tp tp-' + t.toLowerCase() + '">' + escapeHtml(t || '—') + '</span>' +
      '</div>' +
      '<div class="x" role="button" tabindex="0" aria-label="Quitar ' + escapeHtml(file.name) + ' de recientes" data-quitar="' + escapeHtml(String(file.name)) + '">' +
        '<svg class="ic sm"><use href="#i-x"/></svg>' +
      '</div>' +
    '</div>';
  }).join('');
}

// Elimina de la galería los gráficos del dataset borrado. Los gráficos sin
// metadatos de origen también se eliminan: no se pueden atribuir a otro dataset.
function _borrarGraficosDataset(names, removedSheets) {
  if (typeof _V === 'undefined' || !_V || !Array.isArray(_V.gallery)) return 0;
  var files = new Set(names);
  var sheets = new Set(removedSheets);
  var before = _V.gallery.length;
  _V.gallery = _V.gallery.filter(function(g) {
    if (!g) return false;
    var fileMatch = !!g.sourceFile && files.has(g.sourceFile);
    var sheetMatch = !!g.sourceSheetName && sheets.has(g.sourceSheetName);
    var orphan = !g.sourceFile && !g.sourceSheetName;
    return !(fileMatch || sheetMatch || orphan);
  });
  var removed = before - _V.gallery.length;
  if (!removed) return 0;
  if (Array.isArray(_V._selectedForReport)) {
    var kept = {};
    _V.gallery.forEach(function(g){ kept[g.id] = true; });
    _V._selectedForReport = _V._selectedForReport.filter(function(id){ return kept[id]; });
    if (!_V._selectedForReport.length) _V._selectedForReport = null;
  }
  if (typeof _V_saveGallery === 'function') _V_saveGallery();
  if (typeof vizRefreshGallery === 'function') vizRefreshGallery();
  return removed;
}

// Borra de Trabajo y Análisis los datasets indicados. Reportes y Firmas ya
// generados no se tocan: no se limpia __report_form_state ni __firma_*.
function _borrarDatasetsCompletos(names) {
  names = names || [];
  var bases = names.map(function(n){ return String(n || '').replace(/\.[^.]+$/, ''); });
  var eraActual = typeof datosCurrentFileName !== 'undefined' && names.indexOf(datosCurrentFileName) !== -1;
  var active = (typeof trabajoSheets !== 'undefined' && trabajoSheets) ? trabajoSheets[trabajoActiveSheetIndex] : null;
  var removedSheets = [];
  var borroActiva = false;
  var borroOrigen = false;

  if (typeof trabajoSheets !== 'undefined' && Array.isArray(trabajoSheets) && trabajoSheets.length > 0) {
    trabajoSheets = trabajoSheets.filter(function(sh) {
      var borrar = bases.some(function(base){ return _hojaNacidaDe(sh, base); });
      if (borrar) removedSheets.push(sh.name);
      return !borrar;
    });
    borroActiva = !!active && removedSheets.indexOf(active.name) !== -1;
    if (removedSheets.length > 0) {
      if (!trabajoSheets.length) {
        trabajoSheets = (typeof _defaultTrabajoSheets === 'function')
          ? _defaultTrabajoSheets()
          : [{ name:'Hoja1', headers:['Columna1','Columna2','Columna3','Columna4'], rows:Array.from({length:20}, function(){ return ['','','','']; }), locked:false }];
        trabajoActiveSheetIndex = 0;
      } else if (active && trabajoSheets.indexOf(active) !== -1) {
        trabajoActiveSheetIndex = trabajoSheets.indexOf(active);
      } else {
        trabajoActiveSheetIndex = Math.min(trabajoActiveSheetIndex, trabajoSheets.length - 1);
      }
      if (borroActiva) {
        trabajoActiveCell = { row: 0, col: 0 };
        if (typeof trabajoPage !== 'undefined') trabajoPage = 0;
      }
    }
  }

  var analysisName = (typeof analisisResultOrigin !== 'undefined' && analisisResultOrigin) ? analisisResultOrigin.name : null;
  borroOrigen = !!analysisName && removedSheets.indexOf(analysisName) !== -1;

  if (eraActual) {
    datosCurrentData = null;
    datosCurrentFileName = '';
    datosSourceType = 'none';
    datosFilters = [];
    datosFilteredRows = [];
    datosSortCol = -1;
    datosSortAsc = true;
    datosPage = 0;
  }

  var chartsRemoved = _borrarGraficosDataset(names, removedSheets);
  if (!removedSheets.length && !eraActual && !chartsRemoved) return removedSheets;

  if (typeof invalidarAnalisisPorCambioDeFoco === 'function' && (borroActiva || borroOrigen)) {
    invalidarAnalisisPorCambioDeFoco({ keepSelectedTest: false, notify: false });
  }
  if (typeof _invalidarVizActual === 'function') _invalidarVizActual();
  if (typeof _persistAllData === 'function') _persistAllData();
  if (typeof updateDatosUI === 'function') updateDatosUI();
  else if (typeof datosSyncPanel === 'function') datosSyncPanel();
  return removedSheets;
}

// F3 — quitar un reciente (nuevo; antes solo existía borrar todo).
function quitarReciente(name) {
  _borrarDatasetsCompletos([name]);
  datosRecentFiles = datosRecentFiles.filter(function(f){ return f.name !== name; });
  try { localStorage.setItem('datosRecentFiles', JSON.stringify(datosRecentFiles)); } catch(e){}
  renderRecentFiles();
}

function indiceReciente(name) {
  for (var i = 0; i < datosRecentFiles.length; i++) {
    if (datosRecentFiles[i].name === name) return i;
  }
  return -1;
}

var _tooltipEl = document.getElementById('datasetTooltipEl');
var _datasetPreviewSuppressUntil = 0;
function showDatasetPreview(event, index) {
  if (Date.now() < _datasetPreviewSuppressUntil) return;
  var file = datosRecentFiles[index];
  if (!file || !file.headers || !file.rows || !file.rows.length) return;
  var rows = file.rows.slice(0, 8);
  var th = file.headers.map(function(h){ return '<th>' + escapeHtml(String(h)) + '</th>'; }).join('');
  var tb = rows.map(function(r){ return '<tr>' + r.map(function(c){ var s=escapeHtml(String(c==null?'':c)); return '<td title="'+s+'">'+s+'</td>'; }).join('') + '</tr>'; }).join('');
  var total = file.totalRows || file.rows.length;
  _tooltipEl.innerHTML = '<div class="preview-tooltip-title">' + escapeHtml(file.name) + '</div>' +
    '<table class="preview-tooltip-table"><thead><tr>' + th + '</tr></thead><tbody>' + tb + '</tbody></table>' +
    '<div class="preview-tooltip-footer">' + (total > 8 ? 'Mostrando 8 de ' + total : total) + ' filas</div>';
  var rect = event.target.getBoundingClientRect();
  var left = rect.right + 10; var top = rect.top;
  if (left + 360 > window.innerWidth) left = rect.left - 360;
  if (top + 260 > window.innerHeight) top = window.innerHeight - 260;
  _tooltipEl.style.left = Math.max(10, left) + 'px'; _tooltipEl.style.top = Math.max(10, top) + 'px';
  _tooltipEl.classList.add('visible');
}
function hideDatasetPreview() { if (_tooltipEl) _tooltipEl.classList.remove('visible'); }
// Mismo patrón que el tooltip de columnas: al re-renderizar la página, el
// mouseout del elemento eliminado puede no llegar y el nuevo elemento bajo el
// mouse puede reabrir el tooltip. Se oculta y se ignora ese primer reingreso.
function hideDatasetPreviewForRender() {
  _datasetPreviewSuppressUntil = Date.now() + 250;
  hideDatasetPreview();
}

function loadRecentFile(index) {
  var file = datosRecentFiles[index];
  if (!file) return;
  if (file.headers && file.rows) {
    datosFilters = []; datosSortCol = -1; datosSortAsc = true; datosPage = 0;
    var norm = _normalizeDataset(file.headers, file.rows);
    datosCurrentData = { headers: norm.headers, rows: norm.rows, colTypes: detectColTypes(norm.headers, norm.rows) };
    datosCurrentFileName = file.name;
    updateDatosUI();
  } else {
    showToast('⚠️ Datos no disponibles en memoria. Vuelve a importar el archivo.');
  }
}

// Compara una hoja existente con los datos a enviar (headers + filas, como
// texto: datosCurrentData puede tener números y la hoja los guarda como string).
// Se ejecuta solo al pulsar "Trabajo"; mismo orden de coste que la copia.
function _sheetEqualsDatos(sheet, headers, rows) {
  if (!sheet || !sheet.headers || !sheet.rows) return false;
  if (sheet.headers.length !== headers.length || sheet.rows.length !== rows.length) return false;
  for (var c = 0; c < headers.length; c++) {
    if (String(sheet.headers[c]) !== String(headers[c])) return false;
  }
  for (var r = 0; r < rows.length; r++) {
    var sr = sheet.rows[r] || [], dr = rows[r] || [];
    for (var j = 0; j < headers.length; j++) {
      if (String(sr[j] == null ? '' : sr[j]) !== String(dr[j] == null ? '' : dr[j])) return false;
    }
  }
  return true;
}

// Nombre libre para no pisar ni reutilizar una hoja con datos de otra carga.
function _nombreHojaLibre(base) {
  var used = {};
  for (var i = 0; i < trabajoSheets.length; i++) used[trabajoSheets[i].name] = true;
  if (!used[base]) return base;
  var n = 2;
  while (used[base + ' (' + n + ')']) n++;
  return base + ' (' + n + ')';
}

// Límite de datasets importados en Hoja de Trabajo. Las hojas manuales y
// Hoja1 no cuentan; el presupuesto se mide como bytes UTF-16 del JSON que se
// guarda en localStorage (deja margen bajo la cuota típica de ~5 MB).
var MAX_DATASET_SHEETS = 10;
var MAX_DATASET_STORAGE_BYTES = 4 * 1024 * 1024;

function _datasetSheetsCount() {
  var n = 0;
  for (var i = 0; i < trabajoSheets.length; i++) {
    if (trabajoSheets[i] && trabajoSheets[i].sourceName) n++;
  }
  return n;
}

function _trabajoSheetsBytes() {
  try { return JSON.stringify(trabajoSheets).length * 2; } catch (e) { return 0; }
}

// FIFO: elimina la dataset importada más antigua, nunca la hoja activa.
function _evictOldestDatasetSheet() {
  var active = trabajoSheets[trabajoActiveSheetIndex];
  for (var i = 0; i < trabajoSheets.length; i++) {
    var sh = trabajoSheets[i];
    if (sh && sh.sourceName && sh !== active) {
      trabajoSheets.splice(i, 1);
      if (i < trabajoActiveSheetIndex) trabajoActiveSheetIndex--;
      return sh;
    }
  }
  return null;
}

function _trimDatasetSheets() {
  var removed = [];
  while (_datasetSheetsCount() > MAX_DATASET_SHEETS) {
    var r = _evictOldestDatasetSheet();
    if (!r) break;
    removed.push(r.name);
  }
  while (_trabajoSheetsBytes() > MAX_DATASET_STORAGE_BYTES) {
    var r2 = _evictOldestDatasetSheet();
    if (!r2) break;
    removed.push(r2.name);
  }
  return { removed: removed, bytes: _trabajoSheetsBytes(), over: _trabajoSheetsBytes() > MAX_DATASET_STORAGE_BYTES };
}

// ¿La hoja nació de un envío de este dataset? Acepta "base" y "base (2)",
// "base (3)"… para que un segundo envío idéntico reutilice la hoja y no
// siga creando sufijos.
function _hojaNacidaDe(sheet, base) {
  if (!sheet || !sheet.name) return false;
  if (sheet.sourceName) return sheet.sourceName === base;
  var n = String(sheet.name);
  if (n === base) return true;
  return n.indexOf(base + ' (') === 0 && /\(\d+\)$/.test(n);
}

function sendToTrabajo() {
  if (!datosCurrentData) { showToast('⚠️ No hay datos para enviar. Importa un archivo primero.'); return; }
  var name = datosCurrentFileName.replace(/\.[^.]+$/, '');
  var rowsToSend = datosFilteredRows.length && datosFilteredRows.length < datosCurrentData.rows.length ? datosFilteredRows : datosCurrentData.rows;
  var _hojaPrevia = (typeof getCurrentSheet === 'function') ? getCurrentSheet() : null;
  var _focoPrevio = (typeof _analisisFocusSnapshot === 'function') ? _analisisFocusSnapshot(_hojaPrevia) : null;
  // Si ya existe una hoja de este dataset y contiene EXACTAMENTE estos datos,
  // solo se navega (evita duplicados). Si el contenido cambió (p. ej. se
  // volvió a cargar el mismo archivo con datos nuevos) se crea una hoja con
  // sufijo: antes se reutilizaba la vieja y parecía que "no enviaba".
  for (var i = 0; i < trabajoSheets.length; i++) {
    if (_hojaNacidaDe(trabajoSheets[i], name) && _sheetEqualsDatos(trabajoSheets[i], datosCurrentData.headers, rowsToSend)) {
      trabajoActiveSheetIndex = i;
      trabajoActiveCell = {row:0,col:0};
      trabajoPage = 0;
      // Misma hoja y mismos datos: el análisis sigue siendo válido. Si el
      // foco pasa a otra hoja, se descarta para no contaminar el reporte.
      if (!_focoPrevio || _focoPrevio.name !== trabajoSheets[i].name) {
        if (typeof invalidarAnalisisPorCambioDeFoco === 'function') invalidarAnalisisPorCambioDeFoco();
      }
      loadPage('trabajo');
      return;
    }
  }
  var newSheet = {
    name: _nombreHojaLibre(name),
    sourceName: name,
    headers: datosCurrentData.headers.slice(),
    rows: rowsToSend.map(function(r){ return r.map(function(v){ return String(v==null?'':v); }); }),
    locked: true
  };
  trabajoSheets.push(newSheet);
  trabajoActiveSheetIndex = trabajoSheets.length - 1;
  trabajoActiveCell = {row:0,col:0};
  trabajoPage = 0;
  if (typeof invalidarAnalisisPorCambioDeFoco === 'function') invalidarAnalisisPorCambioDeFoco();
  var _trim = _trimDatasetSheets();
  if (_trim.removed.length) {
    showToast('⚠️ Se eliminó ' + (_trim.removed.length === 1 ? 'la hoja "' + _trim.removed[0] + '"' : _trim.removed.length + ' hojas antiguas') + ' para liberar espacio.', true);
  }
  if (_trim.over) {
    showToast('⚠️ Las hojas superan el límite de 4 MB; puede que no se restauren al recargar.', true);
  }
  _persistAllData();
  // _persistAllData puede descartar hojas al quedarse sin cuota. Si la recién
  // enviada fue la descartada, se conserva en memoria para no perder el envío
  // (solo no se restaurará al recargar; se avisa al usuario).
  if (trabajoSheets.indexOf(newSheet) === -1) {
    trabajoSheets.push(newSheet);
    trabajoActiveSheetIndex = trabajoSheets.length - 1;
    showToast('⚠️ Dataset grande: se envió a Hoja de Trabajo, pero no cabe en el almacenamiento del navegador (no se restaurará al recargar).', true);
  }
  loadPage('trabajo');
}

