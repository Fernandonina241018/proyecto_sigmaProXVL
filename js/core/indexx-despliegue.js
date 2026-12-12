// ════════════════════════════════════════════════════════════════
// indexx-despliegue.js — Fase 2: panel admin de configuración de
// despliegue (CORS, cookie, WebAuthn y ML).
//
// Flujo: revisar → editar → validar (sin guardar) → aplicar.
// Cada paso y cada campo tiene su ayuda visible para evitar errores.
// ════════════════════════════════════════════════════════════════
var DespliegueUI = (function () {
  'use strict';

  var _current = null;
  var _defaults = null;
  var _validated = false;
  var _busy = false;
  var _migrationTimer = null;
  var _migrationId = null;

  function _el(id) { return document.getElementById(id); }
  function _token() {
    try { return (typeof Auth !== 'undefined' && Auth.getToken) ? (Auth.getToken() || '') : ''; } catch (e) { return ''; }
  }
  function _headers() {
    var h = { 'Content-Type': 'application/json' };
    var t = _token();
    if (t) h.Authorization = 'Bearer ' + t;
    return h;
  }
  async function _api(method, path, body) {
    var opts = { method: method, credentials: 'include', headers: _headers() };
    if (body !== undefined) opts.body = JSON.stringify(body);
    var res = await fetchWithTimeout(API_URL + path, opts, 20000);
    var data = {};
    try { data = await res.json(); } catch (e) { /* respuesta sin JSON */ }
    if (!res.ok) {
      var err = new Error(data.error || ('HTTP ' + res.status));
      err.data = data;
      throw err;
    }
    return data;
  }

  function _status(text, tone) {
    var el = _el('depStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'dep-status' + (tone ? ' dep-status-' + tone : '');
  }
  function _setApply(ok) {
    _validated = !!ok;
    var b = _el('depApply');
    if (b) b.disabled = _busy || !_validated;
  }
  function _setBusy(v) {
    _busy = !!v;
    ['depReload', 'depValidate', 'depApply', 'depMigrate'].forEach(function (id) {
      var b = _el(id);
      if (b) b.disabled = _busy || (id === 'depApply' && !_validated);
    });
  }

  function _renderCurrent() {
    var box = _el('depCurrent');
    if (!box) return;
    box.textContent = '';
    if (!_current) { box.textContent = '—'; return; }
    var items = [
      ['CORS', (_current.corsOrigins || []).join(', ')],
      ['Cookie', _current.cookieSameSite],
      ['WebAuthn RP', _current.webauthnRpId],
      ['WebAuthn orígenes', (_current.webauthnOrigins || []).join(', ')],
      ['ML', _current.mlServiceUrl],
    ];
    items.forEach(function (pair) {
      var d = document.createElement('div');
      d.className = 'dep-current-item';
      var b = document.createElement('b');
      b.textContent = pair[0];
      var s = document.createElement('span');
      s.textContent = pair[1] || '—';
      d.appendChild(b);
      d.appendChild(s);
      box.appendChild(d);
    });
    var src = _el('depSource');
    if (src) {
      var same = _defaults && JSON.stringify(_current) === JSON.stringify(_defaults);
      src.textContent = same ? 'env' : 'override';
      src.title = same ? 'Usando valores de variables de entorno' : 'Hay valores guardados en deployment_settings';
    }
  }

  function _fillForm(s) {
    if (!s) return;
    var set = function (id, value) { var el = _el(id); if (el) el.value = value; };
    set('depCors', (s.corsOrigins || []).join('\n'));
    set('depCookie', s.cookieSameSite || 'none');
    set('depRpId', s.webauthnRpId || '');
    set('depWaOrigins', (s.webauthnOrigins || []).join('\n'));
    set('depMl', s.mlServiceUrl || '');
  }

  function _readList(id) {
    var el = _el(id);
    if (!el) return [];
    return String(el.value || '').split(/[\n,]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function _payload(includeDb) {
    var p = {
      corsOrigins: _readList('depCors'),
      cookieSameSite: (_el('depCookie') || {}).value || 'none',
      webauthnRpId: ((_el('depRpId') || {}).value || '').trim(),
      webauthnOrigins: _readList('depWaOrigins'),
      mlServiceUrl: ((_el('depMl') || {}).value || '').trim(),
    };
    if (includeDb) {
      var db = ((_el('depDbUrl') || {}).value || '').trim();
      if (db) p.databaseUrl = db;
    }
    return p;
  }

  function _renderChecks(data) {
    var box = _el('depChecks');
    if (!box) return;
    box.textContent = '';
    (data && data.checks ? data.checks : []).forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'dep-check ' + (c.ok ? 'ok' : 'bad');
      var icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = c.ok ? '✅' : '❌';
      var tx = document.createElement('div');
      var title = document.createElement('b');
      title.textContent = c.name;
      tx.appendChild(title);
      var detail = document.createElement('div');
      detail.className = 'dep-help';
      var parts = [];
      if (c.errors && c.errors.length) parts.push(c.errors.join(' · '));
      if (c.error) parts.push(c.error);
      if (c.tables != null) parts.push(c.tables + ' tablas');
      if (c.latencyMs != null) parts.push(c.latencyMs + ' ms');
      detail.textContent = parts.join(' · ') || (c.ok ? 'OK' : 'Error');
      tx.appendChild(detail);
      row.appendChild(icon);
      row.appendChild(tx);
      box.appendChild(row);
    });
  }

  function _renderWarnings(list) {
    var box = _el('depWarnings');
    if (!box) return;
    box.textContent = '';
    (list || []).forEach(function (w) {
      var d = document.createElement('div');
      d.className = 'dep-warning';
      d.textContent = '⚠️ ' + w;
      box.appendChild(d);
    });
  }

  async function refresh() {
    if (_busy) return;
    _setBusy(true);
    _setApply(false);
    _status('Leyendo la configuración actual…');
    try {
      var data = await _api('GET', '/api/admin/deployment');
      _current = data.settings || {};
      _defaults = data.defaults || {};
      _renderCurrent();
      _fillForm(_current);
      _renderChecks({ checks: [] });
      _renderWarnings([]);
      _status('Paso 1 listo: revisa los valores actuales. Luego edita y valida.', 'ok');
    } catch (e) {
      _status('No se pudo leer la configuración: ' + e.message, 'bad');
    } finally {
      _setBusy(false);
      _setApply(false);
    }
  }

  async function validate() {
    if (_busy) return;
    _setBusy(true);
    _setApply(false);
    _status('Validando… no se guarda nada todavía.');
    try {
      var data = await _api('POST', '/api/admin/deployment/validate', _payload(true));
      _renderChecks(data);
      _setApply(!!data.ok);
      _status(data.ok
        ? 'Paso 3 listo: validación correcta. Puedes aplicar.'
        : 'Validación con errores. Corrige los campos marcados y vuelve a validar.', data.ok ? 'ok' : 'bad');
    } catch (e) {
      _renderChecks(e.data || { checks: [] });
      _status('Validación con errores: ' + e.message, 'bad');
    } finally {
      _setBusy(false);
    }
  }

  async function apply() {
    if (_busy || !_validated) return;
    var ok = confirm('¿Aplicar esta configuración?\n\nQuedará guardada en deployment_settings y registrada en auditoría. Si cambias WebAuthn, las passkeys existentes pueden dejar de funcionar.');
    if (!ok) return;
    _setBusy(true);
    _status('Aplicando configuración…');
    try {
      var data = await _api('POST', '/api/admin/deployment/apply', _payload(false));
      _current = data.settings || _current;
      _renderCurrent();
      _fillForm(_current);
      _renderWarnings(data.warnings || []);
      _setApply(false);
      _status('Paso 4 listo: configuración aplicada y auditada.', 'ok');
      if (typeof showToast === 'function') showToast('Configuración aplicada');
    } catch (e) {
      _status('No se aplicó: ' + e.message, 'bad');
    } finally {
      _setBusy(false);
    }
  }

  function _stopMigrationPoll() {
    if (_migrationTimer) { clearInterval(_migrationTimer); _migrationTimer = null; }
  }

  function _renderMigration(job) {
    var statusEl = _el('depMigrateStatus');
    var resultEl = _el('depMigrateResult');
    if (!statusEl || !resultEl) return;
    resultEl.textContent = '';
    if (!job) {
      statusEl.className = 'dep-status';
      statusEl.textContent = 'Sin migración en curso.';
      return;
    }
    var tone = job.status === 'success' ? 'ok' : (job.status === 'error' ? 'bad' : 'warn');
    statusEl.className = 'dep-status dep-status-' + tone;
    statusEl.textContent = job.status === 'success'
      ? 'Migración completada y verificada.'
      : (job.status === 'error' ? 'Migración fallida: ' + (job.error || 'error') : 'Migrando… ' + (job.phase || '') + (job.detail ? ' · ' + job.detail : ''));
    if (job.status === 'success' && job.result) {
      var box = document.createElement('div');
      box.className = 'dep-checks';
      Object.keys(job.result.tables || {}).sort().forEach(function (t) {
        var row = document.createElement('div');
        row.className = 'dep-check ok';
        var icon = document.createElement('span');
        icon.textContent = '✅';
        var tx = document.createElement('div');
        var b = document.createElement('b');
        b.textContent = t;
        var d = document.createElement('div');
        d.className = 'dep-help';
        d.textContent = (job.result.tables[t] || 0) + ' filas';
        tx.appendChild(b); tx.appendChild(d); row.appendChild(icon); row.appendChild(tx); box.appendChild(row);
      });
      resultEl.appendChild(box);
      var note = document.createElement('div');
      note.className = 'dep-warning';
      note.textContent = 'Datos copiados. Para activar el destino, actualiza DATABASE_URL y reinicia el backend.';
      resultEl.appendChild(note);
    }
    if (job.status === 'error' && job.mismatches && job.mismatches.length) {
      var mb = document.createElement('div');
      mb.className = 'dep-warning';
      mb.textContent = 'Conteos distintos: ' + job.mismatches.map(function (m) {
        return m.table + ' (origen ' + m.source + ', destino ' + m.target + ')';
      }).join(' · ');
      resultEl.appendChild(mb);
    }
  }

  async function _pollMigration(id) {
    _stopMigrationPoll();
    var attempts = 0;
    _migrationTimer = setInterval(async function () {
      attempts++;
      try {
        var data = await _api('GET', '/api/admin/deployment/migrate/' + encodeURIComponent(id));
        _renderMigration(data.job);
        if (data.job && (data.job.status === 'success' || data.job.status === 'error')) {
          _stopMigrationPoll();
          var btn = _el('depMigrate');
          if (btn) btn.disabled = false;
        }
      } catch (e) {
        _stopMigrationPoll();
        var st = _el('depMigrateStatus');
        if (st) { st.className = 'dep-status dep-status-bad'; st.textContent = 'No se pudo consultar la migración: ' + e.message; }
        var b = _el('depMigrate'); if (b) b.disabled = false;
      }
      if (attempts > 600) {
        _stopMigrationPoll();
        var t = _el('depMigrateStatus');
        if (t) { t.className = 'dep-status dep-status-bad'; t.textContent = 'La migración sigue en curso; recarga la página para ver el estado.'; }
      }
    }, 1500);
  }

  async function migrate() {
    if (_busy) return;
    var target = ((_el('depMigrateUrl') || {}).value || '').trim();
    if (!target) {
      _renderMigration({ status: 'error', error: 'Indica la URL de la base destino' });
      return;
    }
    var ok = confirm('¿Iniciar la migración de datos?\n\nEl destino debe estar vacío. No cambia la configuración activa. Congela las escrituras durante la copia.');
    if (!ok) return;
    _setBusy(true);
    _renderMigration({ status: 'queued', phase: 'queued', detail: 'Iniciando…' });
    try {
      var data = await _api('POST', '/api/admin/deployment/migrate', { targetDatabaseUrl: target });
      _migrationId = data.job.id;
      _renderMigration(data.job);
      _setBusy(false);
      var btn = _el('depMigrate');
      if (btn) btn.disabled = true;
      _pollMigration(_migrationId);
    } catch (e) {
      _renderMigration({ status: 'error', error: e.message });
      _setBusy(false);
    }
  }

  function _markDirty() {
    _setApply(false);
    _status('Cambios sin validar. Pulsa “Validar” antes de aplicar.', 'warn');
  }

  function buildLeftPanel() {
    return '<div class="left-panel" style="gap:10px">' +
      '<div class="info-section">' +
        '<div class="info-section-header">Guía rápida</div>' +
        '<div class="dep-guide">' +
          '<ol>' +
            '<li><b>Revisa</b> la configuración actual (Paso 1).</li>' +
            '<li><b>Edita</b> solo lo necesario (Paso 2).</li>' +
            '<li><b>Valida</b>: no se guarda nada (Paso 3).</li>' +
            '<li><b>Aplica</b> solo si todo está en verde (Paso 4).</li>' +
            '<li><b>Migra</b> los datos si cambias de base (Paso 5).</li>' +
          '</ol>' +
        '</div>' +
      '</div>' +
      '<div class="info-section">' +
        '<div class="info-section-header">Ayuda por campo</div>' +
        '<div class="dep-guide">Cada campo tiene una explicación debajo. Si dudas, pulsa “Recargar” y no apliques.</div>' +
      '</div>' +
      '<div class="info-section">' +
        '<div class="info-section-header">Base de datos</div>' +
        '<div class="dep-guide">La URL de BD solo se valida aquí. La migración real está en <code>docs/MIGRACION_BD.md</code> y no se aplica en caliente.</div>' +
      '</div>' +
      '<div class="info-section">' +
        '<div class="info-section-header">Antes de aplicar</div>' +
        '<div class="dep-guide">Un cambio de WebAuthn puede invalidar passkeys. Un <code>sameSite</code> distinto de <code>none</code> requiere frontend y backend en el mismo dominio.</div>' +
      '</div>' +
    '</div>';
  }

  function buildRightPanel() {
    return '<div class="page-body">' +
      '<div class="page-card">' +
        '<div class="page-card-header">' +
          '<span class="page-card-icon" aria-hidden="true">⚙️</span>' +
          '<span class="page-card-title">Configuración de despliegue</span>' +
          '<span class="page-card-badge" id="depSource">—</span>' +
        '</div>' +
        '<div class="page-card-body dep-grid">' +
          '<div class="dep-status" id="depStatus" role="status" aria-live="polite">Cargando…</div>' +

          '<section class="dep-step" aria-labelledby="depStep1">' +
            '<div class="dep-step-head">' +
              '<span class="dep-step-num" aria-hidden="true">1</span>' +
              '<div><b id="depStep1">Revisa lo actual</b>' +
                '<div class="dep-help">Valores efectivos hoy. “Recargar” vuelve a leerlos; no cambia nada.</div></div>' +
              '<button type="button" class="btn btn-secondary" id="depReload" title="Volver a leer la configuración actual">Recargar</button>' +
            '</div>' +
            '<div class="dep-current" id="depCurrent">—</div>' +
          '</section>' +

          '<section class="dep-step" aria-labelledby="depStep2">' +
            '<div class="dep-step-head">' +
              '<span class="dep-step-num" aria-hidden="true">2</span>' +
              '<div><b id="depStep2">Edita</b>' +
                '<div class="dep-help">Cambia solo lo necesario. Los valores se validan antes de guardarse.</div></div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depCors">Orígenes CORS</label>' +
              '<textarea id="depCors" spellcheck="false" aria-describedby="depCorsHelp" placeholder="https://app.example.com"></textarea>' +
              '<div class="dep-help" id="depCorsHelp">Un origen por línea, con esquema y sin ruta. Debe incluir el dominio desde el que se usa la app.</div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depCookie">Cookie de sesión (sameSite)</label>' +
              '<select id="depCookie" aria-describedby="depCookieHelp">' +
                '<option value="none">none — beta con frontend y backend en dominios distintos</option>' +
                '<option value="lax">lax — mismo sitio (recomendado al consolidar)</option>' +
                '<option value="strict">strict — más restrictivo; puede romper enlaces externos</option>' +
              '</select>' +
              '<div class="dep-help" id="depCookieHelp">Con <code>none</code> la cookie viaja entre dominios (situación actual). Al servir todo bajo un dominio, usa <code>lax</code>.</div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depRpId">WebAuthn RP ID</label>' +
              '<input type="text" id="depRpId" spellcheck="false" autocomplete="off" aria-describedby="depRpIdHelp" placeholder="app.example.com">' +
              '<div class="dep-help" id="depRpIdHelp">Dominio sin <code>https://</code> ni puerto. Las passkeys quedan atadas a este valor.</div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depWaOrigins">Orígenes WebAuthn</label>' +
              '<textarea id="depWaOrigins" spellcheck="false" aria-describedby="depWaOriginsHelp" placeholder="https://app.example.com"></textarea>' +
              '<div class="dep-help" id="depWaOriginsHelp">Uno por línea. Cada origen debe pertenecer al RP ID. Cambiarlos puede invalidar passkeys.</div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depMl">URL del ML Service</label>' +
              '<input type="url" id="depMl" spellcheck="false" autocomplete="off" aria-describedby="depMlHelp" placeholder="https://ml.example.com">' +
              '<div class="dep-help" id="depMlHelp">URL http(s) sin ruta. Después de aplicar, verifica <code>/api/ml/health</code>.</div>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depDbUrl">Base de datos candidata (solo validar)</label>' +
              '<input type="password" id="depDbUrl" spellcheck="false" autocomplete="off" aria-describedby="depDbUrlHelp" placeholder="postgresql://usuario:clave@host:5432/db">' +
              '<div class="dep-help" id="depDbUrlHelp">No se guarda ni se aplica aquí: solo prueba <code>SELECT 1</code> y cuenta tablas. La migración se hace con el runbook.</div>' +
            '</div>' +
          '</section>' +

          '<section class="dep-step" aria-labelledby="depStep3">' +
            '<div class="dep-step-head">' +
              '<span class="dep-step-num" aria-hidden="true">3</span>' +
              '<div><b id="depStep3">Valida</b>' +
                '<div class="dep-help">Comprueba formato, orígenes y (si indicaste una BD) la conexión. No guarda nada.</div></div>' +
              '<button type="button" class="btn btn-secondary" id="depValidate" title="Validar sin guardar">Validar</button>' +
            '</div>' +
            '<div class="dep-checks" id="depChecks" aria-live="polite"></div>' +
          '</section>' +

          '<section class="dep-step" aria-labelledby="depStep4">' +
            '<div class="dep-step-head">' +
              '<span class="dep-step-num" aria-hidden="true">4</span>' +
              '<div><b id="depStep4">Aplica</b>' +
                '<div class="dep-help">Solo se habilita tras una validación correcta. Queda registrado en auditoría.</div></div>' +
              '<button type="button" class="btn btn-primary" id="depApply" disabled title="Aplicar la configuración validada">Aplicar</button>' +
            '</div>' +
            '<div id="depWarnings"></div>' +
          '</section>' +

          '<section class="dep-step" aria-labelledby="depStep5">' +
            '<div class="dep-step-head">' +
              '<span class="dep-step-num" aria-hidden="true">5</span>' +
              '<div><b id="depStep5">Migra los datos (opcional)</b>' +
                '<div class="dep-help">Copia el contenido actual a una base nueva. No cambia la configuración activa. El destino debe estar vacío y conviene congelar escrituras durante la copia.</div></div>' +
              '<button type="button" class="btn btn-secondary" id="depMigrate" title="Copiar los datos a la base destino">Iniciar migración</button>' +
            '</div>' +
            '<div class="dep-field">' +
              '<label for="depMigrateUrl">Base de datos destino</label>' +
              '<input type="password" id="depMigrateUrl" spellcheck="false" autocomplete="off" aria-describedby="depMigrateHelp" placeholder="postgresql://usuario:clave@host:5432/db_nueva">' +
              '<div class="dep-help" id="depMigrateHelp">Debe ser una base <b>nueva y vacía</b>. Al terminar se comparan tablas y filas; para activarla, actualiza <code>DATABASE_URL</code> y reinicia el backend.</div>' +
            '</div>' +
            '<div class="dep-status" id="depMigrateStatus" role="status" aria-live="polite">Sin migración en curso.</div>' +
            '<div id="depMigrateResult"></div>' +
          '</section>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function init() {
    if (!_el('depReload')) return;
    _stopMigrationPoll();
    _el('depReload').addEventListener('click', refresh);
    _el('depValidate').addEventListener('click', validate);
    _el('depApply').addEventListener('click', apply);
    _el('depMigrate').addEventListener('click', migrate);
    ['depCors', 'depCookie', 'depRpId', 'depWaOrigins', 'depMl', 'depDbUrl'].forEach(function (id) {
      var el = _el(id);
      if (!el) return;
      el.addEventListener('input', _markDirty);
      el.addEventListener('change', _markDirty);
    });
    refresh();
  }

  return { buildLeftPanel: buildLeftPanel, buildRightPanel: buildRightPanel, init: init, refresh: refresh, validate: validate, apply: apply };
})();
