// ════════════════════════════════════════════════════════════════
// GLOBAL STATE
// ════════════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════
// indexx-globals.js — Global state variables
// ════════════════════════════════════════════════════════════════

var trabajoSheets = [{
  name: 'Hoja1',
  headers: ['Columna1','Columna2','Columna3','Columna4'],
  rows: Array.from({length:20}, function(){ return ['','','','']; }),
  locked: false
}];
var trabajoActiveSheetIndex = 0;
var trabajoActiveCell = { row: 0, col: 0 };
var trabajoSelectionRange = null; // {r1,c1,r2,c2}
var trabajoImportedData = null;
var trabajoKeydownHandler = null;
var trabajoFreezeFirstCol = false;
var trabajoConditionalFormat = false;
// Undo/redo stacks — store deep snapshots of sheet rows+headers
var undoStack = [];
var trabajoPage = 0;
var trabajoPageSize = 200;
var redoStack = [];
var MAX_UNDO = 30;
// OPT-3: límite de undo adaptativo al tamaño del dataset. Cada snapshot es una
// copia profunda completa; con 19K+ filas, 30 niveles = cientos de MB en RAM.
// Datasets pequeños mantienen 30 niveles idéntico a antes.
function _undoLimitForCells(cellCount) {
  if (cellCount > 200000) return 8;
  if (cellCount > 50000) return 15;
  return MAX_UNDO;
}

var datosCurrentData = null;
var datosCurrentFileName = '';
var datosSourceType = 'none'; // 'none' | 'file' | 'paste' | 'manual'
var datosRecentFiles = [];
var datasetTooltip = null;
var currentPage = 'trabajo';
var _auditoriaInited = false;
var _usuariosInited = false;

