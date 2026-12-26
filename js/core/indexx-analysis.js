// ════════════════════════════════════════════════════════════════
// indexx-analysis.js — Analysis page: test selection, card system,
//                      stat execution, _initIndexxApp, escapeHtml
// ════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
// ANALYSIS PAGE - DYNAMIC TESTS
// ════════════════════════════════════════════════════════════════

// Escapa un valor para un literal JS dentro de un atributo HTML con comillas
// dobles: primero la cadena JS (\\ y ') y luego el atributo (& " < >).
// No usa escapeHtml (basado en DOM) porque no escapa comillas en atributos.
function _jsAttr(value) {
    return String(value == null ? '' : value)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Valor seguro para un atributo HTML con comillas dobles (title, etc.).
function _attr(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function updateAnalisisLastResult(result) {
  analisisLastResult = result;
  var testEl = document.getElementById('analisisLastTest');
  var pValEl = document.getElementById('analisisLastPVal');
  var decEl = document.getElementById('analisisLastDecision');
  var alphaEl = document.getElementById('analisisLastAlpha');
  if (testEl) testEl.textContent = result.testName || '—';
  if (pValEl) pValEl.textContent = formatPValue(result.pValue);
  if (alphaEl) alphaEl.textContent = result.alfa != null ? String(result.alfa) : '—';
  if (decEl) {
    var decision = result.significativo === true ? 'Rechazar H₀'
      : (result.significativo === false ? 'No rechazar H₀' : '—');
    decEl.textContent = decision;
    decEl.style.color = result.significativo === true ? 'var(--accent)' : 'var(--text-faint)';
  }
}

// ── Helpers para cards de estadísticos ──
function getSidebarSelectedTests() {
  var tests = [];
  document.querySelectorAll('.child-check:checked').forEach(function(chk) {
    if (chk.dataset.nombre) tests.push(chk.dataset.nombre);
  });
  return tests;
}

function syncActiveStatsFromDOM() {
  var names = [];
  document.querySelectorAll('.child-check:checked').forEach(function(chk) {
    if (chk.dataset.nombre) names.push(chk.dataset.nombre);
  });
  if (typeof StateManager !== 'undefined' && StateManager.setActiveStats) {
    StateManager.setActiveStats(names);
  }
  try { localStorage.setItem('sigmaPro_selectedStats', JSON.stringify(names)); } catch(e) {}
}

function getSectionDisplayName(key) {
  var names = {
    descriptiva: '📊 Descriptiva', hipotesis: '⚖️ Hipótesis',
    correlacion: '🔗 Correlación', regresion: '📈 Regresión',
    tendencia: '📈 Tendencia', noParametricos: '📉 No Paramétricos', multivariado: '📦 Multivariado',
    extras: '✨ Extras', especificacion: '📐 Especificación', calidad: '⚙️ Calidad'
  };
  return names[key] || key;
}

function buildStatCardsHTML(testNames) {
  var cardsHtml = testNames.map(function(nombre) {
    var cfg = getEstadisticoConfig(nombre);
    if (!cfg) return '';
    var icono = cfg.icono || '📊';
    var meta = typeof getStatMetaConfig === 'function' ? (getStatMetaConfig()[nombre] || {}) : {};
    var formula = meta.formula || cfg.formula || '—';
    var desc = cfg.desc || '—';
    var sectionName = getSectionDisplayName(cfg.seccion || '');
    var inputs = cfg.inputs || {};
    var supuestos = meta.supuestos || cfg.supuestos || [];
    var ref = meta.referencia || cfg.referencia || null;

    var refStr = '—';
    if (ref) {
      var r = Array.isArray(ref) ? ref[0] : ref;
      var autor = r.autores || '';
      if (autor.length > 40) autor = autor.split(',')[0] + ' et al.';
      refStr = autor + (r.anio ? ' (' + r.anio + ')' : '');
    }

    var supHtml = supuestos.length > 0
      ? '<div style="margin-top:6px;padding-top:6px;border-top:1px solid var(--border)"><div class="sc-label">Supuestos</div>' +
        supuestos.map(function(s) { return '<div class="sc-item">· ' + escapeHtml(s) + '</div>'; }).join('') + '</div>'
      : '';

    var configBtnHtml = '';
    if (HYPOTHESIS_SET.has(nombre) || PARAM_CONFIG_SET.has(nombre)) {
      var _hasCfg = (HYPOTHESIS_SET.has(nombre) && StateManager.getHypothesisConfig(nombre)) ||
                    (PARAM_CONFIG_SET.has(nombre) && StateManager.getParamConfig(nombre));
      var _cfgCls = _hasCfg ? 'sc-config-saved' : 'sc-config-pending';
      configBtnHtml = '<span class="sc-config ' + _cfgCls + '" onclick="reopenStatConfig(\'' + _jsAttr(nombre) + '\')" title="Configurar ' + _attr(nombre) + '">⚙</span>';
    }

    return '<div class="stat-card">' +
      '<div class="sc-header">' +
        '<span class="sc-icon">' + icono + '</span>' +
        '<div class="sc-title-group">' +
          '<div class="sc-title">' + escapeHtml(nombre) + '</div>' +
          '<div class="sc-section">' + escapeHtml(sectionName) + '</div>' +
        '</div>' +
        '<span class="sc-run" onclick="runSingleStat(\'' + _jsAttr(nombre) + '\')" title="Ejecutar ' + _attr(nombre) + '">▶</span>' +
        configBtnHtml +
        '<span class="sc-close" onclick="deselectStatCard(\'' + _jsAttr(nombre) + '\')" title="Deseleccionar ' + _attr(nombre) + '">✕</span>' +
      '</div>' +
      '<div class="sc-formula">' + escapeHtml(formula) + '</div>' +
      '<div class="sc-desc">' + escapeHtml(desc) + '</div>' +
      '<div class="sc-meta">' +
        '<span>🎯 <strong>Inputs:</strong> ' + escapeHtml(inputs.tipo || '—') + '</span>' +
        '<span>👥 <strong>Grupos:</strong> ' + (inputs.grupos || '—') + '</span>' +
        '<span>📏 <strong>Mín:</strong> ' + cfg.minMuestra + '</span>' +
      '</div>' +
      supHtml +
      '<div class="sc-ref">📖 ' + escapeHtml(refStr) + '</div>' +
    '</div>';
  }).join('');

  return '<div class="page-body">' +
    '<div class="anl-sticky-bar" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
      '<span style="font-size:14px;font-weight:600;color:var(--text-primary)">📋 Tests seleccionados</span>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<span style="font-size:11px;color:var(--text-faint)">' + testNames.length + ' tests</span>' +
        '<button class="sc-run-all" onclick="runBatchAnalysis()">▶ Ejecutar seleccionados</button>' +
      '</div>' +
    '</div>' +
    '<div class="stat-cards-grid">' + cardsHtml + '</div>' +
  '</div>';
}

function toggleAcordeon(btn) {
  var item = btn.closest('.acordeon-item');
  if (item) item.classList.toggle('abierto');
}

function deselectStatCard(nombre) {
  var chk = document.querySelector('.child-check[data-nombre="' + nombre.replace(/"/g, '&quot;') + '"]');
  if (!chk) return;
  var seccionKey = chk.dataset.seccion;
  chk.checked = false;
  updateParentCheck(seccionKey);
  updateBadge(seccionKey);
  if (analisisSelectedTest === nombre) analisisSelectedTest = null;
  if (currentPage === 'analisis') {
    leftPaneBody.innerHTML = leftPanels.analisis();
    rightPaneBody.innerHTML = rightPanels.analisis();
    updateColumnAnalysisSummary();
  }
}

function getDataForEjecutarAnalisis() {
  var sheet = getCurrentSheet();
  if (!sheet || !sheet.rows || sheet.rows.length === 0) return null;
  var mapped = sheet.rows.map(function(row) {
    var obj = {};
    sheet.headers.forEach(function(h, i) { obj[h] = row[i]; });
    return obj;
  });
  return { headers: sheet.headers, data: mapped, rowCount: mapped.length };
}

function _numeroAnalisis(v) {
  if (typeof StatsUtils !== 'undefined' && StatsUtils.parseNumeric) return StatsUtils.parseNumeric(v);
  var n = parseFloat(v);
  return isNaN(n) ? null : n;
}

function formatPValue(p) {
  if (p == null || !isFinite(p)) return '—';
  if (p < 0.0001) return '<0.0001';
  return Number(p).toFixed(4);
}

function _analysisAlpha(nombre, saved) {
  var a = saved && saved.nivelAlfa != null ? parseFloat(saved.nivelAlfa) : NaN;
  if (!isFinite(a) || a <= 0 || a >= 1) {
    a = (typeof getNivelAlfa === 'function') ? parseFloat(getNivelAlfa(nombre)) : 0.05;
  }
  return isFinite(a) && a > 0 && a < 1 ? a : 0.05;
}

function _numericColsForAnalysis(data) {
  if (typeof StatsUtils !== 'undefined' && StatsUtils.numericColumnsForAnalysis) {
    return StatsUtils.numericColumnsForAnalysis(data, (typeof columnAnalysisConfig !== 'undefined' ? columnAnalysisConfig : {}));
  }
  var numericCols = [];
  for (var j = 0; j < data.headers.length; j++) {
    var numCount = 0, total = 0;
    for (var i = 0; i < Math.min(data.data.length, 20); i++) {
      var val = data.data[i][data.headers[j]];
      if (val !== '' && val != null) {
        total++;
        if (_numeroAnalisis(val) !== null) numCount++;
      }
    }
    if (total > 0 && numCount / total >= 0.8) numericCols.push(data.headers[j]);
  }
  return numericCols;
}

function _detectColTypes(headers, data) {
  var numCols = _numericColsForAnalysis({ headers: headers, data: data });
  var numSet = new Set(numCols);
  var catCols = headers.filter(function(h) { return !numSet.has(h); });
  return { catCols: catCols, numCols: numCols };
}

// ¿Cumple el dataset activo los requisitos del estadístico? (mín./máx. de
// observaciones y tipo de columnas). Si no, el test no se carga ni se ejecuta.
function _requisitosEstadistico(nombre, data) {
  var cfg = getEstadisticoConfig(nombre);
  if (!cfg) return { ok: false, motivo: 'estadístico desconocido', maxN: 0 };
  data = data || getDataForEjecutarAnalisis();
  if (!data) return { ok: true, maxN: 0 };
  var rows = data.data || [];
  var nRows = data.rowCount || rows.length;
  var tipos = _detectColTypes(data.headers || [], rows);
  var numCols = tipos.numCols, catCols = tipos.catCols;
  var maxN = 0;
  numCols.forEach(function(col) {
    var n = 0;
    rows.forEach(function(row) { if (_numeroAnalisis(row[col]) !== null) n++; });
    if (n > maxN) maxN = n;
  });
  var t = cfg.inputs && cfg.inputs.tipo;
  var needCat = 0, needNum = 0;
  if (t === 'tabla-contingencia') { needCat = 2; }
  else if (t === 'una-columna-dos-factores') { needCat = 2; needNum = 1; }
  else if (t === 'una-columna-grupo' || t === 'dos-grupos' || t === 'bloques-k-condiciones') { needCat = 1; needNum = 1; }
  else if (t === 'dos-columnas') {
    if (cfg.seccion === 'calidad') needCat = 1;
    else if (cfg.seccion === 'hipotesis') { needCat = 1; needNum = 1; }
    else needNum = 2;
  }
  else if (t === 'dos-columnas-mas-grado' || t === 'dos-columnas-mas-umbral' || t === 'dos-columnas-pareadas') { needNum = 2; }
  else if (t === 'multiples-columnas-mas-grupo') { needCat = 1; needNum = 2; }
  else if (t === 'multiples-columnas-mas-grupo-anidado') { needCat = 1; needNum = 1; }
  else if (t === 'multiples-columnas') { needNum = cfg.multiCol ? 1 : 2; }
  else if (t === 'tiempo-evento-grupo') { needNum = 1; }
  else if (t === 'una-columna' || t === 'una-columna-mas-valor' || t === 'una-columna-mas-estimador' || t === 'una-columna-temporal' || t === 'una-o-multiples-columnas-mas-prior') { needNum = 1; }
  if (t !== 'parametros') {
    var nValidos = needNum > 0 ? maxN : nRows;
    if (cfg.minMuestra != null && nValidos < cfg.minMuestra) {
      return { ok: false, maxN: maxN, motivo: 'requiere al menos ' + cfg.minMuestra + ' observaciones (hay ' + nValidos + ')' };
    }
    if (cfg.maxMuestra != null && nValidos > cfg.maxMuestra) {
      return { ok: false, maxN: maxN, motivo: 'requiere como máximo ' + cfg.maxMuestra + ' observaciones (el dataset tiene ' + nValidos + ')' };
    }
  }
  if (needNum && numCols.length < needNum) {
    return { ok: false, maxN: maxN, motivo: 'requiere al menos ' + needNum + ' columna' + (needNum > 1 ? 's' : '') + ' numérica' + (needNum > 1 ? 's' : '') + ' (hay ' + numCols.length + ')' };
  }
  if (needCat && catCols.length < needCat) {
    return { ok: false, maxN: maxN, motivo: 'requiere al menos ' + needCat + ' columna' + (needCat > 1 ? 's' : '') + ' categórica' + (needCat > 1 ? 's' : '') + ' (hay ' + catCols.length + ')' };
  }
  return { ok: true, maxN: maxN };
}

// Desmarca los tests seleccionados que no aplican al dataset actual.
function _validarSeleccionActual(showMsg) {
  var data = getDataForEjecutarAnalisis();
  var omitidos = [];
  if (!data) return omitidos;
  var secciones = {};
  document.querySelectorAll('.child-check:checked').forEach(function(chk) {
    var nombre = chk.dataset.nombre;
    var req = _requisitosEstadistico(nombre, data);
    if (req.ok) return;
    chk.checked = false;
    if (chk.dataset.seccion) secciones[chk.dataset.seccion] = true;
    omitidos.push(nombre + ' (' + req.motivo + ')');
  });
  Object.keys(secciones).forEach(function(sec) { updateParentCheck(sec); updateBadge(sec); });
  if (omitidos.length) syncActiveStatsFromDOM();
  if (omitidos.length && showMsg) {
    showToast('⚠️ No se cargó: ' + omitidos.join('; '), true);
  }
  return omitidos;
}

function _missingValues(data) {
  var n = 0;
  data.data.forEach(function(row) {
    data.headers.forEach(function(h) {
      var v = row[h];
      if (v === '' || v == null) n++;
    });
  });
  return n;
}

function _cfgDataCheckHTML(data, tipos, cfg) {
  var n = data.rowCount || data.data.length;
  var missing = _missingValues(data);
  var min = cfg && cfg.minMuestra != null ? cfg.minMuestra : null;
  var max = cfg && cfg.maxMuestra != null ? cfg.maxMuestra : null;
  var bad = (min != null && n < min) || (max != null && n > max);
  return '<div class="cfg-data-check' + (bad ? ' is-bad' : '') + '">' +
    '<span><b>' + n + '</b> filas</span>' +
    '<span><b>' + tipos.numCols.length + '</b> numéricas</span>' +
    '<span><b>' + tipos.catCols.length + '</b> categóricas</span>' +
    '<span><b>' + missing + '</b> faltantes</span>' +
    (min != null ? '<span>mín. <b>' + min + '</b></span>' : '') +
    (max != null ? '<span>máx. <b>' + max + '</b></span>' : '') +
    '</div>';
}

function _mostrarModalConfigTest(nombre, callback, existingConfig) {
  var cfg = getEstadisticoConfig(nombre);
  if (!cfg || !HYPOTHESIS_SET.has(nombre)) { callback(); return; }
  var data = getDataForEjecutarAnalisis();
  if (!data) { callback(); return; }
  var tipos = _detectColTypes(data.headers, data.data);
  var t = cfg.inputs && cfg.inputs.tipo;
  var esPareto = t === 'dos-columnas' && cfg.seccion === 'calidad';
  if (tipos.numCols.length === 0 && !esPareto) { showToast('⚠️ No hay columnas numéricas disponibles'); callback(); return; }
  var necesitaCat = t === 'tabla-contingencia' || t === 'dos-columnas' || t === 'dos-grupos' || t === 'una-columna-grupo' || t === 'bloques-k-condiciones' || t === 'una-columna-dos-factores';
  var necesitaDosNumericas = false;
  var necesitaDosCat = t === 'tabla-contingencia' || t === 'una-columna-dos-factores';
  var modalTipo = 'single-num';
  if (t === 'una-columna-mas-valor') {
    modalTipo = 'ttest-una';
  } else if (t === 'una-columna-mas-estimador') {
    modalTipo = 'bootstrap';
  } else if (t === 'dos-columnas' && cfg.seccion === 'correlacion') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    modalTipo = 'xy';
  } else if (t === 'dos-columnas' && cfg.seccion === 'calidad') {
    necesitaCat = true;
    necesitaDosNumericas = false;
    modalTipo = 'categoria-conteo';
  } else if (t === 'dos-columnas' && cfg.seccion === 'regresion') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    if (nombre === 'RMSE' || nombre === 'MAE' || nombre === 'R\u00B2 (Coef. Determinaci\u00F3n)') {
      modalTipo = 'obspred';
    } else {
      modalTipo = 'xy';
    }
  } else if (t === 'dos-columnas' && cfg.seccion === 'especificacion') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    modalTipo = 'xy';
  } else if (t === 'dos-columnas-mas-grado') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    modalTipo = 'xy-grado';
  } else if (t === 'multiples-columnas') {
    necesitaCat = false;
    necesitaDosNumericas = false;
    modalTipo = 'y-multi-x';
  } else if (t === 'dos-columnas-pareadas') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    modalTipo = 'dos-cols-pareadas';
  } else if (t === 'dos-columnas-mas-umbral') {
    necesitaCat = false;
    necesitaDosNumericas = true;
    modalTipo = 'xy-umbral';
  } else if (t === 'multiples-columnas-mas-grupo') {
    necesitaCat = true;
    necesitaDosNumericas = false;
    modalTipo = 'y-multi-x-grupo';
  } else if (t === 'una-columna-temporal') {
    necesitaCat = false;
    necesitaDosNumericas = false;
    modalTipo = 'single-num-periodo';
  } else if (t === 'tiempo-evento-grupo') {
    necesitaCat = false;
    necesitaDosNumericas = false;
    modalTipo = 'supervivencia';
  } else if (t === 'multiples-columnas-mas-grupo-anidado') {
    necesitaCat = true;
    necesitaDosNumericas = false;
    modalTipo = 'y-grupo';
  } else if (t === 'una-o-multiples-columnas-mas-prior') {
    necesitaCat = false;
    necesitaDosNumericas = false;
    modalTipo = 'bayesiano';
  }
  if (necesitaCat && tipos.catCols.length === 0) { showToast('⚠️ No hay columnas categóricas disponibles'); callback(); return; }
  if (necesitaDosCat && tipos.catCols.length < 2) { showToast('⚠️ Se necesitan al menos 2 columnas categóricas'); callback(); return; }
  if (necesitaDosNumericas && tipos.numCols.length < 2) { showToast('⚠️ Se necesitan al menos 2 columnas numéricas'); callback(); return; }
  if ((modalTipo === 'y-multi-x' || modalTipo === 'y-multi-x-grupo') && tipos.numCols.length < 2) { showToast('⚠️ Se necesitan al menos 2 columnas numéricas'); callback(); return; }
  var optsN = tipos.numCols.map(function(c) { return '<option value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</option>'; }).join('');
  var optsC = tipos.catCols.length ? tipos.catCols.map(function(c) { return '<option value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</option>'; }).join('') : '';
  // FEAT: modal-informativo — helper texts for each field type
  var hlp = {
    colObs: 'Valores reales observados en tus datos',
    colPred: 'Valores estimados o predichos por el modelo',
    colX: 'Variable independiente o predictora',
    colY: 'Variable dependiente o de respuesta',
    grado: 'Grado del polinomio (2=cuadrático, 3=cúbico, etc.)',
    col1: 'Primera columna del par (ej: pre-tratamiento)',
    col2: 'Segunda columna del par (ej: post-tratamiento)',
    delta: 'Diferencia máxima considerada irrelevante (límite de equivalencia)',
    colCat: 'Columna que define los grupos a comparar',
    defCat: 'Columna categórica de agrupación',
    colNum: 'Variable numérica a analizar',
    multiNum: 'Selecciona una o más variables numéricas predictoras',
    periodo: 'Longitud del ciclo estacional (4=trimestral, 12=mensual)',
    colTiempo: 'Tiempo hasta la ocurrencia del evento',
    colEvento: 'Indicador booleano: 1/0, Sí/No, True/False',
    colGrupoOp: 'Factor de agrupación opcional (comparar curvas de supervivencia)',
    colCat1: 'Primera variable categórica (filas de la tabla de contingencia)',
    colCat2: 'Segunda variable categórica (columnas de la tabla de contingencia)',
    factor1: 'Primer factor categórico del modelo',
    factor2: 'Segundo factor categórico del modelo',
    priorMedia: 'Media de la distribución a priori (conocimiento previo)',
    priorVar: 'Varianza a priori (dejar vacío = usar varianza muestral)',
    xyGrupo: 'Columna que define los grupos (e.g., tratamiento vs control)'
  };
  var headerInfo = '';
  if (cfg.desc) headerInfo += '<div style="font-size:12px;color:var(--text-primary);margin-bottom:6px;line-height:1.4">' + escapeHtml(cfg.desc) + '</div>';
  var reqParts = [];
  if (cfg.minMuestra) reqParts.push('mín. ' + cfg.minMuestra + ' obs.');
  if (cfg.maxMuestra) reqParts.push('máx. ' + cfg.maxMuestra + ' obs.');
  if (cfg.inputs && cfg.inputs.descripcion) reqParts.push(cfg.inputs.descripcion);
  if (reqParts.length) headerInfo += '<div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;padding:6px 8px;background:var(--bg-card);border-radius:6px">📋 Requisitos: ' + reqParts.join(' | ') + '</div>';
  var accordionContent = '';
  if (cfg.hipotesis || (cfg.supuestos && cfg.supuestos.length) || cfg.formula) {
    accordionContent += '<details style="margin-top:8px;font-size:11px"><summary style="cursor:pointer;color:var(--accent);font-weight:500">📖 Ver más — detalles del test</summary><div style="margin-top:6px;padding:8px;background:var(--bg-card);border-radius:6px;line-height:1.5">';
    if (cfg.formula) accordionContent += '<div style="margin-bottom:4px"><strong>Fórmula:</strong> ' + escapeHtml(cfg.formula) + '</div>';
    if (cfg.hipotesis && cfg.hipotesis.h0) accordionContent += '<div><strong>H₀:</strong> ' + escapeHtml(cfg.hipotesis.h0) + '</div>';
    if (cfg.hipotesis && cfg.hipotesis.h1) accordionContent += '<div><strong>H₁:</strong> ' + escapeHtml(cfg.hipotesis.h1) + '</div>';
    if (cfg.supuestos && cfg.supuestos.length) accordionContent += '<div style="margin-top:4px"><strong>Supuestos:</strong><ul style="margin:2px 0 0 16px;padding:0">' + cfg.supuestos.map(function(s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ul></div>';
    accordionContent += '</div></details>';
  }
  var modalContent = '';
  if (modalTipo === 'ttest-una') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de valores</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Media hipotética (μ₀)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Valor de referencia con el que se compara la media muestral.</p><input id="cfgMediaHipotesis" type="number" value="0" step="any" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Hipótesis alternativa</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Bilateral (≠) o unilateral (&gt;, &lt;).</p><select id="cfgAlternativa" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"><option value="bilateral">Bilateral (μ ≠ μ₀)</option><option value="mayor">Unilateral (μ &gt; μ₀)</option><option value="menor">Unilateral (μ &lt; μ₀)</option></select></div>' +
      '</div>';
  } else if (modalTipo === 'bootstrap') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de valores</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Estimador</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Estadístico que se remuestrea.</p><select id="cfgEstadistico" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"><option value="media">Media</option><option value="mediana">Mediana</option><option value="desviacion">Desviación estándar</option><option value="varianza">Varianza</option></select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Remuestreos (B)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Número de remuestras bootstrap (100–10000).</p><input id="cfgIteraciones" type="number" value="1000" min="100" max="10000" step="100" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Nivel de confianza</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Cobertura del intervalo bootstrap.</p><select id="cfgNivelConfianza" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"><option value="0.90">90%</option><option value="0.95" selected>95%</option><option value="0.99">99%</option></select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Semilla</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Fija la semilla para que el resultado sea reproducible.</p><input id="cfgSemilla" type="number" value="12345" step="1" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
      '</div>';
  } else if (modalTipo === 'obspred') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna observada</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colObs + '</p><select id="cfgColObs" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna predicha</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colPred + '</p><select id="cfgColPred" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
      '</div>';
  } else if (modalTipo === 'xy') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna X (predictor/variable 1)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colX + '</p><select id="cfgColX" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna Y (respuesta/variable 2)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colY + '</p><select id="cfgColY" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
      '</div>';
  } else if (modalTipo === 'categoria-conteo') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de categorías</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Categorías o defectos a ordenar (ej. tipo de falla).</p><select id="cfgColCategoria" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de conteo (opcional)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Frecuencia o cantidad por categoría. Si se deja vacío, se cuenta 1 por fila.</p><select id="cfgColConteo" class="btn" style="width:100%;text-align:left"><option value="">— Contar filas (1 por registro) —</option>' + optsN + '</select></div>' +
      '</div>';
  } else if (modalTipo === 'xy-grado') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna X (predictor)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colX + '</p><select id="cfgColX" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna Y (respuesta)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colY + '</p><select id="cfgColY" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Grado del polinomio</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.grado + '</p><input id="cfgGrado" type="number" value="2" min="2" max="10" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
      '</div>';
  } else if (modalTipo === 'y-multi-x') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Variable Y (respuesta)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colY + '</p><select id="cfgColY" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Variables X (predictoras)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.multiNum + '</p><div style="max-height:160px;overflow-y:auto;border:1px solid var(--border);border-radius:6px;padding:6px;background:var(--bg-primary)">' +
          tipos.numCols.map(function(c) { return '<label style="display:flex;align-items:center;gap:6px;padding:3px 4px;font-size:11px;color:var(--text-muted);cursor:pointer"><input type="checkbox" class="cfgColXChk" value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</label>'; }).join('') +
        '</div></div>' +
      '</div>';
  } else if (modalTipo === 'dos-cols-pareadas') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna 1</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.col1 + '</p><select id="cfgCol1" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna 2</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.col2 + '</p><select id="cfgCol2" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
      '</div>';
  } else if (modalTipo === 'xy-umbral') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna 1</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.col1 + '</p><select id="cfgCol1" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna 2</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.col2 + '</p><select id="cfgCol2" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Delta (límite de equivalencia)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.delta + '</p><input id="cfgDelta" type="number" value="0.5" min="0.01" step="0.1" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
      '</div>';
  } else if (modalTipo === 'y-multi-x-grupo') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de grupo (categórica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.xyGrupo + '</p><select id="cfgColCat" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Variables numéricas</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.multiNum + '</p><div style="max-height:160px;overflow-y:auto;border:1px solid var(--border);border-radius:6px;padding:6px;background:var(--bg-primary)">' +
          tipos.numCols.map(function(c) { return '<label style="display:flex;align-items:center;gap:6px;padding:3px 4px;font-size:11px;color:var(--text-muted);cursor:pointer"><input type="checkbox" class="cfgColXChk" value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</label>'; }).join('') +
        '</div></div>' +
      '</div>';
  } else if (modalTipo === 'single-num-periodo') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de valores</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Serie temporal a analizar (debe tener orden cronológico)</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Periodo (estacionalidad)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.periodo + '</p><input id="cfgPeriodo" type="number" value="4" min="2" max="52" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
      '</div>';
  } else if (modalTipo === 'supervivencia') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de tiempo (numérica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colTiempo + '</p><select id="cfgColTiempo" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        (tipos.catCols.length ? '<div><label style="font-size:11px;color:var(--text-primary)">Columna de evento (0/1 o Sí/No)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colEvento + '</p><select id="cfgColEvento" class="btn" style="width:100%;text-align:left">' + [...tipos.numCols, ...tipos.catCols].map(function(c) { return '<option value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</option>'; }).join('') + '</select></div>' : '<div><label style="font-size:11px;color:var(--text-primary)">Columna de evento</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colEvento + '</p><select id="cfgColEvento" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>') +
        (tipos.catCols.length ? '<div><label style="font-size:11px;color:var(--text-primary)">Columna de grupo (opcional)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colGrupoOp + '</p><select id="cfgColGrupo" class="btn" style="width:100%;text-align:left"><option value="">— Sin grupo —</option>' + optsC + '</select></div>' : '') +
      '</div>';
  } else if (modalTipo === 'y-grupo') {
    if (tipos.catCols.length === 0) { showToast('⚠️ No hay columnas categóricas disponibles'); callback(); return; }
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Variable Y (numérica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colY + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de grupo (categórica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colCat + '</p><select id="cfgColCat" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
      '</div>';
  } else if (modalTipo === 'bayesiano') {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Columna de valores (datos observados)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Prior: media</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.priorMedia + '</p><input id="cfgPriorMedia" type="number" value="0" step="0.1" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
        '<div><label style="font-size:11px;color:var(--text-primary)">Prior: varianza (opcional)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.priorVar + '</p><input id="cfgPriorVar" type="number" value="" step="0.1" placeholder="Usar varianza muestral" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>' +
      '</div>';
  } else if (necesitaCat) {
    if (t === 'tabla-contingencia') {
      modalContent =
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna categórica 1</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colCat1 + '</p><select id="cfgColCat1" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna categórica 2</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colCat2 + '</p><select id="cfgColCat2" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>';
    } else if (t === 'una-columna-dos-factores') {
      modalContent =
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Factor 1 (categórica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.factor1 + '</p><select id="cfgColCat1" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Factor 2 (categórica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.factor2 + '</p><select id="cfgColCat2" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna de valores (numérica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>';
    } else {
      modalContent =
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna de agrupación (categórica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.defCat + '</p><select id="cfgColCat" class="btn" style="width:100%;text-align:left">' + optsC + '</select></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna de valores (numérica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>';
    }
  } else {
    modalContent =
      '<div style="display:flex;flex-direction:column;gap:4px"><label style="font-size:11px;color:var(--text-primary)">Columna de valores (numérica)</label><p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">' + hlp.colNum + '</p><select id="cfgColNum" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>';
  }
  if (cfg.nivelAlfa) {
    modalContent +=
      '<div style="margin-top:8px"><label style="font-size:11px;color:var(--text-primary)">Nivel de significancia (α)</label>' +
      '<p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Umbral para decidir significancia (por defecto ' + cfg.nivelAlfa + ').</p>' +
      '<input id="cfgNivelAlfa" type="number" value="' + cfg.nivelAlfa + '" min="0.001" max="0.2" step="0.005" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem"></div>';
  }
  if (cfg.tipoTest && Array.isArray(cfg.tipoTest.opciones) && cfg.tipoTest.opciones.length > 1 && nombre !== 'T-Test (una muestra)') {
    var etiquetasTipo = {
      'bilateral': 'Bilateral (≠)',
      'unilateral-mayor': 'Unilateral (mayor)',
      'unilateral-menor': 'Unilateral (menor)'
    };
    var opcionesTipo = cfg.tipoTest.opciones.map(function(o) {
      return '<option value="' + o + '"' + (o === cfg.tipoTest.defecto ? ' selected' : '') + '>' + (etiquetasTipo[o] || o) + '</option>';
    }).join('');
    modalContent +=
      '<div style="margin-top:8px"><label style="font-size:11px;color:var(--text-primary)">Tipo de contraste</label>' +
      '<p style="font-size:0.75rem;color:#666;margin:0 0 4px;line-height:1.3">Bilateral o unilateral según la hipótesis alternativa.</p>' +
      '<select id="cfgTipoTest" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem">' + opcionesTipo + '</select></div>';
  }
  var modal = document.createElement('div'); modal.className = 'modal-overlay';
  modal.innerHTML =
    '<div class="modal-box" style="max-width:480px">' +
      '<div class="modal-title">Configurar: ' + escapeHtml(nombre) + '</div>' +
      _cfgDataCheckHTML(data, tipos, cfg) +
      headerInfo +
      modalContent +
      accordionContent +
      '<div class="modal-actions">' +
        '<button class="btn btn-secondary" id="cfgCancel">Cancelar</button>' +
        '<button class="btn btn-primary" id="cfgConfirm">Confirmar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);
  if (existingConfig) {
    var _sv = function(id, val) { if (val != null) { var e = document.getElementById(id); if (e) e.value = val; } };
    var _idMap = {
      columnaObservada: 'cfgColObs', columnaPredicha: 'cfgColPred',
      columnaX: 'cfgColX', columnaY: 'cfgColY',
      columnaCategoria: 'cfgColCategoria', columnaConteo: 'cfgColConteo',
      columnaTiempo: 'cfgColTiempo', columnaEvento: 'cfgColEvento', columnaGrupo: 'cfgColGrupo',
      numericCol: 'cfgColNum', grado: 'cfgGrado', periodo: 'cfgPeriodo',
      delta: 'cfgDelta', priorMedia: 'cfgPriorMedia', priorVarianza: 'cfgPriorVar',
      mediaHipotesis: 'cfgMediaHipotesis', alternativa: 'cfgAlternativa',
      nivelAlfa: 'cfgNivelAlfa', tipoTest: 'cfgTipoTest',
      estadistico: 'cfgEstadistico', iteraciones: 'cfgIteraciones',
      nivelConfianza: 'cfgNivelConfianza', semilla: 'cfgSemilla'
    };
    Object.keys(existingConfig).forEach(function(k) { var id = _idMap[k]; if (id) _sv(id, existingConfig[k]); });
    if (Array.isArray(existingConfig.numericCols)) { _sv('cfgCol1', existingConfig.numericCols[0]); _sv('cfgCol2', existingConfig.numericCols[1]); }
    if (Array.isArray(existingConfig.categoricalCols)) { _sv('cfgColCat1', existingConfig.categoricalCols[0]); _sv('cfgColCat2', existingConfig.categoricalCols[1]); _sv('cfgColCat', existingConfig.categoricalCols[0]); }
    (existingConfig.columnasX || existingConfig.columnas || []).forEach(function(c) { var chk = document.querySelector('.cfgColXChk[value="' + c.replace(/"/g,'&quot;') + '"]'); if (chk) chk.checked = true; });
  }
  document.getElementById('cfgCancel').addEventListener('click', function() { modal.remove(); });
  document.getElementById('cfgConfirm').addEventListener('click', function() {
    var config = {};
    if (modalTipo === 'ttest-una') {
      config.numericCol = document.getElementById('cfgColNum').value;
      var muVal = parseFloat(document.getElementById('cfgMediaHipotesis').value);
      config.mediaHipotesis = isNaN(muVal) ? 0 : muVal;
      config.alternativa = document.getElementById('cfgAlternativa').value || 'bilateral';
    } else if (modalTipo === 'bootstrap') {
      config.numericCol = document.getElementById('cfgColNum').value;
      config.estadistico = document.getElementById('cfgEstadistico').value || 'media';
      var iter = parseInt(document.getElementById('cfgIteraciones').value, 10);
      config.iteraciones = isNaN(iter) ? 1000 : Math.max(100, Math.min(10000, iter));
      config.nivelConfianza = parseFloat(document.getElementById('cfgNivelConfianza').value) || 0.95;
      var sem = parseInt(document.getElementById('cfgSemilla').value, 10);
      config.semilla = isNaN(sem) ? 12345 : sem;
    } else if (modalTipo === 'obspred') {
      config.columnaObservada = document.getElementById('cfgColObs').value;
      config.columnaPredicha = document.getElementById('cfgColPred').value;
    } else if (modalTipo === 'xy' || modalTipo === 'xy-grado') {
      config.columnaX = document.getElementById('cfgColX').value;
      config.columnaY = document.getElementById('cfgColY').value;
      if (modalTipo === 'xy-grado') {
        config.grado = parseInt(document.getElementById('cfgGrado').value) || 2;
      }
    } else if (modalTipo === 'y-multi-x') {
      config.columnaY = document.getElementById('cfgColY').value;
      var chkX = document.querySelectorAll('.cfgColXChk:checked');
      config.columnasX = Array.from(chkX).map(function(c) { return c.value; });
      if (config.columnasX.length === 0) { showToast('⚠️ Selecciona al menos una variable X'); return; }
      config.columnas = config.columnasX;
    } else if (modalTipo === 'dos-cols-pareadas') {
      config.numericCols = [document.getElementById('cfgCol1').value, document.getElementById('cfgCol2').value];
    } else if (modalTipo === 'categoria-conteo') {
      config.columnaCategoria = document.getElementById('cfgColCategoria').value;
      var colConteo = document.getElementById('cfgColConteo').value;
      if (colConteo) config.columnaConteo = colConteo;
    } else if (modalTipo === 'xy-umbral') {
      config.columnaX = document.getElementById('cfgCol1').value;
      config.columnaY = document.getElementById('cfgCol2').value;
      config.delta = parseFloat(document.getElementById('cfgDelta').value) || 0.5;
    } else if (modalTipo === 'y-multi-x-grupo') {
      config.categoricalCols = [document.getElementById('cfgColCat').value];
      var chkX = document.querySelectorAll('.cfgColXChk:checked');
      config.columnas = Array.from(chkX).map(function(c) { return c.value; });
      if (config.columnas.length === 0) { showToast('⚠️ Selecciona al menos una variable numérica'); return; }
    } else if (modalTipo === 'single-num-periodo') {
      config.numericCol = document.getElementById('cfgColNum').value;
      config.periodo = parseInt(document.getElementById('cfgPeriodo').value) || 4;
    } else if (modalTipo === 'supervivencia') {
      config.columnaTiempo = document.getElementById('cfgColTiempo').value;
      config.columnaEvento = document.getElementById('cfgColEvento').value;
      var grupoEl = document.getElementById('cfgColGrupo');
      if (grupoEl && grupoEl.value) config.columnaGrupo = grupoEl.value;
    } else if (modalTipo === 'y-grupo') {
      config.numericCol = document.getElementById('cfgColNum').value;
      config.categoricalCols = [document.getElementById('cfgColCat').value];
    } else if (modalTipo === 'bayesiano') {
      config.numericCol = document.getElementById('cfgColNum').value;
      config.priorMedia = parseFloat(document.getElementById('cfgPriorMedia').value) || 0;
      var priorVar = document.getElementById('cfgPriorVar').value;
      if (priorVar) config.priorVarianza = parseFloat(priorVar);
    } else if (necesitaCat) {
      if (t === 'tabla-contingencia') {
        config.categoricalCols = [document.getElementById('cfgColCat1').value, document.getElementById('cfgColCat2').value];
      } else if (t === 'una-columna-dos-factores') {
        config.categoricalCols = [document.getElementById('cfgColCat1').value, document.getElementById('cfgColCat2').value];
        config.numericCol = document.getElementById('cfgColNum').value;
      } else {
        config.categoricalCols = [document.getElementById('cfgColCat').value];
        config.numericCol = document.getElementById('cfgColNum').value;
      }
    } else {
      config.numericCol = document.getElementById('cfgColNum').value;
    }
    var alfaEl = document.getElementById('cfgNivelAlfa');
    if (alfaEl) {
      var alfaVal = parseFloat(alfaEl.value);
      if (isFinite(alfaVal) && alfaVal > 0 && alfaVal < 1) config.nivelAlfa = alfaVal;
    }
    var tipoEl = document.getElementById('cfgTipoTest');
    if (tipoEl) config.tipoTest = tipoEl.value;
    StateManager.setHypothesisConfig(nombre, config);
    modal.remove();
    callback();
  });
}

function _configColumnsExist(saved, headers) {
  if (!saved) return false;
  var cols = [
    saved.columnaX, saved.columnaY,
    saved.columnaObservada, saved.columnaPredicha,
    saved.numericCol, saved.columnaTiempo,
    saved.columnaEvento, saved.columnaGrupo,
    saved.columnaCategoria, saved.columnaConteo
  ].filter(Boolean);
  if (Array.isArray(saved.numericCols)) cols = cols.concat(saved.numericCols);
  if (Array.isArray(saved.columnasX)) cols = cols.concat(saved.columnasX);
  if (Array.isArray(saved.columnas)) cols = cols.concat(saved.columnas);
  if (Array.isArray(saved.categoricalCols)) cols = cols.concat(saved.categoricalCols);
  return cols.every(function(col) { return headers.indexOf(col) !== -1; });
}

// ── Modal de configuración paramétrica (F0, etc.) ──
function _mostrarModalParamConfig(nombre, callback, existingConfig) {
  var cfg = getEstadisticoConfig(nombre);
  if (!cfg || !cfg.paramConfig || !cfg.paramConfig.length) { callback(); return; }
  var data = getDataForEjecutarAnalisis();
  if (!data) { callback(); return; }
  var tipos = _detectColTypes(data.headers, data.data);
  if (tipos.numCols.length === 0) { showToast('\u26A0\uFE0F No hay columnas num\u00E9ricas disponibles'); callback(); return; }
  var optsN = tipos.numCols.map(function(c) { return '<option value="' + c.replace(/"/g,'&quot;') + '">' + escapeHtml(c) + '</option>'; }).join('');
  var descHTML = cfg.desc ? '<div style="font-size:12px;color:var(--text-primary);margin-bottom:10px;line-height:1.4">' + escapeHtml(cfg.desc) + '</div>' : '';
  var paramsHTML = cfg.paramConfig.map(function(p) {
    if (p.type === 'select') {
      var opts = (p.options || []).map(function(o) {
        var sel = o.value === (p.default || o.value) ? ' selected' : '';
        return '<option value="' + o.value + '"' + sel + '>' + escapeHtml(o.label) + '</option>';
      }).join('');
      return '<div style="margin-bottom:8px">' +
        '<label style="display:block;font-size:11px;color:var(--text-primary);margin-bottom:2px">' + escapeHtml(p.label) + '</label>' +
        '<select id="cfg-' + p.key + '" style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem">' + opts + '</select>' +
        '</div>';
    }
    if (p.type === 'multiselect') {
      var defVals = new Set(Array.isArray(p.default) ? p.default : (p.default != null ? [p.default] : []));
      var chks = (p.options || []).map(function(o) {
        var checked = defVals.has(o.value) ? ' checked' : '';
        return '<label style="display:flex;align-items:center;gap:6px;padding:3px 0;font-size:0.82rem;cursor:pointer">' +
          '<input type="checkbox" class="cfg-param-multi cfg-param-multi-' + p.key + '" value="' + o.value + '"' + checked + '>' +
          escapeHtml(o.label) + '</label>';
      }).join('');
      return '<div id="cfg-wrap-' + p.key + '" style="margin-bottom:8px">' +
        '<label style="display:block;font-size:11px;color:var(--text-primary);margin-bottom:2px">' + escapeHtml(p.label) + '</label>' +
        '<div style="max-height:170px;overflow-y:auto;border:1.5px solid var(--border);border-radius:6px;padding:6px 8px;background:var(--bg-primary)">' + chks + '</div>' +
        '</div>';
    }
    return '<div style="margin-bottom:8px">' +
      '<label style="display:block;font-size:11px;color:var(--text-primary);margin-bottom:2px">' + escapeHtml(p.label) + '</label>' +
      '<input type="' + p.type + '" id="cfg-' + p.key + '" value="' + (p.default || '') + '" ' +
        'min="' + (p.min || '') + '" step="' + (p.step || '') + '" ' +
        'style="width:100%;padding:6px 8px;border:1.5px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary);font-size:0.85rem">' +
      '</div>';
  }).join('');

  var multi = cfg.multiCol;
  var colHTML;
  if (cfg.columna === false) {
    colHTML = '';
  } else if (multi) {
    var distParam = cfg.paramConfig.filter(function(p) { return p.key === 'distribuciones'; })[0];
    var distDef = distParam ? (Array.isArray(distParam.default) ? distParam.default[0] : distParam.default) : 'normal';
    var distOptsPerCol = (distParam && distParam.options ? distParam.options : []).map(function(o) {
      return '<option value="' + o.value + '"' + (o.value === (distDef || 'normal') ? ' selected' : '') + '>' + escapeHtml(o.label) + '</option>';
    }).join('');
    colHTML = '<label style="display:block;font-size:11px;color:var(--text-primary);margin-bottom:4px">' + escapeHtml(cfg.colLabel || 'Columnas de temperatura (\u00B0C)') + '</label>' +
      '<div style="max-height:220px;overflow-y:auto;border:1.5px solid var(--border);border-radius:6px;padding:6px 8px;background:var(--bg-primary)">' +
      '<label style="display:flex;align-items:center;gap:6px;padding:0 0 6px;margin-bottom:4px;border-bottom:.5px solid var(--border);font-size:0.8rem;cursor:pointer">' +
        '<input type="checkbox" id="cfg-col-all" checked> Seleccionar todas las columnas</label>' +
      tipos.numCols.map(function(c) {
        var row = '<div class="cfg-col-row" style="display:flex;align-items:center;gap:6px;padding:3px 0">' +
          '<label style="display:flex;align-items:center;gap:6px;flex:1;font-size:0.82rem;cursor:pointer">' +
            '<input type="checkbox" class="cfg-col-chk" value="' + c.replace(/"/g,'&quot;') + '" checked>' +
            escapeHtml(c) + '</label>';
        if (cfg.porColumnaDistribucion) {
          row += '<select class="cfg-col-dist" aria-label="Distribución para ' + escapeHtml(c) + '" style="width:150px;padding:3px 6px;border:1px solid var(--border);border-radius:5px;background:var(--bg-primary);color:var(--text-primary);font-size:0.78rem">' + distOptsPerCol + '</select>';
        }
        return row + '</div>';
      }).join('') + '</div>';
  } else {
    colHTML = '<div style="margin-bottom:10px">' +
      '<label style="display:block;font-size:11px;color:var(--text-primary);margin-bottom:2px">' + escapeHtml(cfg.colLabel || 'Columna de valores') + '</label>' +
      '<select id="cfg-columna" class="btn" style="width:100%;text-align:left">' + optsN + '</select></div>';
  }

  var modal = document.createElement('div'); modal.className = 'modal-overlay';
  modal.innerHTML =
    '<div class="modal-box" style="max-width:480px">' +
      '<div class="modal-title">Configurar par\u00E1metros: ' + escapeHtml(nombre) + '</div>' +
      _cfgDataCheckHTML(data, tipos, cfg) +
      descHTML +
      colHTML +
      paramsHTML +
      '<div class="modal-actions">' +
        '<button class="btn btn-secondary" id="pcgCancel">Cancelar</button>' +
        '<button class="btn btn-primary" id="pcgConfirm">Guardar y ejecutar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);
  if (existingConfig) {
    if (multi) {
      var savedCols = Array.isArray(existingConfig.columnas) ? existingConfig.columnas
        : (existingConfig.columna ? [existingConfig.columna] : null);
      if (savedCols) {
        var savedColsSet = new Set(savedCols);
        document.querySelectorAll('.cfg-col-chk').forEach(function(chk) {
          chk.checked = savedColsSet.has(chk.value);
        });
      }
    } else {
      var colEl = document.getElementById('cfg-columna');
      if (colEl && existingConfig.columna) colEl.value = existingConfig.columna;
    }
    cfg.paramConfig.forEach(function(p) {
      if (p.type === 'multiselect') {
        var savedVals = existingConfig[p.key];
        if (savedVals == null && p.key === 'distribuciones' && existingConfig.distribucion) savedVals = [existingConfig.distribucion];
        if (!Array.isArray(savedVals)) savedVals = savedVals != null ? [savedVals] : [];
        var savedValsSet = new Set(savedVals);
        document.querySelectorAll('.cfg-param-multi-' + p.key).forEach(function(chk) {
          chk.checked = savedValsSet.has(chk.value);
        });
        return;
      }
      var el = document.getElementById('cfg-' + p.key);
      if (el && existingConfig[p.key] != null) el.value = existingConfig[p.key];
    });
    if (cfg.porColumnaDistribucion && existingConfig.distribucionesPorColumna) {
      var mapD = existingConfig.distribucionesPorColumna;
      document.querySelectorAll('.cfg-col-row').forEach(function(row) {
        var chk = row.querySelector('.cfg-col-chk');
        var sel = row.querySelector('.cfg-col-dist');
        if (sel && chk && mapD[chk.value]) sel.value = mapD[chk.value];
      });
    }
  }
  function syncColAll() {
    var all = document.getElementById('cfg-col-all');
    if (!all) return;
    var chks = Array.from(document.querySelectorAll('.cfg-col-chk'));
    var n = chks.filter(function(c) { return c.checked; }).length;
    all.checked = n === chks.length && n > 0;
    all.indeterminate = n > 0 && n < chks.length;
  }
  function syncPerColMode() {
    var modeEl = document.getElementById('cfg-modoDistribucion');
    var per = cfg.porColumnaDistribucion && modeEl && modeEl.value === 'por-columna';
    var wrap = document.getElementById('cfg-wrap-distribuciones');
    if (wrap) wrap.style.display = per ? 'none' : '';
    document.querySelectorAll('.cfg-col-row').forEach(function(row) {
      var chk = row.querySelector('.cfg-col-chk');
      var sel = row.querySelector('.cfg-col-dist');
      if (sel) {
        sel.style.display = per ? '' : 'none';
        sel.disabled = !(chk && chk.checked);
      }
    });
  }
  var allChk = document.getElementById('cfg-col-all');
  if (allChk) allChk.addEventListener('change', function() {
    document.querySelectorAll('.cfg-col-chk').forEach(function(c) { c.checked = allChk.checked; });
    syncColAll();
    syncPerColMode();
  });
  document.querySelectorAll('.cfg-col-row').forEach(function(row) {
    var chk = row.querySelector('.cfg-col-chk');
    if (chk) chk.addEventListener('change', function() { syncColAll(); syncPerColMode(); });
  });
  var modeElInit = document.getElementById('cfg-modoDistribucion');
  if (modeElInit) modeElInit.addEventListener('change', syncPerColMode);
  syncColAll();
  syncPerColMode();
  document.getElementById('pcgCancel').addEventListener('click', function() { modal.remove(); });
  document.getElementById('pcgConfirm').addEventListener('click', function() {
    var config = {};
    if (cfg.columna === false) {
      // no column selector
    } else if (multi) {
      var chk = document.querySelectorAll('.cfg-col-chk:checked');
      config.columnas = Array.from(chk).map(function(c) { return c.value; });
      if (!config.columnas.length) { showToast('⚠️ Selecciona al menos una columna'); return; }
    } else {
      var colEl = document.getElementById('cfg-columna');
      if (colEl) config.columna = colEl.value;
    }
    var modoDistEl = document.getElementById('cfg-modoDistribucion');
    var modoDist = modoDistEl ? modoDistEl.value : 'global';
    var multiErr = null;
    cfg.paramConfig.forEach(function(p) {
      if (p.type === 'multiselect') {
        var checked = document.querySelectorAll('.cfg-param-multi-' + p.key + ':checked');
        var vals = Array.from(checked).map(function(c) { return c.value; });
        if (!vals.length && !(p.key === 'distribuciones' && modoDist === 'por-columna')) multiErr = p.label;
        else config[p.key] = vals;
        return;
      }
      var el = document.getElementById('cfg-' + p.key);
      var val;
      if (p.type === 'select') { val = el.value; }
      else if (p.type === 'number') { val = parseFloat(el.value); if (isNaN(val)) return; }
      else { val = el.value; }
      if (val !== undefined && val !== null) config[p.key] = val;
    });
    if (multiErr) { showToast('⚠️ Selecciona al menos una opción en ' + multiErr); return; }
    if (cfg.porColumnaDistribucion && modoDist === 'por-columna') {
      var mapCols = {};
      document.querySelectorAll('.cfg-col-row').forEach(function(row) {
        var chk = row.querySelector('.cfg-col-chk');
        var sel = row.querySelector('.cfg-col-dist');
        if (chk && chk.checked && sel) mapCols[chk.value] = sel.value || 'normal';
      });
      config.distribucionesPorColumna = mapCols;
    }
    StateManager.setParamConfig(nombre, config);
    modal.remove();
    callback();
  });
}

// ── Reabrir modal de configuración (botón ⚙) ──
function reopenStatConfig(nombre) {
  if (HYPOTHESIS_SET.has(nombre)) {
    var savedCfg = StateManager.getHypothesisConfig(nombre);
    _mostrarModalConfigTest(nombre, function() {
      if (StateManager.getHypothesisConfig(nombre)) {
        showToast('✅ Configuración actualizada para ' + nombre);
        runSingleStat(nombre);
      }
    }, savedCfg);
  } else if (PARAM_CONFIG_SET.has(nombre)) {
    var savedCfg = StateManager.getParamConfig(nombre);
    _mostrarModalParamConfig(nombre, function() {
      if (StateManager.getParamConfig(nombre)) {
        showToast('✅ Parámetros actualizados para ' + nombre);
        runSingleStat(nombre);
      }
    }, savedCfg);
  }
}

// ── Ejecutar un único estadístico ──
function runSingleStat(nombre) {
  if (typeof _userCanAnalyze === 'function' && !_userCanAnalyze()) { showToast('🔒 No tienes permiso para ejecutar análisis'); return; }
  var data = getDataForEjecutarAnalisis();
  if (!data) { showToast('⚠️ No hay datos en la hoja de trabajo'); return; }

  var cfg = getEstadisticoConfig(nombre);
  if (!cfg) { showToast('⚠️ Estadístico no encontrado: ' + nombre); return; }

  var req = _requisitosEstadistico(nombre, data);
  if (!req.ok) {
    showToast('⚠️ ' + nombre + ': ' + req.motivo, true);
    return;
  }
  var maxN = req.maxN || 0;

  if (HYPOTHESIS_SET.has(nombre)) {
    var saved = StateManager.getHypothesisConfig(nombre);
    if (!saved || !_configColumnsExist(saved, data.headers)) {
      _mostrarModalConfigTest(nombre, function() {
        if (!StateManager.getHypothesisConfig(nombre)) {
          showToast('⚠️ Error al guardar configuración para ' + nombre);
          return;
        }
        runSingleStat(nombre);
      });
      return;
    }
  }

  // Estadísticos con parámetros configurables (F0, etc.)
  if (PARAM_CONFIG_SET.has(nombre)) {
    var paramSaved = StateManager.getParamConfig(nombre);
    if (!paramSaved) {
      _mostrarModalParamConfig(nombre, function() {
        if (!StateManager.getParamConfig(nombre)) {
          showToast('⚠️ Error al guardar configuración para ' + nombre);
          return;
        }
        runSingleStat(nombre);
      });
      return;
    }
  }

  analisisSelectedTest = nombre;
  analisisResultContent = null;
  rightPaneBody.innerHTML = rightPanels.analisis();

  var _t0 = Date.now();
  var comparacionWasm = null;
  try {
    var hc = {};
    var saved = StateManager.getHypothesisConfig(nombre);
    if (saved) hc[nombre] = saved;
    var paramSaved = StateManager.getParamConfig(nombre);
    if (paramSaved) hc[nombre] = paramSaved;
    var resultados = EstadisticaDescriptiva.ejecutarAnalisis(data, [nombre], hc);
    var html = EstadisticaDescriptiva.generarHTML(resultados);
    if (nombre === 'Bootstrap' && hc.Bootstrap && resultados.resultados.Bootstrap && !resultados.resultados.Bootstrap.error) {
      html += _montajeComparacionBootstrap();
      comparacionWasm = { cfg: hc.Bootstrap, res: resultados.resultados.Bootstrap };
    }
    analisisResultContent = html;
    StateManager.setUltimosResultados(resultados);
    captureAnalisisFocus();

    var resObj = resultados.resultados[nombre];
    var alfa = _analysisAlpha(nombre, saved);
    var resumen = (typeof StatsUtils !== 'undefined' && StatsUtils.resumirResultado)
      ? StatsUtils.resumirResultado(resObj, alfa)
      : { pValue: null, significativo: null, alfa: alfa };
    var resultInfo = {
      testName: nombre,
      n: maxN,
      pValue: resumen.pValue,
      significativo: resumen.significativo,
      alfa: resumen.alfa
    };
    updateAnalisisLastResult(resultInfo);
    try {
      if (typeof Logger !== 'undefined') {
        Logger.log('ANALYSIS:RUN', Logger.MODULES.ANALISIS, {
          test: nombre, n: maxN, columns: (data.headers || []).length,
          pValue: resultInfo.pValue, significativo: resultInfo.significativo
        }, { durationMs: Date.now() - _t0 });
      }
    } catch (_e) {}
  } catch(e) {
    try {
      if (typeof Logger !== 'undefined') {
        Logger.log('ANALYSIS:ERROR', Logger.MODULES.ANALISIS, { test: nombre, error: String(e && e.message || e) }, { success: false, durationMs: Date.now() - _t0 });
      }
    } catch (_e2) {}
    console.error('Error executing ' + nombre + ':', e);
    analisisResultContent = '<div class="page-card"><div class="page-card-body" style="padding:20px;color:#f87171"><strong>Error:</strong> ' + escapeHtml(e.message) + '</div></div>';
  }

  rightPaneBody.innerHTML = rightPanels.analisis();
  if (comparacionWasm) _compararMotoresBootstrap(data, comparacionWasm.cfg, comparacionWasm.res);
}

function runEDA() {
  if (typeof _userCanAnalyze === 'function' && !_userCanAnalyze()) { showToast('🔒 No tienes permiso para ejecutar análisis'); return; }
  // EDA se descarga bajo demanda (Opción D2). Si aún no está, se carga
  // una vez y se reintenta; el usuario ve un aviso mientras tanto.
  if (typeof EDAManager === 'undefined' && typeof window !== 'undefined' &&
      typeof window.__sigmaLoadGroup === 'function') {
    if (!window.__sigmaEdaLoading) {
      window.__sigmaEdaLoading = true;
      try { showToast('⏳ Cargando análisis exploratorio…'); } catch (e) {}
      window.__sigmaLoadGroup('eda').then(function() {
        window.__sigmaEdaLoading = false;
        if (typeof EDAManager === 'undefined') {
          showToast('❌ No se pudo cargar el módulo EDA', 1);
          return;
        }
        runEDA();
      });
    }
    return;
  }
  if (currentPage !== 'analisis') { loadPage('analisis'); }

  var data = getDataForEjecutarAnalisis();
  if (!data) { showToast('\u26A0\uFE0F No hay datos en la hoja de trabajo'); return; }

  analisisSelectedTest = 'An\u00E1lisis Exploratorio (EDA)';
  analisisResultContent = null;
  rightPaneBody.innerHTML = rightPanels.analisis();

  try {
    var html = EDAManager.renderDashboard(data);
    analisisResultContent = html;
    StateManager.setUltimosResultados(EDAManager.ejecutarEDA(data));
    updateAnalisisLastResult({
      testName: 'Análisis Exploratorio (EDA)',
      n: data.rowCount || data.data.length,
      pValue: null, significativo: null, alfa: null
    });
    captureAnalisisFocus();
  } catch(e) {
    console.error('EDA Error:', e);
    analisisResultContent = '<div class="page-card"><div class="page-card-body" style="padding:20px;color:#f87171"><strong>Error en EDA:</strong> ' + escapeHtml(e.message) + '</div></div>';
  }

  rightPaneBody.innerHTML = rightPanels.analisis();
}

function runBatchAnalysis() {
  if (typeof _userCanAnalyze === 'function' && !_userCanAnalyze()) { showToast('🔒 No tienes permiso para ejecutar análisis'); return; }
  var data = getDataForEjecutarAnalisis();
  if (!data) { showToast('⚠️ No hay datos en la hoja de trabajo'); return; }

  var omitidos = _validarSeleccionActual(true);
  var selected = getSidebarSelectedTests();
  if (selected.length === 0) {
    if (!omitidos.length) showToast('⚠️ Selecciona al menos un test');
    return;
  }

  var numericCols = _numericColsForAnalysis(data);
  if (numericCols.length === 0) {
    showToast('⚠️ No se encontraron columnas numéricas en la hoja de trabajo');
    return;
  }

  analisisResultContent = null;
  rightPaneBody.innerHTML = rightPanels.analisis();

  var comparacionWasm = null;
  try {
    var hc = StateManager.getAllHypothesisConfig();
    selected.forEach(function(n) {
      if (PARAM_CONFIG_SET.has(n)) {
        var pc = StateManager.getParamConfig(n);
        if (pc) hc[n] = pc;
      }
    });
    var resultados = EstadisticaDescriptiva.ejecutarAnalisis(data, selected, hc);
    var html = EstadisticaDescriptiva.generarHTML(resultados);
    if (selected.indexOf('Bootstrap') !== -1 && hc.Bootstrap && resultados.resultados.Bootstrap && !resultados.resultados.Bootstrap.error) {
      html += _montajeComparacionBootstrap();
      comparacionWasm = { cfg: hc.Bootstrap, res: resultados.resultados.Bootstrap };
    }
    analisisResultContent = html;
    analisisSelectedTest = selected.join(', ');
    StateManager.setUltimosResultados(resultados);
    captureAnalisisFocus();
    updateAnalisisLastResult({
      testName: selected.length + ' tests',
      n: data.rowCount || data.data.length,
      pValue: null, significativo: null, alfa: null
    });
  } catch(e) {
    console.error('Error in batch analysis:', e);
    analisisResultContent = '<div class="page-card"><div class="page-card-body" style="padding:20px;color:#f87171"><strong>Error:</strong> ' + escapeHtml(e.message) + '</div></div>';
  }

  rightPaneBody.innerHTML = rightPanels.analisis();
  if (comparacionWasm) _compararMotoresBootstrap(data, comparacionWasm.cfg, comparacionWasm.res);
}

// ── Comparación informativa JS vs Rust/WASM ──
// Solo Bootstrap/media: es lo único implementado en wasm/stats-core. Corre
// después del render y no reemplaza el resultado oficial del motor JS.
var _wasmCompareSeq = 0;
var _WASM_COMPARE_PLACEHOLDER = '<div id="wasmCompareBootstrap" style="margin-top:12px"><div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🔬 Comparación de motores — Bootstrap</div><div class="ar-kpi-sub" style="justify-content:flex-start;border:none;color:var(--text-muted)">Calculando resultado Rust/WASM…</div></div></div>';

function _montajeComparacionBootstrap() {
  return _WASM_COMPARE_PLACEHOLDER;
}

function _setComparacionBootstrap(innerHTML) {
  var el = document.getElementById('wasmCompareBootstrap');
  if (el) el.innerHTML = innerHTML;
  if (typeof analisisResultContent === 'string') {
    analisisResultContent = analisisResultContent.replace(
      _WASM_COMPARE_PLACEHOLDER,
      '<div id="wasmCompareBootstrap" style="margin-top:12px">' + innerHTML + '</div>'
    );
  }
}

function _mensajeComparacionBootstrap(msg) {
  return '<div class="ar-kpi-card ar-kpi-multi">' +
    '<div class="ar-kpi-col-label">🔬 Comparación de motores — Bootstrap</div>' +
    '<div class="ar-kpi-sub" style="justify-content:flex-start;border:none;color:var(--text-muted)">' + escapeHtml(msg) + '</div>' +
  '</div>';
}

function _valoresNumericosComparacion(data, col) {
  if (!data || !data.headers || !data.data || !col) return [];
  var idx = data.headers.indexOf(col);
  if (idx === -1) return [];
  var out = [];
  for (var i = 0; i < data.data.length; i++) {
    var row = data.data[i];
    var raw = Array.isArray(row) ? row[idx] : row[col];
    var v = (typeof StatsUtils !== 'undefined' && StatsUtils.parseNumeric)
      ? StatsUtils.parseNumeric(raw)
      : parseFloat(raw);
    if (v !== null && isFinite(v)) out.push(v);
  }
  return out;
}

function _compararMotoresBootstrap(data, cfg, jsRes) {
  var mount = document.getElementById('wasmCompareBootstrap');
  if (!mount) return;
  cfg = cfg || {};
  if (!jsRes || jsRes.error) return;
  if (typeof StatsWasm === 'undefined' || !StatsWasm.bootstrapMean) {
    _setComparacionBootstrap(_mensajeComparacionBootstrap('Rust/WASM no disponible en esta sesión.'));
    return;
  }
  if ((cfg.estadistico || 'media') !== 'media') {
    _setComparacionBootstrap(_mensajeComparacionBootstrap('Rust/WASM aún no implementa el estimador "' + (cfg.estadistico || 'media') + '". Solo está disponible media.'));
    return;
  }

  var col = cfg.numericCol;
  if (!col && typeof StatsUtils !== 'undefined' && StatsUtils.getNumericColumns) {
    var cols = StatsUtils.getNumericColumns(data);
    col = cols.length ? cols[0] : null;
  }
  var values = _valoresNumericosComparacion(data, col);
  if (values.length < 10) {
    _setComparacionBootstrap(_mensajeComparacionBootstrap('No hay suficientes observaciones numéricas para comparar.'));
    return;
  }

  var B = parseInt(cfg.iteraciones, 10) || 1000;
  var semilla = parseInt(cfg.semilla, 10);
  var token = ++_wasmCompareSeq;
  var prom;

  try {
    prom = StatsWasm.bootstrapMean(values, { B: B, seed: Number.isFinite(semilla) ? semilla : 12345 });
  } catch (err) {
    _setComparacionBootstrap(_mensajeComparacionBootstrap('No se pudo ejecutar Rust/WASM: ' + (err && err.message ? err.message : err)));
    return;
  }

  prom.then(function(muestras) {
    if (token !== _wasmCompareSeq) return;
    var resumen = _resumenBootstrapWasm(muestras, jsRes.estimacion, jsRes.ic && jsRes.ic.nivel);
    _setComparacionBootstrap(_htmlComparacionBootstrap(jsRes, resumen, B));
  }).catch(function(err) {
    if (token !== _wasmCompareSeq) return;
    _setComparacionBootstrap(_mensajeComparacionBootstrap('No se pudo ejecutar Rust/WASM: ' + (err && err.message ? err.message : err)));
  });
}

function _resumenBootstrapWasm(muestras, estimacion, nivel) {
  var s = Float64Array.from(muestras).sort();
  var B = s.length;
  var media = 0;
  for (var i = 0; i < B; i++) media += s[i];
  media /= B;
  var suma = 0;
  for (var j = 0; j < B; j++) suma += Math.pow(s[j] - media, 2);
  var alfa = 1 - (Number.isFinite(nivel) ? nivel : 0.95);
  return {
    se_bootstrap: Math.sqrt(suma / (B - 1)),
    sesgo: media - estimacion,
    ic: {
      inferior: s[Math.floor(B * alfa / 2)],
      superior: s[Math.floor(B * (1 - alfa / 2))]
    },
    distribucion: {
      min: s[0],
      p25: s[Math.floor(B * 0.25)],
      mediana: s[Math.floor(B * 0.5)],
      p75: s[Math.floor(B * 0.75)],
      max: s[B - 1]
    }
  };
}

function _fmtComparacion(v) {
  return Number.isFinite(v) ? Number(v).toFixed(6) : '—';
}

function _htmlComparacionBootstrap(jsRes, wasmRes, B) {
  var filas = [
    ['SE bootstrap', jsRes.se_bootstrap, wasmRes.se_bootstrap],
    ['Sesgo', jsRes.sesgo, wasmRes.sesgo],
    ['IC inferior', jsRes.ic && jsRes.ic.inferior, wasmRes.ic.inferior],
    ['IC superior', jsRes.ic && jsRes.ic.superior, wasmRes.ic.superior],
    ['Mín', jsRes.distribucion && jsRes.distribucion.min, wasmRes.distribucion.min],
    ['P25', jsRes.distribucion && jsRes.distribucion.p25, wasmRes.distribucion.p25],
    ['Mediana', jsRes.distribucion && jsRes.distribucion.mediana, wasmRes.distribucion.mediana],
    ['P75', jsRes.distribucion && jsRes.distribucion.p75, wasmRes.distribucion.p75],
    ['Máx', jsRes.distribucion && jsRes.distribucion.max, wasmRes.distribucion.max]
  ];
  var maxDelta = 0;
  var todosFinitos = true;
  var body = filas.map(function(f) {
    var a = f[1], b = f[2];
    var delta = Math.abs(a - b);
    if (!Number.isFinite(a) || !Number.isFinite(b)) todosFinitos = false;
    if (Number.isFinite(delta) && delta > maxDelta) maxDelta = delta;
    return '<tr>' +
      '<td style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:left;color:var(--text-muted)">' + f[0] + '</td>' +
      '<td style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;font-family:var(--font-mono);white-space:nowrap">' + _fmtComparacion(a) + '</td>' +
      '<td style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;font-family:var(--font-mono);white-space:nowrap">' + _fmtComparacion(b) + '</td>' +
      '<td style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;font-family:var(--font-mono);white-space:nowrap">' + (Number.isFinite(delta) ? (delta === 0 ? '0' : delta.toExponential(2)) : '—') + '</td>' +
    '</tr>';
  }).join('');
  var identico = todosFinitos && maxDelta <= 1e-12;
  var badge = !todosFinitos
    ? '<div class="ar-kpi-badge ar-badge-warn">⚠ No comparable</div>'
    : (maxDelta === 0
      ? '<div class="ar-kpi-badge ar-badge-ok">✓ Resultados idénticos (Δmáx = 0)</div>'
      : (identico
        ? '<div class="ar-kpi-badge ar-badge-ok">✓ Resultados equivalentes (Δmáx = ' + maxDelta.toExponential(2) + ')</div>'
        : '<div class="ar-kpi-badge ar-badge-warn">⚠ Diferencia numérica (Δmáx = ' + maxDelta.toExponential(2) + ')</div>'));
  var nivel = jsRes.ic && jsRes.ic.nivel ? Math.round(jsRes.ic.nivel * 100) : 95;

  return '<div class="ar-kpi-card ar-kpi-multi">' +
    '<div class="ar-kpi-col-label">🔬 Comparación de motores — Bootstrap (media)</div>' +
    '<div class="ar-kpi-sub" style="justify-content:flex-start;border:none;color:var(--text-muted)">n=' + (jsRes.n == null ? '—' : jsRes.n) + ' · B=' + (jsRes.B == null ? B : jsRes.B) + ' · IC ' + nivel + '% · semilla=' + (jsRes.semilla == null ? '—' : jsRes.semilla) + '</div>' +
    '<div style="overflow-x:auto;margin-top:6px">' +
      '<table aria-label="Comparación de resultados JS y Rust/WASM" style="width:100%;border-collapse:collapse;font-size:11px">' +
        '<thead><tr>' +
          '<th scope="col" style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:left;color:var(--text-faint);font-size:10px">Métrica</th>' +
          '<th scope="col" style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;color:var(--text-faint);font-size:10px">JS actual</th>' +
          '<th scope="col" style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;color:var(--text-faint);font-size:10px">Rust/WASM</th>' +
          '<th scope="col" style="padding:3px 6px;border-bottom:1px solid var(--border);text-align:right;color:var(--text-faint);font-size:10px">|Δ|</th>' +
        '</tr></thead>' +
        '<tbody>' + body + '</tbody>' +
      '</table>' +
    '</div>' +
    '<div style="margin-top:6px">' + badge + '</div>' +
    '<div class="ar-formula" style="margin-top:10px"><span class="ar-formula-icon">ℹ️</span><div><div class="ar-formula-desc">Comparación informativa. El resultado oficial sigue siendo el motor JS; Rust/WASM no se usa en reportes ni exportaciones.</div></div></div>' +
  '</div>';
}

// ── Utility ──
function escapeHtml(text) {
  var d = document.createElement('div'); d.textContent = String(text == null ? '' : text); return d.innerHTML;
}

// Catálogo de análisis en dos paneles (categorías + pruebas), con búsqueda
// global, estado de selección y requisitos del dataset.
var _statMenuActiveCat = 'descriptiva';
var _statMenuSecciones = {};
var STAT_MENU_ICONS = {
  eda: '<path d="M4 18 9 8l4 6 3-5 4 9Z"/><circle cx="15" cy="5" r="1.4"/>',
  descriptiva: '<path d="M4 19V11h4v8M10 19V5h4v14M16 19V9h4v10M3 21h18"/>',
  hipotesis: '<path d="M9 3h6M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3M7.5 15h9"/>',
  correlacion: '<path d="m4 18 16-12"/><circle cx="7" cy="15" r="1.4"/><circle cx="12" cy="11" r="1.4"/><circle cx="17" cy="8" r="1.4"/>',
  regresion: '<path d="M4 4v16h16M7 16l4-4 3 2 5-7"/>',
  tendencia: '<path d="m4 16 5-5 4 3 7-8M15 6h5v5"/>',
  noParametricos: '<path d="M4 19h16M6 15v4m4-8v8m4-11v11m4-6v6"/>',
  multivariado: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  extras: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 17v4m-2-2h4"/>',
  especificacion: '<path d="M4 8V4h16v4M4 16v4h16v-4M8 12h8"/>',
  calidad: '<path d="M12 3 5 6v6c0 4.4 3 7.4 7 9 4-1.6 7-4.6 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>'
};

function _statMenuIcon(key, fallback) {
  var paths = STAT_MENU_ICONS[key];
  if (!paths) return '<span class="stat-cat-nav-emoji" aria-hidden="true">' + escapeHtml(fallback || '📊') + '</span>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}

function _statMenuNorm(text) {
  var str = String(text == null ? '' : text);
  return typeof str.normalize === 'function'
    ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    : str.toLowerCase();
}

function _statMenuLabelHtml(nombre, qNorm) {
  if (!qNorm) return escapeHtml(nombre);
  var key = _statMenuNorm(nombre);
  if (key.length !== nombre.length) return escapeHtml(nombre);
  var i = key.indexOf(qNorm);
  if (i === -1) return escapeHtml(nombre);
  return escapeHtml(nombre.slice(0, i)) + '<mark>' + escapeHtml(nombre.slice(i, i + qNorm.length)) + '</mark>' + escapeHtml(nombre.slice(i + qNorm.length));
}

function _statMenuMeta(cfg) {
  if (!cfg) return '';
  var min = cfg.minMuestra, max = cfg.maxMuestra;
  if (min != null && max != null) return min + '–' + max + ' obs.';
  if (min != null) return 'mín. ' + min;
  return '';
}

function _statMenuClose() {
  var dropdown = document.getElementById('statAnalysisDropdown');
  var item = dropdown && dropdown.closest('.menu-item');
  if (item) item.classList.remove('open');
  if (typeof anyOpen !== 'undefined') anyOpen = false;
}

function _actualizarMenuFooter() {
  var count = document.querySelectorAll('.child-check:checked').length;
  var status = document.getElementById('statMenuStatus');
  if (status) {
    status.innerHTML = count
      ? '<b>' + count + '</b> seleccionada' + (count === 1 ? '' : 's')
      : 'Ninguna seleccionada';
  }
  var clear = document.getElementById('statMenuClear');
  if (clear) clear.hidden = count === 0;
}

function _actualizarMenuAnalisis(query) {
  var raw = String(query == null ? '' : query).trim();
  var q = _statMenuNorm(raw);
  var searching = !!q;
  var panel = document.getElementById('statCatPanel');
  if (panel) panel.classList.toggle('is-searching', searching);
  var secciones = _statMenuSecciones;
  var keys = Object.keys(secciones);
  var totalMatches = 0;
  keys.forEach(function(key) {
    var group = document.querySelector('.stat-cat-group[data-seccion="' + key + '"]');
    var rows = group ? group.querySelectorAll('.stat-cat-row') : [];
    var matches = 0;
    rows.forEach(function(row) {
      var name = row.dataset.nombre || '';
      var match = !searching || _statMenuNorm(name).indexOf(q) !== -1;
      row.hidden = !match;
      if (match) matches++;
      var label = row.querySelector('.stat-cat-row-label');
      if (label) label.innerHTML = searching && match ? _statMenuLabelHtml(name, q) : escapeHtml(name);
    });
    if (group) group.hidden = searching ? matches === 0 : key !== _statMenuActiveCat;
    if (searching) totalMatches += matches;
    var navBtn = document.querySelector('.stat-cat-nav-btn[data-seccion="' + key + '"]');
    if (navBtn) {
      if (!searching && key === _statMenuActiveCat) navBtn.setAttribute('aria-current', 'true');
      else navBtn.removeAttribute('aria-current');
    }
  });
  var edaBtn = document.querySelector('.stat-cat-eda');
  var edaMatch = !searching || _statMenuNorm('análisis exploratorio eda').indexOf(q) !== -1;
  if (edaBtn) edaBtn.hidden = !edaMatch;
  var titleEl = document.getElementById('statPanelTitle');
  var descEl = document.getElementById('statPanelDesc');
  var countEl = document.getElementById('statPanelCount');
  var quickEl = document.getElementById('statCatQuick');
  var emptyEl = document.getElementById('statCatEmpty');
  if (searching) {
    if (titleEl) titleEl.textContent = 'Resultados';
    if (descEl) descEl.textContent = raw ? 'Coincidencias en todas las categorías para “' + raw + '”.' : '';
    if (countEl) countEl.textContent = totalMatches + (totalMatches === 1 ? ' prueba' : ' pruebas');
    if (quickEl) quickEl.hidden = true;
    if (emptyEl) emptyEl.hidden = totalMatches > 0 || edaMatch;
  } else {
    var sec = secciones[_statMenuActiveCat];
    if (titleEl) titleEl.textContent = sec ? sec.label : 'Catálogo de análisis';
    if (descEl) descEl.textContent = sec ? sec.description : '';
    if (countEl) countEl.textContent = sec ? sec.options.length + ' pruebas' : '';
    if (quickEl) quickEl.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
  }
}

function selectStatCategory(seccionKey) {
  if (!_statMenuSecciones[seccionKey]) return;
  _statMenuActiveCat = seccionKey;
  var search = document.getElementById('statMenuSearch');
  if (search && search.value) search.value = '';
  _actualizarMenuAnalisis('');
  var panel = document.getElementById('statCatPanel');
  if (panel) panel.scrollTop = 0;
}

function statMenuQuickSelect(modo) {
  var key = _statMenuActiveCat;
  if (!key || !_statMenuSecciones[key]) return;
  var marcar = modo === 'all';
  var data = getDataForEjecutarAnalisis();
  var omitidos = [];
  document.querySelectorAll('.child-check[data-seccion="' + key + '"]').forEach(function(chk) {
    if (marcar && data) {
      var req = _requisitosEstadistico(chk.dataset.nombre, data);
      if (!req.ok) {
        chk.checked = false;
        omitidos.push(chk.dataset.nombre + ' (' + req.motivo + ')');
        return;
      }
    }
    chk.checked = marcar;
  });
  updateParentCheck(key);
  updateBadge(key);
  analisisSelectedCategory = key;
  analisisResultContent = null;
  if (currentPage === 'analisis') {
    leftPaneBody.innerHTML = leftPanels.analisis();
    rightPaneBody.innerHTML = rightPanels.analisis();
    updateColumnAnalysisSummary();
  }
  if (marcar) {
    var needConfig = [];
    document.querySelectorAll('.child-check[data-seccion="' + key + '"]:checked').forEach(function(chk) {
      var n = chk.dataset.nombre;
      if (HYPOTHESIS_SET.has(n) && !StateManager.getHypothesisConfig(n)) needConfig.push(n);
    });
    if (needConfig.length > 0) _showModalSequence(needConfig, 0);
  }
  if (omitidos.length) showToast('⚠️ No se cargó: ' + omitidos.join('; '), true);
  syncActiveStatsFromDOM();
}

function clearStatMenuSelection() {
  var secciones = {};
  document.querySelectorAll('.child-check:checked').forEach(function(chk) {
    chk.checked = false;
    if (chk.dataset.seccion) secciones[chk.dataset.seccion] = true;
  });
  Object.keys(secciones).forEach(function(sec) {
    updateParentCheck(sec);
    updateBadge(sec);
  });
  analisisResultContent = null;
  analisisSelectedTest = null;
  if (currentPage === 'analisis') {
    leftPaneBody.innerHTML = leftPanels.analisis();
    rightPaneBody.innerHTML = rightPanels.analisis();
    updateColumnAnalysisSummary();
  }
  syncActiveStatsFromDOM();
  _actualizarMenuFooter();
}

function buildStatAnalysisMenu() {
  if (typeof getSeccionesSidebar === 'undefined') return;
  var dropdown = document.getElementById('statAnalysisDropdown');
  if (!dropdown) return;

  var secciones = getSeccionesSidebar();
  _statMenuSecciones = secciones;
  var keys = Object.keys(secciones);
  if (keys.indexOf(_statMenuActiveCat) === -1) {
    _statMenuActiveCat = (analisisSelectedCategory && secciones[analisisSelectedCategory])
      ? analisisSelectedCategory : (keys[0] || '');
  }

  var html = '<div class="stat-cat-menu">';
  html += '<div class="stat-cat-search"><label class="stat-cat-search-label">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
    + '<input id="statMenuSearch" class="stat-cat-search-input" type="search" placeholder="Buscar en todo el catálogo…" autocomplete="off" aria-label="Buscar prueba">'
    + '<kbd id="statMenuHint" class="stat-cat-kbd">/</kbd>'
    + '</label></div>';

  html += '<div class="stat-cat-body">';
  html += '<nav class="stat-cat-nav" aria-label="Categorías de análisis">';
  html += '<button type="button" class="stat-cat-eda" data-stat-item="1" onclick="runEDA()">'
    + _statMenuIcon('eda') + '<span>Análisis Exploratorio (EDA)</span></button>';
  keys.forEach(function(key) {
    var sec = secciones[key];
    var total = sec.options.length;
    html += '<div class="stat-cat-nav-item" data-seccion="' + key + '">';
    html += '<button type="button" class="stat-cat-nav-btn" data-seccion="' + key + '" onclick="selectStatCategory(\'' + _jsAttr(key) + '\')">'
      + _statMenuIcon(key, sec.icon)
      + '<span class="stat-cat-nav-name">' + escapeHtml(sec.label) + '</span>'
      + '<span class="stat-cat-count" id="badge-' + key + '">0/' + total + '</span>'
      + '</button>';
    html += '<input type="checkbox" class="stat-check parent-check stat-cat-parent" id="chk-parent-' + key + '" data-seccion="' + key + '" aria-label="Seleccionar todos los tests de ' + _attr(sec.label) + '" onclick="onParentCheck(event,\'' + _jsAttr(key) + '\')">';
    html += '</div>';
  });
  html += '</nav>';

  html += '<section class="stat-cat-panel" id="statCatPanel" aria-live="polite">';
  html += '<div class="stat-cat-panel-head"><div class="stat-cat-panel-heading">'
    + '<h2 class="stat-cat-panel-title" id="statPanelTitle"></h2>'
    + '<p class="stat-cat-panel-desc"><span id="statPanelDesc"></span> <span class="stat-cat-panel-count" id="statPanelCount"></span></p>'
    + '</div><div class="stat-cat-quick" id="statCatQuick">'
    + '<button type="button" class="stat-cat-link" onclick="statMenuQuickSelect(\'all\')">Seleccionar todo</button>'
    + '<button type="button" class="stat-cat-link" onclick="statMenuQuickSelect(\'none\')">Ninguno</button>'
    + '</div></div>';
  html += '<div class="stat-cat-groups">';
  keys.forEach(function(key) {
    var sec = secciones[key];
    var active = key === _statMenuActiveCat;
    html += '<div class="stat-cat-group" data-seccion="' + key + '"' + (active ? '' : ' hidden') + '>';
    html += '<div class="stat-cat-group-title">' + escapeHtml(sec.label) + '</div>';
    sec.options.forEach(function(nombre) {
      var cfg = getEstadisticoConfig(nombre);
      var id = 'chk-' + key + '-' + nombre.replace(/[^a-zA-Z0-9]/g, '_');
      var nombreEsc = _jsAttr(nombre);
      var meta = _statMenuMeta(cfg);
      html += '<div class="stat-cat-row" role="menuitem" data-stat-item="1" data-seccion="' + key + '" data-nombre="' + _attr(nombre) + '" onclick="onSubitemClick(event,\'' + nombreEsc + '\',\'' + _jsAttr(key) + '\')">'
        + '<span class="stat-cat-row-label">' + escapeHtml(nombre) + '</span>'
        + (meta ? '<span class="stat-cat-row-meta">' + escapeHtml(meta) + '</span>' : '')
        + '<input type="checkbox" class="stat-check child-check" id="' + id + '" data-nombre="' + _attr(nombre) + '" data-seccion="' + key + '" onclick="onChildCheck(event,\'' + _jsAttr(key) + '\')">'
        + '</div>';
    });
    html += '</div>';
  });
  html += '</div>';
  html += '<div class="stat-cat-empty" id="statCatEmpty" hidden>Sin coincidencias</div>';
  html += '</section></div>';

  html += '<div class="stat-cat-foot">'
    + '<span class="stat-cat-status" id="statMenuStatus">Ninguna seleccionada</span>'
    + '<button type="button" class="stat-cat-link" id="statMenuClear" onclick="clearStatMenuSelection()" hidden>Limpiar</button>'
    + '</div>';
  html += '</div>';

  dropdown.innerHTML = html;

  var search = document.getElementById('statMenuSearch');
  if (search) {
    search.addEventListener('input', function() {
      _actualizarMenuAnalisis(this.value);
      var panel = document.getElementById('statCatPanel');
      if (panel) panel.scrollTop = 0;
    });
    search.addEventListener('focus', function() {
      var hint = document.getElementById('statMenuHint');
      if (hint) hint.textContent = 'Esc';
    });
    search.addEventListener('blur', function() {
      var hint = document.getElementById('statMenuHint');
      if (hint) hint.textContent = '/';
    });
  }

  if (!window.__statMenuKeysBound) {
    window.__statMenuKeysBound = true;
    document.addEventListener('keydown', function(e) {
      var dropdownEl = document.getElementById('statAnalysisDropdown');
      var item = dropdownEl && dropdownEl.closest('.menu-item');
      if (!item || !item.classList.contains('open')) return;
      var input = document.getElementById('statMenuSearch');
      if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement && document.activeElement.tagName) || '') && !(document.activeElement && document.activeElement.isContentEditable)) {
        if (input) { e.preventDefault(); input.focus(); }
      } else if (e.key === 'Escape') {
        if (input && input.value) {
          input.value = '';
          _actualizarMenuAnalisis('');
        } else {
          _statMenuClose();
          if (input) input.blur();
        }
      }
    });
  }

  // Restaurar checks guardados
  var saved = null;
  if (typeof StateManager !== 'undefined' && StateManager.getActiveStats) {
    saved = StateManager.getActiveStats();
  }
  if ((!saved || !saved.length)) {
    try {
      var raw = localStorage.getItem('sigmaPro_selectedStats');
      if (raw) { var p = JSON.parse(raw); if (Array.isArray(p) && p.length) saved = p; }
    } catch(e) {}
  }
  if (saved && saved.length) {
    var savedSet = {};
    saved.forEach(function(n) { savedSet[n] = true; });
    dropdown.querySelectorAll('.child-check').forEach(function(chk) {
      if (savedSet[chk.dataset.nombre]) chk.checked = true;
    });
  }
  keys.forEach(function(key) {
    updateParentCheck(key);
    updateBadge(key);
  });
  _actualizarMenuAnalisis('');
  dropdown.addEventListener('mousedown', function(e) { e.stopPropagation(); });
}

// ── Click en checkbox hijo ──
function onChildCheck(event, seccionKey) {
  event.stopPropagation();
  var chk = event.target;
  var justChecked = chk.checked;
  var nombre = chk.dataset.nombre;
  if (justChecked) {
    var req = _requisitosEstadistico(nombre);
    if (!req.ok) {
      chk.checked = false;
      analisisResultContent = null;
      updateParentCheck(seccionKey);
      updateBadge(seccionKey);
      if (currentPage === 'analisis') rightPaneBody.innerHTML = rightPanels.analisis();
      syncActiveStatsFromDOM();
      showToast('⚠️ ' + nombre + ': ' + req.motivo, true);
      return;
    }
  }
  analisisResultContent = null;
  updateParentCheck(seccionKey);
  updateBadge(seccionKey);
  if (currentPage === 'analisis') {
    rightPaneBody.innerHTML = rightPanels.analisis();
  }
  if (justChecked && HYPOTHESIS_SET.has(nombre) && !StateManager.getHypothesisConfig(nombre)) {
    _mostrarModalConfigTest(nombre, function() {});
  }
  if (justChecked && PARAM_CONFIG_SET.has(nombre) && !StateManager.getParamConfig(nombre)) {
    _mostrarModalParamConfig(nombre, function() {});
  }
  syncActiveStatsFromDOM();
}

function onParentCheck(event, seccionKey) {
  event.stopPropagation();
  var parentChk = document.getElementById('chk-parent-' + seccionKey);
  var checked = parentChk.checked;
  var data = getDataForEjecutarAnalisis();
  var omitidos = [];
  var children = document.querySelectorAll('.child-check[data-seccion="' + seccionKey + '"]');
  var todosValidosYaMarcados = checked && !!data;
  children.forEach(function(chk) {
    if (checked && data) {
      var req = _requisitosEstadistico(chk.dataset.nombre, data);
      if (!req.ok) {
        chk.checked = false;
        omitidos.push(chk.dataset.nombre + ' (' + req.motivo + ')');
        return;
      }
      if (!chk.checked) todosValidosYaMarcados = false;
    }
    chk.checked = checked;
  });
  if (todosValidosYaMarcados) {
    // Segundo clic sobre un grupo ya cargado (quedó partial por tests omitidos):
    // deselecciona todo en vez de intentar marcar de nuevo.
    children.forEach(function(chk) { chk.checked = false; });
    checked = false;
    omitidos = [];
  }
  updateParentCheck(seccionKey);
  updateBadge(seccionKey);

  analisisSelectedCategory = seccionKey;
  analisisResultContent = null;

  if (currentPage === 'analisis') {
    leftPaneBody.innerHTML = leftPanels.analisis();
    rightPaneBody.innerHTML = rightPanels.analisis();
    updateColumnAnalysisSummary();
  }

  if (checked) {
    var needConfig = [];
    document.querySelectorAll('.child-check[data-seccion="' + seccionKey + '"]').forEach(function(chk) {
      if (!chk.checked) return;
      var n = chk.dataset.nombre;
      if (HYPOTHESIS_SET.has(n) && !StateManager.getHypothesisConfig(n)) {
        needConfig.push(n);
      }
    });
    if (needConfig.length > 0) {
      _showModalSequence(needConfig, 0);
    }
  }
  if (omitidos.length) showToast('⚠️ No se cargó: ' + omitidos.join('; '), true);
  syncActiveStatsFromDOM();
}

function _showModalSequence(tests, index) {
  if (index >= tests.length) return;
  _mostrarModalConfigTest(tests[index], function() {
    _showModalSequence(tests, index + 1);
  });
}

// ── Actualizar estado del padre según hijos ──
function updateParentCheck(seccionKey) {
  var parentChk = document.getElementById('chk-parent-' + seccionKey);
  if (!parentChk) return;
  var children = document.querySelectorAll(
    '.child-check[data-seccion="' + seccionKey + '"]'
  );
  var total    = children.length;
  var checked  = Array.from(children).filter(function(c){ return c.checked; }).length;

  parentChk.classList.remove('partial');
  if (checked === 0) {
    parentChk.checked = false;
  } else if (checked === total) {
    parentChk.checked = true;
  } else {
    parentChk.checked = false;
    parentChk.classList.add('partial'); // estado intermedio
  }
}

// ── Badge con contador de seleccionados en la categoría ──
function updateBadge(seccionKey) {
  var badge = document.getElementById('badge-' + seccionKey);
  var all = document.querySelectorAll('.child-check[data-seccion="' + seccionKey + '"]');
  if (badge) {
    var checked = Array.from(all).filter(function(c){ return c.checked; }).length;
    badge.textContent = checked + '/' + all.length;
    badge.classList.toggle('has', checked > 0);
  }
  _actualizarMenuFooter();
}

// ── Click en el texto del subitem — ejecuta Y marca el checkbox ──
function onSubitemClick(event, nombre, seccionKey) {
  if (event.target.classList.contains('stat-check')) { return; }

  // 1. Marcar checkbox
  var id = 'chk-' + seccionKey + '-' + nombre.replace(/[^a-zA-Z0-9]/g, '_');
  var chk = document.getElementById(id);
  if (chk && !chk.checked) {
    var req = _requisitosEstadistico(nombre);
    if (!req.ok) {
      showToast('⚠️ ' + nombre + ': ' + req.motivo, true);
      return;
    }
  }
  var justChecked = false;
  if (chk) {
    chk.checked = !chk.checked;
    justChecked = chk.checked;
    updateParentCheck(seccionKey);
    updateBadge(seccionKey);
  }

  // 2. Modal de configuración si aplica
  if (justChecked && HYPOTHESIS_SET.has(nombre) && !StateManager.getHypothesisConfig(nombre)) {
    _mostrarModalConfigTest(nombre, function() {});
  }
  if (justChecked && PARAM_CONFIG_SET.has(nombre) && !StateManager.getParamConfig(nombre)) {
    _mostrarModalParamConfig(nombre, function() {});
  }

  // 3. Actualizar estado global y limpiar resultado previo
  analisisSelectedCategory = seccionKey;
  analisisSelectedTest = nombre;
  analisisResultContent = null;

  // 4. Si NO estamos en análisis, navegar primero
  if (currentPage !== 'analisis') {
    loadPage('analisis');
  } else {
    // Solo actualizar el sidebar izquierdo sin tocar el panel derecho
    leftPaneBody.innerHTML = leftPanels.analisis();
    updateColumnAnalysisSummary();
  }

  // 5. Mostrar cards en panel derecho
  rightPaneBody.innerHTML = rightPanels.analisis();
  syncActiveStatsFromDOM();
}

// ── Auth + Initial load ──
var _initRetries = 0;
function _initIndexxApp() {
  if (typeof Auth === 'undefined') {
    if (++_initRetries > 300) {
      console.error("Auth module failed to load after 300 retries. Check script loading order.");
      return;
    }
    setTimeout(_initIndexxApp, 50); return;
  }
  // Migrar hypothesisConfig antiguos (pre-fix columnas X/Y)
  try {
    var oldCfg = StateManager && StateManager.getHypothesisConfig && StateManager.getAllHypothesisConfig();
    if (oldCfg) {
      for (var key in oldCfg) {
        if (oldCfg.hasOwnProperty(key)) {
          var c = oldCfg[key];
          if (c && !c.columnaX && !c.columnaY && c.categoricalCols && c.numericCol) {
            var estadCfg = getEstadisticoConfig(key);
            if (estadCfg && (estadCfg.seccion === 'correlacion' || estadCfg.seccion === 'regresion')) {
              StateManager.clearHypothesisConfig(key);
            }
          }
        }
      }
    }
  } catch(e) { console.warn('Migración hypothesisConfig:', e); }
  Auth.init({
    onLogin: function(session) {
      _restoreAllData();
      // Aislamiento por usuario: recargar galería y modelo del espacio propio
      // (init de viz/modelo pudo cargar legacy antes del login).
      try { if (typeof _V_loadGallery === 'function') { _V_loadGallery(); if (typeof vizRefreshGallery === 'function') vizRefreshGallery(); } } catch (e) {}
      try { if (typeof ModeloEstadistico !== 'undefined' && ModeloEstadistico.getInstance) { var _mi = ModeloEstadistico.getInstance(); if (_mi && typeof _mi.reload === 'function') _mi.reload(); } } catch (e) {}
      try { if (typeof updateDatasetOwnerBanner === 'function') updateDatasetOwnerBanner(); } catch (e) {}
      var allowed = typeof _getAllowedPages === 'function' ? _getAllowedPages() : [];
      if (allowed.length) {
        document.querySelectorAll('.snav-card[data-page]').forEach(function(el){
          el.style.display = allowed.indexOf(el.dataset.page) !== -1 ? '' : 'none';
        });
        // Sin páginas de admin se oculta la sección completa (antes ocultaba
        // por error el primer título y quedaba la tarjeta vacía).
        var adminSec = document.querySelector('.snav-group[aria-label="Administración"]');
        if (adminSec) {
          var hasAdminPages = (typeof SIGMA_PAGES !== 'undefined' ? SIGMA_PAGES : []).some(function(p) {
            return p.group === 'admin' && allowed.indexOf(p.id) !== -1;
          });
          adminSec.style.display = hasAdminPages ? '' : 'none';
        }
      }
      buildRibbonNavPopup();
      var _lastPage = 'datos';
      try {
        var _lp = _storageScope().sGet('sigmaPro_lastPage');
        if (_lp) _lastPage = JSON.parse(_lp) || 'datos';
      } catch (e) {}
      loadPage(_lastPage);
      // FASE 2 — aviso de documentos pendientes de firma (no bloquea login)
      try { if (typeof firmaNotifyPending === 'function') firmaNotifyPending(); } catch (e) {}
    },
    onLogout: function() {
      // Cambio de cuenta: limpiar memoria (el espacio ya se autoguardó por
      // usuario). Sin escrituras a storage aquí: la sesión ya se cerró y las
      // claves resolverían a legacy.
      try { if (typeof resetTrabajoMemoryToDefault === 'function') resetTrabajoMemoryToDefault(); } catch (e) {}
      try { if (typeof updateDatasetOwnerBanner === 'function') updateDatasetOwnerBanner(); } catch (e) {}
    }
  });
}

// ════════════════════════════════════════════════════════════════
// COLUMN EXCLUSION MODAL
// ════════════════════════════════════════════════════════════════

function showColumnExclusionModal() {
  var sheet = getCurrentSheet();
  if (!sheet) { showToast('No hay dataset activo'); return; }
  var headers = sheet.headers;
  if (!headers || headers.length === 0) { showToast('El dataset no tiene columnas'); return; }

  var excluded = columnAnalysisConfig.excludeColumns || [];

  function toggleCol(col, checked) {
    if (checked) {
      if (excluded.indexOf(col) === -1) excluded.push(col);
    } else {
      var idx = excluded.indexOf(col);
      if (idx !== -1) excluded.splice(idx, 1);
    }
    columnAnalysisConfig.excludeColumns = excluded;
    _saveColumnAnalysisConfig();
    _renderExclusionList();
    _renderExcludedTags();
    _updateSidebarExcludedTags();
  }

  function isExcluded(col) { return excluded.indexOf(col) !== -1; }

  function _renderExcludedTags() {
    var el = document.getElementById('colExcTags');
    if (!el) return;
    if (excluded.length === 0) {
      el.innerHTML = '<span style="color:var(--text-faint);font-size:11px">Ninguna columna excluida</span>';
      return;
    }
    el.innerHTML = excluded.map(function(col) {
      return '<span style="display:inline-flex;align-items:center;gap:3px;background:rgba(255,80,80,0.15);color:var(--danger,#e74c3c);padding:2px 8px;border-radius:4px;font-size:11px;font-weight:500">' +
        escapeHtml(col) +
        '<span style="cursor:pointer;font-size:13px;line-height:1;opacity:0.7;hover:opacity:1" onclick="var ex=columnAnalysisConfig.excludeColumns;var i=ex.indexOf(\'' + _jsAttr(col) + '\');if(i!==-1){ex.splice(i,1);_saveColumnAnalysisConfig();showColumnExclusionModal();}">&times;</span>' +
      '</span>';
    }).join('');
  }

  function _renderExclusionList() {
    var el = document.getElementById('colExcList');
    if (!el) return;
    var query = (document.getElementById('colExcSearch') || {}).value || '';
    var q = query.toLowerCase().trim();

    var filtered = headers.filter(function(h) {
      return !q || h.toLowerCase().indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      el.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-faint);font-size:12px">No hay columnas que coincidan</div>';
      return;
    }

    el.innerHTML = filtered.map(function(h) {
      var exc = isExcluded(h);
      return '<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;cursor:pointer;transition:background 0.15s;background:' + (exc ? 'rgba(255,80,80,0.08)' : 'transparent') + ';hover:background:var(--item-hover-bg,rgba(255,255,255,0.05))" onclick="var cb=document.getElementById(\'colExc_' + h.replace(/[^a-zA-Z0-9]/g,'_') + '\');if(cb){cb.checked=!cb.checked;cb.onchange();}">' +
        '<input type="checkbox" id="colExc_' + h.replace(/[^a-zA-Z0-9]/g,'_') + '" ' + (exc ? 'checked' : '') + ' onchange="toggleCol(\'' + _jsAttr(h) + '\', this.checked)" style="accent-color:var(--danger,#e74c3c);width:14px;height:14px;cursor:pointer;flex-shrink:0">' +
        '<span style="flex:1;font-size:12px;color:' + (exc ? 'var(--danger,#e74c3c)' : 'var(--text-primary)') + ';font-weight:' + (exc ? '500' : '400') + ';text-decoration:' + (exc ? 'line-through' : 'none') + '">' + escapeHtml(h) + '</span>' +
        (exc ? '<span style="font-size:9px;color:var(--danger,#e74c3c);font-weight:600">EXCLUIDA</span>' : '<span style="font-size:9px;color:var(--accent);font-weight:500">INCLUIDA</span>') +
      '</div>';
    }).join('');
  }

  function selectAll(exclude) {
    headers.forEach(function(h) {
      var idx = excluded.indexOf(h);
      if (exclude && idx === -1) excluded.push(h);
      if (!exclude && idx !== -1) excluded.splice(idx, 1);
    });
    columnAnalysisConfig.excludeColumns = excluded;
    _saveColumnAnalysisConfig();
    _renderExclusionList();
    _renderExcludedTags();
    _updateSidebarExcludedTags();
  }

  var countExcluded = excluded.length;
  var html = '<div class="modal-overlay" id="colExcOverlay" onclick="var m=document.getElementById(\'colExcOverlay\');if(m)m.remove()">' +
    '<div class="modal-box" style="max-width:480px;width:90%;max-height:85vh;display:flex;flex-direction:column;padding:0" onclick="event.stopPropagation()">' +
      // ── Header ──
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid var(--border)">' +
        '<div>' +
          '<strong style="font-size:14px">🚫 Excluir columnas</strong>' +
          '<span style="font-size:11px;color:var(--text-faint);margin-left:10px" id="colExcCounter">' + countExcluded + ' excluidas</span>' +
        '</div>' +
        '<button class="modal-close" onclick="var m=document.getElementById(\'colExcOverlay\');if(m)m.remove()" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--text-faint);padding:0;line-height:1">✕</button>' +
      '</div>' +
      // ── Tags bar ──
      '<div style="padding:8px 18px;border-bottom:1px solid var(--border);min-height:28px;display:flex;flex-wrap:wrap;align-items:center;gap:4px" id="colExcTags"></div>' +
      // ── Search ──
      '<div style="padding:8px 18px;border-bottom:1px solid var(--border)">' +
        '<input type="text" id="colExcSearch" placeholder="Buscar columna..." oninput="_renderExclusionList()" style="width:100%;padding:6px 10px;border:1px solid var(--border);border-radius:6px;background:var(--bg-input,var(--bg-panel));color:var(--text-primary);font-size:12px;outline:none;box-sizing:border-box">' +
      '</div>' +
      // ── Quick actions ──
      '<div style="padding:6px 18px;display:flex;gap:8px;border-bottom:1px solid var(--border)">' +
        '<button class="btn btn-secondary" style="font-size:10px;padding:3px 10px" onclick="selectAll(true)">Excluir todas</button>' +
        '<button class="btn btn-secondary" style="font-size:10px;padding:3px 10px" onclick="selectAll(false)">Incluir todas</button>' +
      '</div>' +
      // ── Column list ──
      '<div style="flex:1;overflow-y:auto;padding:8px 18px 12px" id="colExcList"></div>' +
      // ── Footer ──
      '<div style="padding:10px 18px;border-top:1px solid var(--border);display:flex;gap:8px;justify-content:flex-end">' +
        '<button class="btn btn-primary" onclick="var m=document.getElementById(\'colExcOverlay\');if(m)m.remove();_updateSidebarExcludedTags();_updateColumnAnalysisSummary()">Cerrar</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  showModalRaw(html);
  _renderExcludedTags();
  _renderExclusionList();
}

function _updateSidebarExcludedTags() {
  var el = document.getElementById('analisisExcludedTags');
  if (!el) return;
  var excluded = columnAnalysisConfig.excludeColumns || [];
  if (excluded.length === 0) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = excluded.map(function(col) {
    return '<span style="display:inline-flex;align-items:center;gap:2px;background:rgba(255,80,80,0.12);color:var(--danger,#e74c3c);padding:1px 6px;border-radius:3px;font-size:9px;font-weight:500">' +
      escapeHtml(col) +
      '<span style="cursor:pointer;font-size:11px;line-height:1;opacity:0.6" onclick="var ex=columnAnalysisConfig.excludeColumns;var i=ex.indexOf(\'' + _jsAttr(col) + '\');if(i!==-1){ex.splice(i,1);_saveColumnAnalysisConfig();_updateSidebarExcludedTags();_updateColumnAnalysisSummary();}">&times;</span>' +
    '</span>';
  }).join('');
}

function _updateColumnAnalysisSummary() {
  var el = document.getElementById('analisisStatNumeric');
  if (!el) return;
  var sheet = getCurrentSheet();
  if (!sheet) return;
  var analysis = window.StatsUtils ? StatsUtils.analyzeColumns({ headers: sheet.headers, data: sheet.rows }) : [];
  var numeric = analysis.filter(function(c) { return c.viable; }).length;
  el.textContent = numeric + '/' + analysis.length;
}