function _storageScope() {
  // StorageScope puede no existir en contextos de test: fallback a localStorage directo.
  if (typeof StorageScope !== 'undefined' && StorageScope) return StorageScope;
  return {
    sGet: function(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    sSet: function(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    sRemove: function(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
}

// Invariante del dataset: toda fila tiene exactamente headers.length celdas.
// Se aplica en los puntos de entrada (pegar/importar/reciente/restaurar) para
// que ningún consumidor (tabla, análisis, export) vea filas desparejas.
// Reglas: ancho = máx(encabezado, fila más ancha) → si una fila trae más
// celdas que el encabezado se agregan columnas "Col N" (no se pierden datos);
// filas cortas se rellenan con ''; solo se descartan filas totalmente vacías.
function _normalizeDataset(headers, rows) {
  var h = (headers || []).slice();
  var r = (rows || []).map(function(row) { return row == null ? [] : row.slice(); });
  r = r.filter(function(row) { return row.some(function(c) { return c != null && String(c).trim() !== ''; }); });
  var width = h.length;
  for (var i = 0; i < r.length; i++) { if (r[i].length > width) width = r[i].length; }
  while (h.length < width) h.push('Col' + (h.length + 1));
  for (var j = 0; j < r.length; j++) { while (r[j].length < width) r[j].push(''); }
  return { headers: h, rows: r };
}

function _persistAllData() {
  var quotaStep = 0;
  var maxSteps = 4;
  var SS = _storageScope();
  while (quotaStep < maxSteps) {
    try {
      // StorageScope.sSet devuelve false cuando localStorage lanza quota;
      // sin este chequeo el fallback progresivo nunca se activaba.
      var sheetsSaved = SS.sSet('sigmaPro_trabajoSheets', JSON.stringify(trabajoSheets));
      if (sheetsSaved === false) {
        var quotaErr = new Error('QuotaExceededError');
        quotaErr.name = 'QuotaExceededError';
        throw quotaErr;
      }
      SS.sSet('sigmaPro_trabajoLimits', JSON.stringify({ limits: trabajoLimits, mode: trabajoLimitsMode }));
      var _active = trabajoSheets[trabajoActiveSheetIndex];
      SS.sSet('sigmaPro_activeSheet', JSON.stringify(_active ? _active.name : ''));
      // FIX: Remover datosCurrentData de localStorage para evitar duplicación con 19K+ filas
      // datosCurrentData ya está incluido en trabajoSheets, guardarla por separado era redundante
      // y causaba QuotaExceededError en datasets grandes (19K+ rows)
      if (datosCurrentData) {
        if (quotaStep < 2) {
          SS.sSet('sigmaPro_datosSourceType', JSON.stringify(datosSourceType));
          // ELIMINADO: localStorage.setItem('sigmaPro_datosCurrentData', ...) — redundante
        }
      }
      // OPT-2: la galería se auto-persiste en cada mutación (vizSaveToGallery,
      // vizDelGallery, _V_batchGenerate, _V_loadGallery). Reescribirla aquí en
      // cada edición de celda duplicaba I/O (JSON con thumbs base64). Desacoplado.
      updateAnalisisDatasetBadge();
      return;
    } catch(e) {
      if (e.name !== 'QuotaExceededError') {
        console.warn('[Persist] Error saving data:', e);
        return;
      }
      quotaStep++;
      if (quotaStep === 1) {
        if (typeof _V !== 'undefined' && _V.gallery) _V.gallery.forEach(function(g) { delete g.thumb; });
      } else if (quotaStep === 2) {
        SS.sRemove('sigmaPro_datosCurrentData');
        SS.sRemove('sigmaPro_datosSourceType');
      } else if (quotaStep === 3) {
        var removed = (typeof _evictOldestDatasetSheet === 'function') ? _evictOldestDatasetSheet() : null;
        if (removed) {
          showToast('⚠️ Cuota de almacenamiento excedida. Se eliminó el dataset más antiguo "' + removed.name + '" para liberar espacio.', true);
        }
      }
    }
  }
  showToast('⚠️ No se pudo guardar: el almacenamiento local está lleno. Exporta tus datos para no perderlos.', true);
}

function _restoreAllData() {
  try {
    var SS = _storageScope();
    var ts = SS.sGet('sigmaPro_trabajoSheets');
    if (ts) {
      var parsed = JSON.parse(ts);
      if (Array.isArray(parsed) && parsed.length > 0) {
        trabajoSheets = parsed.map(function(sh) {
          if (!sh || !Array.isArray(sh.headers)) return sh;
          var n = _normalizeDataset(sh.headers, sh.rows);
          sh.headers = n.headers;
          sh.rows = n.rows;
          return sh;
        });
      }
    }
    var tl = SS.sGet('sigmaPro_trabajoLimits');
    if (tl) {
      var parsedTL = JSON.parse(tl);
      trabajoLimits = parsedTL.limits || null;
      trabajoLimitsMode = parsedTL.mode || 'global';
    }
    var as = SS.sGet('sigmaPro_activeSheet');
    if (as) {
      var activeName = JSON.parse(as);
      for (var ai = 0; ai < trabajoSheets.length; ai++) {
        if (trabajoSheets[ai].name === activeName) { trabajoActiveSheetIndex = ai; break; }
      }
    }
    var dst = SS.sGet('sigmaPro_datosSourceType');
    if(dst) datosSourceType = JSON.parse(dst);
    // FIX: Remover lectura de sigmaPro_datosCurrentData — ya no se guarda (eliminado para evitar QuotaExceededError)
    // datosCurrentData ahora se restaura desde trabajoSheets si es necesario
    // var dcd = localStorage.getItem('sigmaPro_datosCurrentData');
    // if (dcd) { ... }
  } catch(e) {
    console.warn('[Persist] Error restoring data:', e);
  }
}
// Resetea la memoria de hojas al estado inicial (logout / cambio de cuenta).
// NO escribe a storage: el espacio del usuario ya se persistió por autoguardado.
function _defaultTrabajoSheets() {
  return [{
    name: 'Hoja1',
    headers: ['Columna1','Columna2','Columna3','Columna4'],
    rows: Array.from({length:20}, function(){ return ['','','','']; }),
    locked: false
  }];
}
function resetTrabajoMemoryToDefault() {
  trabajoSheets = _defaultTrabajoSheets();
  trabajoActiveSheetIndex = 0;
  trabajoActiveCell = { row: 0, col: 0 };
  trabajoSelectionRange = null;
  trabajoImportedData = null;
  trabajoLimits = null;
  trabajoLimitsMode = 'global';
  trabajoFreezeFirstCol = false;
  trabajoConditionalFormat = false;
  trabajoPage = 0;
  undoStack = [];
  redoStack = [];
  datosCurrentData = null;
  datosCurrentFileName = '';
  datosSourceType = 'none';
  // El dataset de origen desaparece: el análisis pendiente ya no es válido.
  analisisSelectedTest = null;
  analisisLastResult = null;
  analisisResultContent = null;
  analisisResultOrigin = null;
  if (typeof StateManager !== 'undefined' && StateManager.setUltimosResultados) {
    StateManager.setUltimosResultados(null);
  }
  datosRecentFiles = [];
}
// Analysis page state - dynamic tests
var analisisSelectedCategory = 'descriptiva';
var analisisSelectedTest = null;
var analisisLastResult = null;
var analisisResultContent = null;
var analisisResultOrigin = null; // {name, rows, cols, headers} de la hoja que originó el resultado

// Column analysis config (used by getNumericColumns, ejecutarAnalisis)
var columnAnalysisConfig = {
    threshold: 0.5,
    forceInclude: false,
    imputeMissing: false,
    imputeMethod: 'media',
    excludeColumns: []
};

function _saveColumnAnalysisConfig() {
    try {
        localStorage.setItem('sigma_columnAnalysisConfig', JSON.stringify(columnAnalysisConfig));
    } catch(e) { console.warn('[Persist] Error saving columnAnalysisConfig:', e); }
}
function _loadColumnAnalysisConfig() {
    try {
        var saved = localStorage.getItem('sigma_columnAnalysisConfig');
        if (saved) {
            var parsed = JSON.parse(saved);
            Object.assign(columnAnalysisConfig, parsed);
        }
    } catch(e) { console.warn('[Persist] Error loading columnAnalysisConfig:', e); }
}
_loadColumnAnalysisConfig();
// Datos table state
var datosPage = 0;
var datosPageSize = 50;
var datosSortCol = -1;
var datosSortAsc = true;
var datosFilters = []; // [{col, op, val}]
var datosFilteredRows = [];

// Límites (especificaciones) para tests de capacidad
var trabajoLimits = null;
var trabajoLimitsMode = 'global';
var acCurrentCell = null;
var acItems = [];
var acIndex = -1;

