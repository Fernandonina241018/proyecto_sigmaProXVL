// ── Pane resizer ──
// ════════════════════════════════════════════════════════════════
// indexx-ui.js — Pane resizer, menubar, sidebar, tabs, page system,
//                leftPanels, rightPanels, loadPage, nav, zoom
// ════════════════════════════════════════════════════════════════

var resizer = document.getElementById('paneResizer');
var paneLeft = document.getElementById('paneLeft');
var panesCont = document.getElementById('panesContainer');
// Mínimos por página (fuente única: resizer + apertura).
// Firmas bajo 400px y datos bajo 350px se distorsionan.
function paneMinWidthFor(page) {
  var p = (typeof SIGMA_PAGE_BY_ID !== 'undefined') ? SIGMA_PAGE_BY_ID[page] : null;
  if (p && p.paneWidth) return p.paneWidth;
  // Fallback para tests que cargan indexx-ui.js sin pages.js.
  if (page === 'trabajo') return 360;
  if (page === 'firmarReporte') return 400;
  if (page === 'datos') return 350;
  if (page === 'analisis') return 350;
  if (page === 'reportes') return 350;
  if (page === 'visualizacion') return 500;
  return 160;
}
resizer.addEventListener('mousedown', function(e) {
  e.preventDefault(); resizer.classList.add('dragging');
  document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
  function onMove(ev) {
    var rect = panesCont.getBoundingClientRect();
    var minW = paneMinWidthFor(currentPage);
    var newW = Math.max(minW, Math.min(panesCont.offsetWidth - minW - resizer.offsetWidth, ev.clientX - rect.left));
    paneLeft.style.width = newW + 'px';
  }
  function onUp() { resizer.classList.remove('dragging'); document.body.style.cursor = ''; document.body.style.userSelect = ''; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); }
  document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp);
});

// ── Menubar ──
var menuItems = document.querySelectorAll('.menu-item[data-menu]');
var anyOpen = false;
menuItems.forEach(function(item) {
  item.addEventListener('mousedown', function(e) {
    e.preventDefault();
    if (e.target.closest('.dd-item')) return;
    var wasOpen = item.classList.contains('open');
    menuItems.forEach(function(i){ i.classList.remove('open'); });
    if (!wasOpen) { item.classList.add('open'); anyOpen = true; } else anyOpen = false;
  });
  item.addEventListener('mouseenter', function() { if (anyOpen) { menuItems.forEach(function(i){ i.classList.remove('open'); }); item.classList.add('open'); } });
});

document.addEventListener('mousedown', function(e) {
  // No cerrar si el click fue dentro de un menu-item o su dropdown
  if (e.target.closest('.menu-item')) return;
  
  // No cerrar si el click fue en un checkbox stat o badge
  if (e.target.classList.contains('stat-check')) return;
  if (e.target.classList.contains('stat-selected-badge')) return;
  
  menuItems.forEach(function(i){ i.classList.remove('open'); });
  anyOpen = false;
});

document.addEventListener('click', function(e) {
  var ddItem = e.target.closest('.dd-item');
  if (ddItem && ddItem.hasAttribute('onclick')) {
    // El onclick se ejecutará automáticamente
  }
});

// ── Sidebar toggle ──
// Desktop: alterna modo rail (iconos + badges) en vez de ocultar.
// Móvil: overlay con .open (sin cambios).
function toggleSidebar() {
  var sidebar = document.getElementById('sidebar');
  var toggle = document.getElementById('sidebarToggle');
  var isMobile = window.innerWidth <= 768;
  if (isMobile) {
    sidebar.classList.toggle('open');
    var backdrop = document.getElementById('sidebarBackdrop');
    if (backdrop) backdrop.classList.toggle('show');
    return;
  }
  sidebar.classList.toggle('rail');
  if (toggle) toggle.classList.toggle('rotated');
}
document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
document.addEventListener('keydown', function(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
    e.preventDefault();
    toggleSidebar();
  }
});

document.getElementById('ribbonPopupBtn').addEventListener('click', function(e) {
  e.stopPropagation();
  var sidebar = document.getElementById('sidebar');
  if (!sidebar.classList.contains('collapsed')) return;
  document.getElementById('ribbonNavPopup').classList.toggle('open');
});

document.addEventListener('click', function(e) {
  var popup = document.getElementById('ribbonNavPopup');
  if (popup && !e.target.closest('#sidebarToggle') && !e.target.closest('#ribbonPopupBtn') && !e.target.closest('#ribbonNavPopup')) {
    popup.classList.remove('open');
  }
});

// ── Banner titularidad del espacio de datos ──
// Muestra de quién son los datos cargados (aislamiento por usuario).
// Se actualiza en login/logout (ver Auth.init en indexx-analysis.js).
(function initDatasetOwnerBanner() {
  try {
    if (document.getElementById('datasetOwnerBanner')) return;
    var bar = document.querySelector('.titlebar');
    if (!bar || !bar.parentNode) return;
    var b = document.createElement('div');
    b.id = 'datasetOwnerBanner';
    b.style.cssText = 'display:none;align-items:center;gap:8px;padding:4px 14px;font-size:11px;color:var(--text-muted);background:var(--bg-secondary);border-bottom:1px solid var(--border)';
    bar.parentNode.insertBefore(b, bar.nextSibling);
  } catch (e) {}
})();
function updateDatasetOwnerBanner() {
  try {
    var b = document.getElementById('datasetOwnerBanner');
    if (!b) return;
    var u = (typeof StorageScope !== 'undefined' && StorageScope) ? StorageScope.currentUser() : null;
    if (!u) { b.style.display = 'none'; b.innerHTML = ''; return; }
    var n = (typeof trabajoSheets !== 'undefined' && trabajoSheets) ? trabajoSheets.length : 0;
    b.style.display = 'flex';
    b.innerHTML = '<span>📁 Espacio de datos: <b style="color:var(--text-primary)">' + escapeHtml(u) + '</b></span>'
      + '<span>' + n + ' hoja(s)</span>'
      + '<span>· aislado por usuario</span>';
  } catch (e) {}
}

// ── Tooltip del modo rail (título + descripción al hover) ──
function _railTipEl() {
  var tip = document.getElementById('railTip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'railTip';
    tip.className = 'rail-tip';
    document.body.appendChild(tip);
  }
  return tip;
}
function updateRailTip(card) {
  var tip = _railTipEl();
  var sidebar = document.getElementById('sidebar');
  if (!card || !sidebar || !sidebar.classList.contains('rail') || window.innerWidth <= 768) {
    tip.style.display = 'none';
    return;
  }
  var b = card.querySelector('.snav-tx b');
  var d = card.querySelector('.snav-tx span');
  var r = card.getBoundingClientRect();
  tip.innerHTML = escapeHtml(b ? b.textContent : '') + '<small>' + escapeHtml(d ? d.textContent : '') + '</small>';
  tip.style.display = 'block';
  tip.style.left = (r.right + 10) + 'px';
  tip.style.top = (r.top + r.height / 2 - 20) + 'px';
}
function hideRailTip() {
  var t = document.getElementById('railTip');
  if (t) t.style.display = 'none';
}
// Click en la lupa con rail: expande y enfoca la búsqueda (testeable).
function expandSidebarFromRailSearch(e) {
  try {
    var sidebar = document.getElementById('sidebar');
    if (!sidebar || !sidebar.classList.contains('rail')) return false;
    var box = e && e.target && e.target.closest ? e.target.closest('.search-box') : null;
    if (!box) return false;
    toggleSidebar();
    setTimeout(function() {
      var i = document.getElementById('sidebarSearch');
      if (i && i.focus) i.focus();
    }, 250);
    return true;
  } catch (err) { return false; }
}
(function initRailSearchExpand() {
  try {
    var header = document.querySelector('.sidebar-header');
    if (!header || !header.addEventListener) return;
    header.addEventListener('click', expandSidebarFromRailSearch);
  } catch (e) {}
})();
(function initRailTip() {
  try {
    var nav = document.querySelector('.sidebar-nav');
    if (!nav || !nav.addEventListener) return;
    nav.addEventListener('mouseover', function(e) {
      var card = e.target && e.target.closest ? e.target.closest('.snav-card[data-page]') : null;
      updateRailTip(card);
    });
    nav.addEventListener('mouseleave', hideRailTip);
  } catch (e) {}
})();

// ── Perfil modal ──
function mountPerfilNotch() {
  if (typeof document === 'undefined') return;
  var valShell = document.querySelector('#validaciones-app');
  var mainApp = document.querySelector('.app');
  var old = document.getElementById('sigma-perfil-notch');
  if (!valShell && !mainApp) { if (old) old.remove(); return; }
  var b = old;
  if (!b) {
    b = document.createElement('button');
    b.id = 'sigma-perfil-notch';
    b.className = 'sigma-notch';
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', 'Abrir perfil, módulos y sesión');
    b.title = 'Perfil, módulos y sesión';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.4"></circle><path d="M5.2 20c.7-3.7 3.4-5.6 6.8-5.6s6.1 1.9 6.8 5.6"></path></svg>';
    b.addEventListener('click', function () { showPerfilModal(); });
    document.body.appendChild(b);
  }
  var staleSpacer = document.getElementById('sigma-notch-spacer');
  if (staleSpacer) staleSpacer.remove();
  if (valShell) {
    // Dentro del shell (z 90000) para quedar por encima de su contenido.
    b.style.position = 'absolute';
    b.style.top = '0px';
    b.style.zIndex = '60';
    b.style.left = '50%';
    b.style.right = 'auto';
    b.style.transform = 'translateX(-50%)';
    if (b.parentNode !== valShell) valShell.appendChild(b);
  } else {
    // Estadística: acción compacta al borde derecho de la barra superior.
    var titlebar = document.querySelector('.titlebar');
    var titlebarVisible = titlebar && getComputedStyle(titlebar).display !== 'none';
    b.style.position = 'fixed';
    b.style.top = Math.round((titlebarVisible ? titlebar.getBoundingClientRect().top : mainApp.getBoundingClientRect().top) + 5) + 'px';
    b.style.zIndex = '60';
    b.style.left = 'auto';
    b.style.right = '10px';
    b.style.transform = 'none';
    if (b.parentNode !== document.body) document.body.appendChild(b);
  }
}
window.mountPerfilNotch = mountPerfilNotch;

// El modal no es <dialog>: si no atrapamos el Tab, se escapa al fondo.
// Devuelve la función para soltarlo al cerrar.
function trapFocus(container) {
  function onTab(e) {
    if (e.key !== 'Tab') return;
    var own = container.closest('.modal-overlay');
    if (own) {
      var all = document.querySelectorAll('.modal-overlay');
      if (!own.isConnected || all[all.length - 1] !== own) return; // hay otro modal encima
    } else if (!container.isConnected) return;
    var f = container.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!container.contains(a)) { e.preventDefault(); first.focus(); return; }
    if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', onTab);
  return function () { document.removeEventListener('keydown', onTab); };
}

// Diálogos creados con innerHTML: nombre accesible, foco inicial, Escape y Tab atrapado.
function a11yModal(modal) {
  if (!modal || modal.getAttribute('data-a11y') === '1') return modal;
  modal.setAttribute('data-a11y', '1');
  var box = modal.querySelector('.modal-box, .modal, .fbandeja-modal, .fp-panel, .perfil-modal') || modal;
  var title = modal.querySelector('.modal-title, h1, h2');
  if (!box.hasAttribute('role')) box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  if (!box.hasAttribute('aria-label') && !box.hasAttribute('aria-labelledby')) {
    var label = title && title.textContent ? title.textContent.trim() : '';
    if (label) box.setAttribute('aria-label', label);
  }
  if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
  var untrap = typeof trapFocus === 'function' ? trapFocus(box) : null;
  var prevFocus = document.activeElement;
  var prevRemove = modal.remove;
  modal.remove = function() {
    document.removeEventListener('keydown', onKey);
    if (untrap) untrap();
    if (typeof prevRemove === 'function') prevRemove.call(modal);
    try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
  };
  function onKey(e) { if (e.key === 'Escape') modal.remove(); }
  document.addEventListener('keydown', onKey);
  try { box.focus(); } catch (e) {}
  return modal;
}

// El foco explícito evita diferencias entre navegadores al saltar por ancla.
document.querySelector('.skip-link')?.addEventListener('click', function(e) {
  e.preventDefault();
  var t = document.getElementById('rightPaneTitle');
  if (t) t.focus();
});

// Activa controles no nativos con role=button/tab (Enter/Espacio).
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var el = e.target && e.target.closest ? e.target.closest('[role="button"][tabindex="0"], [role="tab"][tabindex="0"]') : null;
  if (!el) return;
  e.preventDefault();
  el.click();
});

function showPerfilModal() {
  var session = typeof Auth !== 'undefined' ? Auth.getSession() : null;
  if (!session) return;

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay perfil-overlay';
  overlay.innerHTML = '<div class="perfil-modal" role="dialog" aria-modal="true" aria-label="Perfil">'
    + '<button class="perfil-close" type="button" aria-label="Cerrar perfil">×</button>'
    + '<div class="perfil-loading">Cargando perfil…</div>'
    + '</div>';
  document.body.appendChild(overlay);

  var modal = overlay.querySelector('.perfil-modal');

  function closePerfil() {
    document.removeEventListener('keydown', onKey);
    untrap();
    if (overlay.parentNode) overlay.remove();
  }
  function onKey(e) {
    if (e.key === 'Escape' && !document.querySelector('.perfil-passkeys-overlay')) closePerfil();
  }
  var untrap = trapFocus(modal);

  overlay.addEventListener('click', function (e) { if (e.target === overlay) closePerfil(); });
  var loadingClose = overlay.querySelector('.perfil-close');
  if (loadingClose) loadingClose.addEventListener('click', closePerfil);
  document.addEventListener('keydown', onKey);
  if (loadingClose) setTimeout(function () { loadingClose.focus(); }, 30);

  var apiUrl = typeof API_URL !== 'undefined' ? API_URL : '';
  fetchWithTimeout(apiUrl + '/api/me', {
    credentials: 'include',
    headers: { Authorization: 'Bearer ' + (Auth.getToken() || '') }
  })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.ok) throw new Error(data.error || 'Error al cargar');
      var user = data.profile || { username: data.username, role: data.role };
      var host = String(apiUrl || '').replace(/^https?:\/\//, '').split('/')[0] || 'mismo origen';
      renderPerfil(modal, user, { host: host, onClose: closePerfil });
      var foco = modal.querySelector('.perfil-close');
      if (foco) foco.focus();
    })
    .catch(function () {
      renderPerfilSimple(modal, session, { host: 'sin conexión', onClose: closePerfil, fallback: true });
      var foco = modal.querySelector('.perfil-close');
      if (foco) foco.focus();
    });
}

function renderPerfil(box, u, opts) {
  opts = opts || {};
  var onClose = typeof opts.onClose === 'function' ? opts.onClose : function () {
    var ov = box.closest('.perfil-overlay');
    if (ov) ov.remove();
  };
  var nombreCompleto = [u.nombre, u.apellido].filter(Boolean).join(' ') || u.username || 'Usuario';
  var inicial = String(nombreCompleto).charAt(0).toUpperCase();
  var rolLabel = ({ admin: 'Administrador', user: 'Usuario', supervisor: 'Supervisor', analista: 'Analista', gerente: 'Gerente', coordinador: 'Coordinador', readonly: 'Solo lectura' }[u.role] || u.role || 'Usuario');
  var activo = u.active === 1 || u.active === true;
  var lastLogin = u.last_login
    ? (typeof fmtDate === 'function' ? fmtDate(u.last_login) : String(u.last_login).slice(0, 16).replace('T', ' '))
    : (opts.fallback ? '—' : 'Nunca');
  var areaActual = 'estadistica';
  try {
    if (typeof Auth !== 'undefined' && Auth.getArea) areaActual = Auth.getArea() || 'estadistica';
  } catch (e) {}
  var esAdmin = u.role === 'admin';
  var seleccion = areaActual;
  var host = opts.host || '';
  var esClaro = false;
  try { esClaro = document.documentElement.getAttribute('data-theme') === 'light'; } catch (e) {}

  function campo(label, value) {
    return '<div class="perfil-field"><span>' + escapeHtml(label) + '</span><b>' + escapeHtml(value || '—') + '</b></div>';
  }

  box.innerHTML = '<div class="perfil-grid">'
    + '<aside class="perfil-hero">'
      + '<button class="perfil-close" type="button" aria-label="Cerrar perfil">×</button>'
      + '<div class="perfil-hero-body">'
        + '<div class="perfil-avatar">' + escapeHtml(inicial) + '</div>'
        + '<div class="perfil-hero-id">'
          + '<h2 id="perfilNombre">' + escapeHtml(nombreCompleto) + '</h2>'
          + '<p>' + escapeHtml(u.email || '—') + '</p>'
          + '<div class="perfil-chips">'
            + '<span class="perfil-chip">' + escapeHtml(rolLabel) + '</span>'
            + '<span class="perfil-chip ' + (activo ? 'ok' : 'off') + '">' + (activo ? 'Activo' : 'Inactivo') + '</span>'
          + '</div>'
        + '</div>'
      + '</div>'
      + (host ? '<div class="perfil-host">' + escapeHtml(host) + '</div>' : '')
    + '</aside>'
    + '<div class="perfil-main">'
      + '<section>'
        + '<p class="perfil-section-title">Módulo de trabajo</p>'
        + '<div class="perfil-module">'
          + '<div class="perfil-seg" role="tablist" aria-label="Cambiar módulo">'
            + '<button type="button" role="tab" data-perfil-module="estadistica" aria-selected="' + (seleccion === 'estadistica' ? 'true' : 'false') + '">Estadística</button>'
            + '<button type="button" role="tab" data-perfil-module="validaciones" aria-selected="' + (seleccion === 'validaciones' ? 'true' : 'false') + '"' + (esAdmin ? '' : ' disabled title="Solo administradores"') + '>Validaciones</button>'
          + '</div>'
          + '<div class="perfil-note"><span>Cambia sin cerrar sesión</span><b data-perfil-current>' + (seleccion === 'validaciones' ? 'Validaciones' : 'Estadística') + '</b></div>'
        + '</div>'
      + '</section>'
      + '<section>'
        + '<p class="perfil-section-title">Apariencia</p>'
        + '<div class="perfil-theme">'
          + '<div class="perfil-theme-copy"><strong>Tema</strong><span>Claro u oscuro, sin salir del perfil.</span></div>'
          + '<button type="button" class="perfil-theme-toggle" data-perfil-theme aria-pressed="' + (esClaro ? 'true' : 'false') + '" aria-label="Cambiar tema">'
            + '<span class="perfil-theme-track" aria-hidden="true"><i></i></span>'
            + '<b data-perfil-theme-label>' + (esClaro ? 'Claro' : 'Oscuro') + '</b>'
          + '</button>'
        + '</div>'
      + '</section>'
      + '<section>'
        + '<p class="perfil-section-title">Datos del perfil</p>'
        + '<div class="perfil-fields">'
          + campo('Usuario', u.username)
          + campo('Cargo', u.cargo)
          + campo('Teléfono', u.telefono)
          + campo('Correo', u.email)
          + '<div class="perfil-field wide"><span>Área</span><b data-perfil-area>' + escapeHtml(seleccion === 'validaciones' ? 'Validaciones · calificación y protocolos' : 'Estadística · análisis de datos') + '</b></div>'
        + '</div>'
      + '</section>'
      + '<div class="perfil-duo">'
        + '<section>'
          + '<p class="perfil-section-title">Sesión</p>'
          + '<div class="perfil-fields">'
            + campo('Último acceso', lastLogin)
            + campo('Ingresos', u.login_count != null ? String(u.login_count) : '—')
          + '</div>'
          + '<div class="perfil-session"><span>Sesión activa</span><span>' + (opts.fallback ? 'sin conexión' : 'API') + '</span></div>'
        + '</section>'
        + '<section>'
          + '<p class="perfil-section-title">Seguridad</p>'
          + '<div class="perfil-sec-line"><div>Passkeys<small>Huella, teléfono o llave</small></div><span class="perfil-passkey-count" data-perfil-passkeys>…</span></div>'
          + '<button class="perfil-sec-btn" type="button" data-perfil-manage-passkeys>Gestionar passkeys</button>'
        + '</section>'
      + '</div>'
      + '<div class="perfil-foot">'
        + '<button class="perfil-btn" type="button" data-perfil-close>Cerrar</button>'
        + '<button class="perfil-btn primary" type="button" data-perfil-apply>Ir al módulo</button>'
      + '</div>'
      + '<button class="perfil-logout" type="button" data-perfil-logout>Cerrar sesión</button>'
    + '</div>'
  + '</div>';

  var segBtns = box.querySelectorAll('[data-perfil-module]');
  function setSeleccion(id) {
    seleccion = id;
    Array.prototype.forEach.call(segBtns, function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-perfil-module') === id ? 'true' : 'false');
    });
    var cur = box.querySelector('[data-perfil-current]');
    if (cur) cur.textContent = id === 'validaciones' ? 'Validaciones' : 'Estadística';
    var area = box.querySelector('[data-perfil-area]');
    if (area) area.textContent = id === 'validaciones' ? 'Validaciones · calificación y protocolos' : 'Estadística · análisis de datos';
  }
  Array.prototype.forEach.call(segBtns, function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      setSeleccion(b.getAttribute('data-perfil-module'));
    });
  });

  var themeBtn = box.querySelector('[data-perfil-theme]');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var nuevoClaro = document.documentElement.getAttribute('data-theme') !== 'light';
    try {
      if (typeof window.__sigmaApplyTheme === 'function') {
        window.__sigmaApplyTheme(nuevoClaro);
      } else {
        if (nuevoClaro) document.documentElement.setAttribute('data-theme', 'light');
        else document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem('theme', nuevoClaro ? 'light' : 'dark'); } catch (e) {}
      }
    } catch (e) {}
    themeBtn.setAttribute('aria-pressed', nuevoClaro ? 'true' : 'false');
    var label = themeBtn.querySelector('[data-perfil-theme-label]');
    if (label) label.textContent = nuevoClaro ? 'Claro' : 'Oscuro';
  });

  var closeBtn = box.querySelector('.perfil-close');
  if (closeBtn) closeBtn.addEventListener('click', onClose);
  var closeFoot = box.querySelector('[data-perfil-close]');
  if (closeFoot) closeFoot.addEventListener('click', onClose);

  var apply = box.querySelector('[data-perfil-apply]');
  if (apply) apply.addEventListener('click', function () {
    var target = seleccion;
    onClose();
    if (target === areaActual) return;
    try {
      if (typeof AreaSelect !== 'undefined' && AreaSelect.setArea) AreaSelect.setArea(target);
      else if (typeof Auth !== 'undefined' && Auth.selectArea) Auth.selectArea();
    } catch (e) {}
  });

  var logout = box.querySelector('[data-perfil-logout]');
  if (logout) logout.addEventListener('click', function () {
    try { if (typeof Auth !== 'undefined' && Auth.logout) Auth.logout(); } catch (e) {}
  });

  var manage = box.querySelector('[data-perfil-manage-passkeys]');
  if (manage) manage.addEventListener('click', showPasskeysModal);

  var countEl = box.querySelector('[data-perfil-passkeys]');
  if (countEl && typeof Auth !== 'undefined' && Auth.listarPasskeys) {
    Auth.listarPasskeys().then(function (res) {
      if (!res || !res.ok) { countEl.textContent = '—'; return; }
      var n = (res.credentials || []).length;
      countEl.textContent = n ? (n + (n === 1 ? ' activa' : ' activas')) : 'Sin passkeys';
    }).catch(function () { countEl.textContent = '—'; });
  } else if (countEl) {
    countEl.textContent = 'No disponibles';
  }

  if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 30);
}

function showPasskeysModal() {
  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay perfil-passkeys-overlay';
  overlay.innerHTML = '<div class="perfil-passkeys-box" role="dialog" aria-modal="true" aria-label="Passkeys">'
    + '<div class="perfil-passkeys-head"><strong>Passkeys</strong><button type="button" aria-label="Cerrar passkeys">×</button></div>'
    + '<div id="perfil-passkeys"></div>'
    + '</div>';
  document.body.appendChild(overlay);

  function close() {
    document.removeEventListener('keydown', onKey);
    untrap();
    if (overlay.parentNode) overlay.remove();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  var untrap = trapFocus(overlay.querySelector('.perfil-passkeys-box'));

  overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  var closeBtn = overlay.querySelector('.perfil-passkeys-head button');
  if (closeBtn) { closeBtn.addEventListener('click', close); closeBtn.focus(); }
  document.addEventListener('keydown', onKey);
  renderPasskeysSection(overlay.querySelector('.perfil-passkeys-box'));
}

// ── Passkeys en el perfil ──
function renderPasskeysSection(box) {
  var cont = box.querySelector('#perfil-passkeys');
  if (!cont) return;
  var soportado = typeof Auth !== 'undefined' && Auth.passkeysDisponibles && Auth.passkeysDisponibles();
  if (!soportado) {
    cont.innerHTML = '<div style="font-size:12px;color:var(--text-muted);text-align:center">🔐 Passkeys no disponibles en este navegador. El código 2FA sigue activo.</div>';
    return;
  }
  cont.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">'
    + '<span style="font-size:12px;font-weight:700;color:var(--text-primary)">🔐 Passkeys</span>'
    + '<span style="font-size:10px;color:var(--text-faint)">huella, teléfono o llave</span>'
    + '</div>'
    + '<div id="perfil-passkey-list" style="font-size:12px;color:var(--text-muted)">Cargando…</div>'
    + '<div id="perfil-passkey-form" style="display:none;margin-top:10px;padding:10px;background:var(--item-bg);border-radius:8px">'
    + '<input id="perfil-passkey-name" type="text" maxlength="100" placeholder="Nombre del dispositivo (ej. Laptop)" style="width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-size:12px;margin-bottom:8px;box-sizing:border-box">'
    + '<input id="perfil-passkey-pwd" type="password" autocomplete="current-password" placeholder="Contraseña actual" style="width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-size:12px;margin-bottom:8px;box-sizing:border-box">'
    + '<button class="btn btn-primary" id="perfil-passkey-save" style="width:100%;justify-content:center">Registrar passkey</button>'
    + '</div>'
    + '<button class="btn btn-secondary" id="perfil-passkey-add" style="width:100%;justify-content:center;margin-top:8px">➕ Agregar passkey</button>'
    + '<div id="perfil-passkey-msg" style="display:none;font-size:11px;margin-top:8px;text-align:center"></div>';

  var listEl = cont.querySelector('#perfil-passkey-list');
  var formEl = cont.querySelector('#perfil-passkey-form');
  var addBtn = cont.querySelector('#perfil-passkey-add');
  var saveBtn = cont.querySelector('#perfil-passkey-save');
  var msgEl = cont.querySelector('#perfil-passkey-msg');

  function msg(text, ok) {
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.style.display = text ? 'block' : 'none';
    msgEl.style.color = ok ? '#4ade80' : '#f87171';
  }

  function cargarLista() {
    Auth.listarPasskeys().then(function(res) {
      if (!res || !res.ok) {
        listEl.textContent = 'No se pudieron cargar las passkeys.';
        return;
      }
      var creds = res.credentials || [];
      if (!creds.length) {
        listEl.textContent = 'No hay passkeys registradas.';
        return;
      }
      listEl.innerHTML = '';
      creds.forEach(function(c) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 0';
        var info = document.createElement('div');
        info.style.cssText = 'flex:1;min-width:0';
        var name = document.createElement('div');
        name.style.cssText = 'font-size:12px;font-weight:600;color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
        name.textContent = c.deviceName || 'Passkey';
        var meta = document.createElement('div');
        meta.style.cssText = 'font-size:10px;color:var(--text-faint)';
        meta.textContent = c.lastUsedAt ? ('Usada: ' + String(c.lastUsedAt).slice(0, 16).replace('T', ' ')) : 'Sin usar todavía';
        info.appendChild(name);
        info.appendChild(meta);
        var del = document.createElement('button');
        del.className = 'btn btn-secondary';
        del.type = 'button';
        del.textContent = 'Eliminar';
        del.style.cssText = 'font-size:10px;padding:4px 8px';
        del.addEventListener('click', function() {
          if (!window.confirm('¿Eliminar la passkey "' + (c.deviceName || 'Passkey') + '"?')) return;
          del.disabled = true;
          Auth.eliminarPasskey(c.id).then(function(r) {
            if (r && r.ok) { msg('Passkey eliminada.', true); cargarLista(); }
            else { del.disabled = false; msg((r && r.error) || 'No se pudo eliminar.', false); }
          });
        });
        row.appendChild(info);
        row.appendChild(del);
        listEl.appendChild(row);
      });
    });
  }

  addBtn.addEventListener('click', function() {
    formEl.style.display = formEl.style.display === 'none' ? 'block' : 'none';
    if (formEl.style.display === 'block') cont.querySelector('#perfil-passkey-pwd').focus();
  });

  saveBtn.addEventListener('click', function() {
    var pwd = cont.querySelector('#perfil-passkey-pwd').value;
    var name = cont.querySelector('#perfil-passkey-name').value.trim() || 'Passkey';
    if (!pwd) { msg('Ingresa tu contraseña actual.', false); return; }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Esperando al dispositivo…';
    msg('Confirma con tu huella, rostro o llave de seguridad.', true);
    Auth.registrarPasskey(pwd, name).then(function(r) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Registrar passkey';
      if (r && r.ok) {
        msg(r.message || 'Passkey registrada.', true);
        cont.querySelector('#perfil-passkey-pwd').value = '';
        cont.querySelector('#perfil-passkey-name').value = '';
        formEl.style.display = 'none';
        cargarLista();
      } else {
        msg((r && r.error) || 'No se pudo registrar la passkey.', false);
      }
    });
  });

  cargarLista();
}

function renderPerfilSimple(box, session, opts) {
  opts = opts || {};
  renderPerfil(box, {
    username: session.username,
    role: session.role,
    nombre: session.username,
    email: '',
    active: 1
  }, { host: opts.host || 'sin conexión', onClose: opts.onClose, fallback: true });
}

// ── Tab management ──
var tabbar = document.getElementById('tabbar');
function syncTabOverflow(el) {
  if (!el) return;
  el.classList.toggle('is-overflowing', el.scrollWidth > el.clientWidth + 1);
}
function syncTabbarOverflow() { syncTabOverflow(tabbar); }
function syncSheetTabsOverflow() {
  var el = document.getElementById('sheetTabsScroll');
  syncTabOverflow(el);
  var act = el ? el.querySelector('.sheet-tab.active') : null;
  if (act) { try { act.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('resize', function(){ syncTabbarOverflow(); syncSheetTabsOverflow(); });
}
function makeTabActive(tab) {
  document.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('active'); t.setAttribute('aria-selected','false'); });
  tab.classList.add('active');
  tab.setAttribute('aria-selected','true');
  syncTabbarOverflow();
  try { tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
}
function initTabEl(t) {
  t.setAttribute('role','tab');
  t.setAttribute('tabindex','0');
  t.setAttribute('aria-selected','false');
  t.addEventListener('keydown', function(e){ if (e.key === 'Delete') { e.preventDefault(); closeTab(t, e); } });
}
function closeTab(tabEl, e) {
  if (e) e.stopPropagation();
  var allTabs = document.querySelectorAll('.tab');
  if (allTabs.length <= 1) return;
  var pageName = tabEl.dataset.pageTab;
  tabEl.remove();
  var remaining = document.querySelectorAll('.tab');
  if (remaining.length === 0) {
    leftPaneBody.innerHTML = '';
    rightPaneBody.innerHTML = '<div class="page-body"><div style="color:var(--text-faint);padding:40px;text-align:center">Abre una página desde el menú lateral</div></div>';
    currentPage = '';
    return;
  }
  var nextTab = tabEl.nextElementSibling;
  while (nextTab && !nextTab.classList.contains('tab')) nextTab = nextTab.nextElementSibling;
  if (!nextTab) {
    nextTab = tabEl.previousElementSibling;
    while (nextTab && !nextTab.classList.contains('tab')) nextTab = nextTab.previousElementSibling;
  }
  if (!nextTab) nextTab = remaining[0];
  makeTabActive(nextTab);
  if (typeof nextTab.focus === 'function') nextTab.focus();
  var nextPage = nextTab.dataset.pageTab;
  if (nextPage) loadPage(nextPage);
}
document.querySelectorAll('.ribbon-icon').forEach(function(icon) {
  icon.addEventListener('click', function() { document.querySelectorAll('.ribbon-icon').forEach(function(i){ i.classList.remove('active'); }); icon.classList.add('active'); });
});

// ════════════════════════════════════════════════════════════════
// PAGE SYSTEM
// ════════════════════════════════════════════════════════════════
var leftPaneTitle  = document.getElementById('leftPaneTitle');
var rightPaneTitle = document.getElementById('rightPaneTitle');
var leftPaneBody   = document.getElementById('leftPaneBody');
var rightPaneBody  = document.getElementById('rightPaneBody');

// Contrae/expande cualquier card de sidebar (.side-card).
function sideToggleCard(btn) {
  var card = btn && btn.closest ? btn.closest('.side-card') : null;
  if (!card) return;
  var collapsed = card.classList.toggle('collapsed');
  btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  btn.setAttribute('aria-label', collapsed ? 'Expandir' : 'Contraer');
}

// Chevron + iconos de las cards (inline para no depender del sprite).
var _SIDE_CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function _sideCardIcon(paths) {
  return '<div class="side-card-icon" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg></div>';
}
function _sideCard(id, icon, title, sub, content, collapsed, extraClass) {
  var isCollapsed = !!collapsed;
  return '<section class="side-card' + (isCollapsed ? ' collapsed' : '') + (extraClass ? ' ' + extraClass : '') + '" id="' + id + '">' +
    '<header class="side-card-head">' +
      '<div class="side-card-title-wrap">' + icon +
        '<div><h3 class="side-card-title">' + title + '</h3><p class="side-card-sub">' + sub + '</p></div>' +
      '</div>' +
      '<button class="side-card-collapse" type="button" onclick="sideToggleCard(this)" aria-expanded="' + (isCollapsed ? 'false' : 'true') + '" aria-label="' + (isCollapsed ? 'Expandir' : 'Contraer') + '">' + _SIDE_CHEV + '</button>' +
    '</header>' +
    '<div class="side-card-content">' + content + '</div>' +
  '</section>';
}

var leftPanels = {
  trabajo: function() {
    // Panel Hoja de Trabajo estilo liquid-glass (mismo sistema .datos).
    // Cards .side-card: Hoja de Trabajo colapsada por defecto; el resto abiertas.
    var _sh = (typeof getCurrentSheet === 'function') ? getCurrentSheet() : null;
    var _shName = _sh ? _sh.name : 'Sin hoja';
    var _shRows = _sh ? _sh.rows.length : 0;
    var _shCols = _sh ? _sh.headers.length : 0;

    var hoja =
      '<div class="estado' + (_sh ? ' on' : '') + '"><span class="pt"></span><span class="nom" title="' + escapeHtml(_shName) + '">' + escapeHtml(_shName) + '</span>' +
      '<span class="cnt">' + _shRows + ' filas · ' + _shCols + ' col</span></div>' +
      '<div class="sec">Acciones</div>' +
      '<div class="mr" role="button" tabindex="0" onclick="generateSampleData()"><svg class="ic"><use href="#i-gear"/></svg><span class="fl">Configurar datos</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="exportTrabajo()"><svg class="ic"><use href="#i-download"/></svg><span class="fl">Exportar CSV</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="clearCurrentSheet()"><svg class="ic"><use href="#i-trash"/></svg><span class="fl">Limpiar hoja</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="sec">Editar</div>' +
      '<div class="mr" role="button" tabindex="0" onclick="addRow()"><svg class="ic"><use href="#i-plus"/></svg><span class="fl">Agregar fila</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="addColumn()"><svg class="ic"><use href="#i-plus"/></svg><span class="fl">Agregar columna</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="deleteActiveRow()"><svg class="ic"><use href="#i-minus"/></svg><span class="fl">Eliminar fila</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="deleteActiveColumn()"><svg class="ic"><use href="#i-minus"/></svg><span class="fl">Eliminar columna</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="undoAction()"><svg class="ic"><use href="#i-undo"/></svg><span class="fl">Deshacer</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="mr" role="button" tabindex="0" onclick="redoAction()"><svg class="ic"><use href="#i-redo"/></svg><span class="fl">Rehacer</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
      '<div class="sec">Vista</div>' +
      '<div class="mr' + (trabajoFreezeFirstCol ? ' on' : '') + '" role="button" tabindex="0" onclick="toggleFreezeCol()"><svg class="ic"><use href="#i-lock"/></svg><span class="fl">Fijar columna 1</span><span class="pill">' + (trabajoFreezeFirstCol ? 'ON' : 'OFF') + '</span></div>' +
      '<div class="mr' + (trabajoConditionalFormat ? ' on' : '') + '" role="button" tabindex="0" onclick="toggleConditionalFormat()"><svg class="ic"><use href="#i-palette"/></svg><span class="fl">Formato condicional</span><span class="pill">' + (trabajoConditionalFormat ? 'ON' : 'OFF') + '</span></div>';

    var hojas =
      '<div class="sheetrow">' +
        '<select id="sheetsSelect" class="sheets-select" onchange="switchToSheet(parseInt(this.value))" aria-label="Hoja activa">' + getSheetsOptionsHTML() + '</select>' +
        (trabajoSheets.length > 1 ? '<button class="rbtn sheet-del-btn" onclick="deleteSheet(' + trabajoActiveSheetIndex + ',event)" title="Eliminar hoja" aria-label="Eliminar hoja activa">✕</button>' : '') +
      '</div>' +
      '<button type="button" class="sheet-add-full" onclick="createNewSheet()" title="Agregar otra hoja" aria-label="Agregar otra hoja">' +
        '<span class="sheet-add-ico" aria-hidden="true">＋</span><span>Nueva hoja</span>' +
      '</button>';

    var resumen = '<div id="trabajoResumen">' + getTrabajoResumenHTML() + '</div>';
    var celda = '<div id="trabajoCeldaActiva">' + getTrabajoCeldaActivaHTML() + '</div>';
    var limites = '<div id="trabajoLimitsBody"><div class="lim-empty">Cargando límites…</div></div>';

    return '<div class="left-panel datos" id="panelTrabajo" aria-label="Hoja de trabajo" style="gap:12px;padding:8px">' +
      _sideCard('cardTrabajoHoja', _sideCardIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>'), 'Hoja de Trabajo', 'Datos, edición y vista', hoja, true) +
      _sideCard('cardTrabajoHojas', _sideCardIcon('<path d="M4 7h16M4 12h16M4 17h16"/>'), 'Hojas', 'Cambia o crea hojas', hojas, true) +
      _sideCard('cardTrabajoResumen', _sideCardIcon('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'), 'Resumen', 'Estadísticas rápidas', resumen, true) +
      _sideCard('cardTrabajoCelda', _sideCardIcon('<circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'), 'Celda activa', 'Valor y posición', celda, true) +
      _sideCard('cardTrabajoLimites', _sideCardIcon('<path d="M3 8h18M3 16h18M6 5v6M6 13v6M18 5v6M18 13v6"/>'), 'Límites', 'Especificaciones y cuantificación', limites, false) +
    '</div>';
  },
  datos: function() {
    // Panel Gestión de Datos estilo liquid-glass (diseño .datos).
    // Acciones por data-act (delegación en initDatosPage); estado vía datosSyncPanel().
    return '<div class="left-panel datos" id="panelDatos" aria-label="Gestión de datos" style="gap:12px;padding:8px">' +
      '<section class="gl">' +
        '<div class="estado" id="estado"><span class="pt"></span><span class="nom">Sin dataset</span><span class="cnt">— filas · — col</span></div>' +
        '<div class="drop" id="drop" role="button" tabindex="0" data-act="abrir">' +
          '<svg class="ic"><use href="#i-upload"/></svg><span>Arrastra un archivo o haz clic</span>' +
        '</div>' +
        '<input type="file" id="fileInput" style="display:none" accept=".csv,.json,.xlsx,.xls">' +
        '<div class="sec">Cargar</div>' +
        '<div class="mr" role="button" tabindex="0" data-act="csv"><svg class="ic"><use href="#i-file"/></svg><span class="fl">Archivo CSV</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="mr" role="button" tabindex="0" data-act="json"><svg class="ic"><use href="#i-braces"/></svg><span class="fl">Archivo JSON</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="mr" role="button" tabindex="0" data-act="excel"><svg class="ic"><use href="#i-table"/></svg><span class="fl">Excel</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="mr" role="button" tabindex="0" data-act="pegar"><svg class="ic"><use href="#i-clip"/></svg><span class="fl">Pegar</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="sec">Crear</div>' +
        '<div class="mr" role="button" tabindex="0" data-act="generar"><svg class="ic"><use href="#i-dice"/></svg><span class="fl">Generar</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="mr" role="button" tabindex="0" data-act="ampliar"><svg class="ic"><use href="#i-trend"/></svg><span class="fl">Ampliar</span><svg class="ic chev"><use href="#i-chev"/></svg></div>' +
        '<div class="sec">Dataset</div>' +
        '<div class="mr dis" id="filaLimpiar" role="button" tabindex="-1" aria-disabled="true" data-act="limpiar">' +
          '<svg class="ic"><use href="#i-eraser"/></svg><span class="fl">Limpiar dataset</span>' +
        '</div>' +
        '<div class="mr conf" id="confLimpiar" hidden>' +
          '<span class="fl">¿Limpiar el dataset?</span>' +
          '<span class="lk" role="button" tabindex="0" data-act="cancelar-limpiar">Cancelar</span>' +
          '<span class="lk pel" role="button" tabindex="0" data-act="confirmar-limpiar">Sí, limpiar</span>' +
        '</div>' +
      '</section>' +
      '<section class="gl">' +
        '<div class="rec-h"><b>Recientes</b>' +
          '<span class="lk" id="borrarTodo" role="button" tabindex="0" data-act="borrar-todo"><svg class="ic sm"><use href="#i-trash"/></svg><span>Borrar todo</span></span>' +
        '</div>' +
        '<div id="listaRec"><div class="vacio">Sin archivos recientes</div></div>' +
      '</section>' +
    '</div>';
  },
  analisis: function() { 
      var lastTest = analisisLastResult ? analisisLastResult.testName : '—';
      var lastPVal = (typeof formatPValue === 'function') ? formatPValue(analisisLastResult ? analisisLastResult.pValue : null) : '—';
      var lastAlpha = analisisLastResult && analisisLastResult.alfa != null ? analisisLastResult.alfa : '—';
      var lastDec = analisisLastResult && analisisLastResult.significativo === true ? 'Rechazar H₀'
        : (analisisLastResult && analisisLastResult.significativo === false ? 'No rechazar H₀' : '—');
      var decColor = analisisLastResult && analisisLastResult.significativo === true ? 'var(--accent)' : 'var(--text-faint)';
      
      // Get selected tests from menu checkboxes
      var selectedTests = [];
      document.querySelectorAll('.child-check:checked').forEach(function(chk) {
        selectedTests.push(chk.dataset.nombre);
      });
      
      // Build selected tests list with icons
      var selectedTestsHtml = '';
      if (selectedTests.length > 0) {
        selectedTests.forEach(function(t) {
          var isCurrent = analisisSelectedTest === t ? ' active' : '';
          selectedTestsHtml += '<div class="info-item anl-test' + isCurrent + '">' +
            '<span class="anl-test-ok">✓</span>' +
            '<span class="anl-test-name">' + t + '</span>' +
          '</div>';
        });
      } else {
        selectedTestsHtml = '<div class="info-item anl-test is-empty">Ningún test seleccionado</div>';
      }
      
      // Get current dataset info
      var analisisSheet = getCurrentSheet();
      var dsName = analisisSheet ? analisisSheet.name : 'Ninguno';
      var dsRows = analisisSheet ? analisisSheet.rows.length : 0;
      var dsCols = analisisSheet ? analisisSheet.headers.length : 0;

      var datasetContent =
        '<div class="estado' + (analisisSheet ? ' on' : '') + '"><span class="pt"></span>' +
          '<span class="nom" id="analisisDsName" title="' + escapeHtml(dsName) + '">' + escapeHtml(dsName) + '</span>' +
          '<span class="cnt"><span id="analisisDsRows">' + dsRows + '</span> filas · <span id="analisisDsCols">' + dsCols + '</span> col</span>' +
        '</div>' +
        '<div class="sec">Columnas</div>' +
        '<div class="anl-stat">' +
          '<span id="analisisStatNumeric" class="anl-stat-num">?</span>' +
          '<span class="anl-stat-lbl">numéricas</span>' +
        '</div>' +
        '<div class="anl-threshold">' +
          '<span class="anl-threshold-lbl">Umbral</span>' +
          '<input type="range" id="colThresholdSlider" min="0" max="100" value="50" aria-label="Umbral de columnas numéricas" oninput="columnAnalysisConfig.threshold=this.value/100;document.getElementById(\'colThresholdVal\').textContent=this.value+\'%\'">' +
          '<span id="colThresholdVal" class="anl-threshold-val">50%</span>' +
        '</div>' +
        '<div class="anl-flags">' +
          '<label class="anl-check"><input type="checkbox" id="colForceInclude" onchange="columnAnalysisConfig.forceInclude=this.checked"> Forzar</label>' +
          '<label class="anl-check"><input type="checkbox" id="colImputeMissing" onchange="columnAnalysisConfig.imputeMissing=this.checked"> Imputar</label>' +
          '<button class="anl-icon-btn" type="button" onclick="showColumnExclusionModal()" title="Excluir columnas" aria-label="Excluir columnas"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></svg></button>' +
        '</div>' +
        '<div id="analisisExcludedTags" class="anl-tags"></div>' +
        '<div class="anl-focus-note">El análisis queda ligado a esta hoja: si cambias de dataset, se descarta.</div>';

      var lastContent =
        '<div id="analisisLastResultList" class="anl-last">' +
          '<div class="anl-last-row"><span class="anl-k">Test</span><span id="analisisLastTest" class="anl-v">' + lastTest + '</span></div>' +
          '<div class="anl-last-row"><span class="anl-k">p-valor</span><span id="analisisLastPVal" class="anl-v anl-num">' + lastPVal + '</span></div>' +
          '<div class="anl-last-row"><span class="anl-k">α</span><span id="analisisLastAlpha" class="anl-v anl-num">' + lastAlpha + '</span></div>' +
          '<div class="anl-last-row"><span class="anl-k">Decisión</span><span id="analisisLastDecision" class="anl-v" style="color:' + decColor + '">' + lastDec + '</span></div>' +
        '</div>';

      var testsContent = '<div id="analisisSelectedTestsScroll" class="anl-tests">' + selectedTestsHtml + '</div>';

      return '<div class="left-panel datos anl-panel" id="panelAnalisis" aria-label="Análisis estadísticos" style="gap:12px;padding:8px">' +
        _sideCard('anlCardDataset',
          _sideCardIcon('<path d="M4 6h16M4 12h16M4 18h16"/>'),
          'Dataset', 'Hoja activa y columnas', datasetContent, false) +
        _sideCard('anlCardLast',
          _sideCardIcon('<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
          'Último resultado', 'Test, p-valor y decisión', lastContent, false) +
        _sideCard('anlCardSelected',
          _sideCardIcon('<path d="M4 6h16M4 12h16M4 18h10"/>'),
          'Test seleccionado', 'Cola de ejecución', testsContent, false, 'grow') +
      '</div>';
    },

  visualizacion: function()  { return '<div class="left-panel viz-root datos" id="panelViz" aria-label="Visualización" style="gap:12px;padding:8px;overflow:hidden;display:flex;flex-direction:column;overflow-y:auto">' +
    '<div class="viz-card side-card" id="vizTypeCard">' +
      '<div class="viz-card-head">' +
        '<div class="viz-card-title-wrap">' +
          '<div class="viz-card-icon" aria-hidden="true">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V10h4v9M10 19V5h4v14M16 19v-7h4v7"/><path d="M3 21h18"/></svg>' +
          '</div>' +
          '<div><div class="viz-card-title">Tipo de gráfico</div><div class="viz-card-sub">Elige una categoría y su representación visual</div></div>' +
        '</div>' +
        '<button class="viz-collapse" type="button" aria-label="Contraer panel" aria-expanded="true" onclick="vizToggleTypeCard(this)">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="viz-card-content" id="vizTypeContent">' +
        '<nav class="viz-tabs" id="vizCatTabs" role="tablist" aria-label="Categorías de gráficos"></nav>' +
        '<div class="viz-options" id="vizChartGrid"></div>' +
        '<div class="viz-card-foot">' +
          '<div class="viz-hint"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg><span id="vizTypeHint"></span></div>' +
          '<span class="viz-selected" id="vizSelectedType"></span>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="viz-card side-card collapsed" id="vizVarsCard">' +
      '<div class="viz-card-head">' +
        '<div class="viz-card-title-wrap">' +
          '<div class="viz-card-icon" aria-hidden="true">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20v-6M4 10V4M12 20v-9M12 7V4M20 20v-3M20 13V4"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="20" cy="15" r="2"/></svg>' +
          '</div>' +
          '<div><div class="viz-card-title">Variables</div><div class="viz-card-sub">Elige las columnas para los ejes</div></div>' +
        '</div>' +
        '<button class="viz-collapse" type="button" aria-label="Expandir panel" aria-expanded="false" onclick="vizToggleCard(this)">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="viz-card-content">' +
        '<div class="axis-body" id="vizAxisBody"><div class="axis-hint">Selecciona un tipo de gráfico primero</div></div>' +
      '</div>' +
    '</div>' +
    '<div class="viz-card side-card collapsed" id="vizStyleCard">' +
      '<div class="viz-card-head">' +
        '<div class="viz-card-title-wrap">' +
          '<div class="viz-card-icon" aria-hidden="true">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="14.5" r="1" fill="currentColor" stroke="none"/></svg>' +
          '</div>' +
          '<div><div class="viz-card-title">Estilo y opciones</div><div class="viz-card-sub">Título, paleta y opciones visuales</div></div>' +
        '</div>' +
        '<button class="viz-collapse" type="button" aria-label="Expandir panel" aria-expanded="false" onclick="vizToggleCard(this)">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="viz-card-content">' +
        '<div class="style-body">' +
          '<div class="style-row"><label class="style-lbl">Título del gráfico</label><input id="vizChartTitle" class="style-inp" type="text" placeholder="Ej: Ventas por mes 2024"></div>' +
          '<div class="style-row"><label class="style-lbl">Paleta de colores</label><div class="palettes" id="vizPalettes"></div></div>' +
          '<div class="style-row"><label class="style-lbl">Opciones</label>' +
            '<div class="toggles">' +
              '<button class="tog on" id="vizTogLegend" onclick="vizFlipToggle(\'legend\',\'vizTogLegend\')">Leyenda</button>' +
              '<button class="tog on" id="vizTogGrid"   onclick="vizFlipToggle(\'grid\',\'vizTogGrid\')">Grilla</button>' +
              '<button class="tog on" id="vizTogAnim"   onclick="vizFlipToggle(\'anim\',\'vizTogAnim\')">Animación</button>' +
              '<button class="tog on" id="vizTogSmooth" onclick="vizFlipToggle(\'smooth\',\'vizTogSmooth\')">Suavizado</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="viz-card side-card collapsed" id="vizActionsCard">' +
      '<div class="viz-card-head">' +
        '<div class="viz-card-title-wrap">' +
          '<div class="viz-card-icon" aria-hidden="true">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10.5H13l1-8.5Z"/></svg>' +
          '</div>' +
          '<div><div class="viz-card-title">Acciones</div><div class="viz-card-sub">Renderiza, guarda o exporta</div></div>' +
        '</div>' +
        '<button class="viz-collapse" type="button" aria-label="Expandir panel" aria-expanded="false" onclick="vizToggleCard(this)">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="viz-card-content">' +
        '<div class="action-bar">' +
          '<button class="btn btn-viz btn-prim" onclick="vizRenderChart(true)" title="Renderiza y guarda el gráfico en la galería">⚡ Renderizar</button>' +
          '<button class="btn btn-viz btn-sec"  onclick="vizSaveToGallery()" title="Guardar de nuevo en la galería">💾</button>' +
          '<button class="btn btn-viz btn-sec"  onclick="vizExportPNG()">↗ PNG</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>'; },
  reportes: function() { return '<div class="left-panel" style="gap:10px"><div id="reportes-sidebar-container"></div></div>'; },
  auditoria: function() { return '<div class="left-panel" style="gap:10px"><button class="btn btn-secondary" style="width:100%;justify-content:center;font-size:11px;flex-shrink:0" title="Exporta los registros con el filtro aplicado" onclick="if(typeof AuditoriaManager!==\'undefined\')AuditoriaManager.exportarCSV()">📥 Exportar auditoría</button><div class="info-section"><div class="info-section-header">Filtros</div><div style="font-size:11px;color:var(--text-faint);padding:8px">Los filtros se aplican en el servidor y afectan también a la exportación</div></div></div>'; },
  usuarios: function() { return '<div class="left-panel" style="gap:10px"><div style="flex-shrink:0;display:flex;flex-direction:column;gap:6px"><button class="btn btn-primary" style="width:100%;justify-content:center" onclick="if(typeof UsuariosManager!==\'undefined\')UsuariosManager.abrirModalCrearUsuario()">+ Nuevo usuario</button></div><div class="info-section"><div class="info-section-header">Usuarios</div><div class="usr-toolbar" style="display:flex;flex-direction:column;gap:8px;padding:8px"><input class="usr-search" id="usr-search" type="text" placeholder="🔍 Buscar usuario..." style="padding:8px 10px;border:1.5px solid var(--border);border-radius:6px;font-size:0.82rem;font-family:inherit;color:var(--text-primary);background:var(--bg-panel);outline:none;transition:border-color 0.2s"><div style="display:flex;align-items:center;justify-content:space-between"><div class="usr-count" id="usr-count" style="font-size:0.8rem;color:var(--text-faint)">—</div><button class="usr-btn-refresh" id="usr-btn-refresh" title="Recargar" style="padding:6px 10px;background:var(--item-bg);border:1.5px solid var(--border);border-radius:6px;cursor:pointer;font-size:0.9rem;transition:all 0.2s">🔄</button></div></div></div></div>'; },
  despliegue: function() { return typeof DespliegueUI !== 'undefined' ? DespliegueUI.buildLeftPanel() : ''; },
  ml: function() { return typeof MLManager !== 'undefined' ? MLManager.buildLeftPanel() : ''; },
  firmarReporte: function() {
    return '<div class="left-panel" style="gap:0;padding:0;overflow:hidden">' +
      '<div class="fp-panel" aria-label="Firmar reporte">' +
      '<div class="fp-body">' +
        '<div class="fp-doc"><b id="firmaDocName">Sin documento</b><span class="fp-restored" id="firmaDocState"></span></div>' +
        '<div id="firmaStepper"></div>' +
        '<div id="firmaActions" style="display:none;flex-direction:column;gap:8px">' +
          '<details class="fp-acc" id="firmaAccFirmas" open>' +
          '<summary>Firmas</summary><div class="fp-acc-body">' +
          '<div id="firmaSignatureEditor" style="display:flex;flex-direction:column;gap:10px;overflow-y:auto;min-height:0"></div>' +
          '</div></details></div>' +
        '<div id="firmaStatus" style="display:none"></div>' +
        '<div class="fp-acc" id="firmaAccBandeja" style="padding:10px">' +
          '<button type="button" class="fglass-btn is-primary" id="firmaOpenBandejaBtn" onclick="firmaOpenBandejaModal()" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;font-size:12px;border-radius:10px">🗂 Abrir bandeja de firmas <span class="fp-badge" id="firmaPendingBadge" style="display:none"></span></button>' +
        '</div>' +
        '<details class="fp-acc" id="firmaAccCargar">' +
          '<summary>Cargar reporte</summary>' +
          '<div class="fp-acc-body">' +
            '<div class="fp-drop" id="firmaDropZone" role="button" tabindex="0">📄<br>Arrastra un .html aquí o haz clic para seleccionar</div>' +
            '<input type="file" id="firmaFileInput" accept=".html" style="display:none">' +
          '</div>' +
        '</details>' +
      '</div>' +
      '<div class="fp-foot">' +
        '<button type="button" class="fp-btn" id="firmaDownloadBtn">⬇ Descargar reporte firmado</button>' +
        '<button type="button" class="fp-btn" id="firmaPublishBtn" style="display:none">📤 Publicar a bandeja</button>' +
        '<button type="button" class="fp-btn" id="firmaResetBtn" style="display:none">🔄 Reiniciar firmas</button>' +
        '<p class="fp-hint" id="firmaFootHint"></p>' +
      '</div>' +
      '</div>' +
    '</div>';
  },
  'modelo-estadistico': function() {
    return '<div class="left-panel" style="gap:10px;padding:12px">' +
      '<div style="font-size:11px;color:#888;line-height:1.5;">' +
      '<strong style="color:#b0b0b0;">🧠 Modelo Estadístico</strong><br><br>' +
      'Este modelo aprende de cada análisis que realizas. ' +
      'Usa un ensemble de k-NN y Árbol de Decisión (CART) para recomendar ' +
      'la mejor prueba estadística según las características de tus datos.<br><br>' +
      '<strong>¿Cómo mejorar el modelo?</strong><br>' +
      '1. Ejecuta análisis con datasets variados<br>' +
      '2. Acepta 👍 o rechaza 👎 las recomendaciones<br>' +
      '3. El modelo se refina con cada feedback<br><br>' +
      '<strong>Datos persistentes:</strong> almacenados en localStorage.<br>' +
      'Puedes exportar/importar el modelo como JSON.<br><br>' +
      '</div></div>';
  }
};

var rightPanels = {
  trabajo: function() {
    var sheet = getCurrentSheet();
    var cols = sheet ? sheet.headers : ['Columna1'];
    var rows = sheet ? sheet.rows : [];
    var locked = sheet ? (sheet.locked === undefined ? false : sheet.locked) : false;
    var editable = locked ? 'false' : 'true';
    if (typeof trabajoPage === 'undefined') trabajoPage = 0;
    if (typeof trabajoPageSize === 'undefined') trabajoPageSize = 200;
    var totalRows = rows.length;
    var totalPages = Math.max(1, Math.ceil(totalRows / trabajoPageSize));
    if (trabajoPage >= totalPages) trabajoPage = totalPages - 1;
    var start = trabajoPage * trabajoPageSize;
    var end = Math.min(start + trabajoPageSize, totalRows);
    var pageRows = rows.slice(start, end);
    if (_trabajoSearchFilter) {
      pageRows = pageRows.filter(function(r){
        return r.some(function(v){ return String(v==null?'':v).toLowerCase().includes(_trabajoSearchFilter); });
      });
    }
    var colHeaders = cols.map(function(c, ci){
      var frozenClass = (trabajoFreezeFirstCol && ci === 0) ? ' frozen-col' : '';
      var statsHTML = getColumnStatsHTML(ci);
      var colType = getColumnType(ci);
      return '<th style="width:120px;min-width:120px;text-align:left;font-size:11px;font-weight:500;padding:6px 8px;border-right:1px solid var(--border);background:var(--bg-primary);position:sticky;top:0;z-index:' + (trabajoFreezeFirstCol && ci===0 ? 3 : 2) + ';' + (trabajoFreezeFirstCol && ci===0 ? 'left:40px;border-right:2px solid rgba(124,106,247,.4)' : '') + '" class="' + frozenClass + '" onmouseenter="showColStats(event,' + ci + ')" onmouseleave="hideColStats()">' +
        '<div style="display:flex;align-items:center;gap:6px">' +
          '<span contenteditable="' + editable + '" data-colidx="' + ci + '" onblur="renameColumn(' + ci + ',this.textContent)" class="col-header-editable" style="font-weight:500;cursor:pointer" title="Doble clic: renombrar">' + escapeHtml(c) + '</span>' +
          '<span style="font-size:10px;padding:1px 5px;border-radius:4px;background:var(--bg-accent);color:var(--text-accent);flex-shrink:0">' + colType + '</span>' +
        '</div>' +
        statsHTML +
      '</th>';
    }).join('');

    var bodyRows = pageRows.map(function(r, ri){
      var actualRow = start + ri;
      var cells = r.map(function(v, ci){
        var isActive = trabajoActiveCell.row === actualRow && trabajoActiveCell.col === ci;
        var inRange = isInRange(actualRow, ci);
        var selClass = isActive ? ' cell-selected' : (inRange ? ' cell-in-range' : '');
        var cfClass = getCFClass(v, ci);
        var frozenClass = (trabajoFreezeFirstCol && ci === 0) ? ' frozen-col' : '';
        var isEmpty = !v || String(v).trim() === '';
        var emptyClass = isEmpty ? ' cell-empty' : '';
        var cellStyle = isEmpty ? 'border-top:2px dashed var(--border-warning);background:var(--bg-warning)' : 'border-right:1px solid rgba(255,255,255,0.04)';
        var safeV = escapeHtml(String(v == null ? '' : v));
        // Eliminar label "faltante", mantener solo el borde punteado visual
        return '<td class="excel-cell' + selClass + frozenClass + emptyClass + '" style="padding:0;' + cellStyle + (trabajoFreezeFirstCol && ci===0 ? ';border-right:2px solid rgba(124,106,247,.4)' : '') + '" onclick="cellClick(event,' + actualRow + ',' + ci + ')">' +
          '<div class="excel-cell-inner' + (cfClass ? ' ' + cfClass : '') + '" style="display:flex;align-items:center;gap:4px" contenteditable="' + editable + '" data-row="' + actualRow + '" data-col="' + ci + '"' +
          ' onblur="saveCellData(' + actualRow + ',' + ci + ',this.textContent)"' +
          ' oninput="onCellInput(event,' + actualRow + ',' + ci + ',this.textContent)"' +
          ' onpaste="handleCellPaste(event,' + actualRow + ',' + ci + ')"' +
          ' onfocus="onCellFocus(' + actualRow + ',' + ci + ')">' +
          safeV + '</div></td>';
      }).join('');
      var rowActive = trabajoActiveCell.row === actualRow;
      return '<tr><td class="excel-row-num' + (rowActive ? ' row-active' : '') + '" onclick="selectRow(' + actualRow + ')">' + (actualRow + 1) + '</td>' + cells + '</tr>';
    }).join('');

    var colLetter = String.fromCharCode(65 + trabajoActiveCell.col);
    var cellRef = colLetter + (trabajoActiveCell.row + 1);
    var cellVal = (sheet && sheet.rows[trabajoActiveCell.row]) ? (sheet.rows[trabajoActiveCell.row][trabajoActiveCell.col] || '') : '';
    var missingCount = getMissingCount();

    return '<div style="display:flex;flex-direction:column;height:100%;overflow:hidden;background:var(--bg-primary)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-bottom:1px solid var(--border);flex-shrink:0;background:var(--card-bg)">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<span style="font-weight:500;font-size:14px;color:var(--text-primary)">' + escapeHtml(sheet ? sheet.name : 'Hoja de trabajo') + '</span>' +
          '<span style="color:var(--text-muted);font-size:12px">Hoja de trabajo</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;color:var(--text-muted);font-size:12px">' +
          '<button onclick="toggleSheetLock()" style="background:none;border:none;cursor:pointer;font-size:16px;padding:0;display:flex;align-items:center" title="' + (locked ? 'Desbloquear hoja para editar' : 'Bloquear hoja para proteger datos') + '">' + (locked ? '🔒' : '🔓') + '</button>' +
          '<span>' + (locked ? 'Bloqueado' : 'Editable') + '</span>' +
          '<button onclick="exportTrabajo()" style="background:none;border:none;cursor:pointer;font-size:14px;padding:0;margin-left:4px;display:flex;align-items:center" title="Exportar CSV">💾</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:10px;padding:6px 14px;border-bottom:1px solid var(--border);flex-shrink:0;background:var(--card-bg);flex-wrap:wrap">' +
        '<div style="display:flex;align-items:center;gap:0;flex-shrink:0">' +
          '<div id="trabajoCellRef" style="padding:3px 8px;font-size:11px;color:var(--text-faint);border:1px solid var(--border);border-radius:4px 0 0 4px;font-family:monospace;min-width:50px;text-align:center;background:var(--bg-primary)">' + escapeHtml(cellRef) + '</div>' +
          '<div style="padding:3px 6px;font-size:11px;color:var(--text-faint);border-top:1px solid var(--border);border-bottom:1px solid var(--border);background:var(--bg-secondary);font-family:monospace">fx</div>' +
          '<div id="trabajoCellVal" style="padding:3px 8px;font-size:11px;color:var(--text-muted);font-family:monospace;border:1px solid var(--border);border-radius:0 4px 4px 0;min-width:100px;background:var(--bg-primary)">' + escapeHtml(String(cellVal)) + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:4px;padding-right:10px;border-right:1px solid var(--border)">' +
          '<button class="btn btn-secondary" style="font-size:11px;padding:3px 7px" onclick="addRow()" title="Agregar fila">+ Fila</button>' +
          '<button class="btn btn-secondary" style="font-size:11px;padding:3px 7px" onclick="addColumn()" title="Agregar columna">+ Col</button>' +
          '<button class="btn btn-secondary" style="font-size:11px;padding:3px 7px;color:var(--text-danger)" onclick="deleteActiveRow()" title="Eliminar fila activa">– Fila</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:4px;padding-right:10px;border-right:1px solid var(--border)">' +
          '<button class="btn btn-secondary" style="font-size:12px;padding:3px 7px" onclick="undoAction()" title="Deshacer">↩</button>' +
          '<button class="btn btn-secondary" style="font-size:12px;padding:3px 7px" onclick="redoAction()" title="Rehacer">↪</button>' +
        '</div>' +
        '<button class="btn btn-secondary" style="font-size:11px;padding:3px 8px;display:flex;align-items:center;gap:4px" onclick="generateSampleData()" title="Generar datos de ejemplo">🎲 Generar</button>' +
        '<div style="flex:1;min-width:120px;display:flex;align-items:center;gap:4px;background:var(--bg-primary);border:1px solid var(--border);border-radius:6px;padding:3px 8px">' +
          '<span style="font-size:12px;color:var(--text-faint);flex-shrink:0">🔍</span>' +
          '<input type="text" id="trabajoSearchInput" placeholder="Buscar o filtrar" oninput="onTrabajoSearch(this.value)" style="border:none;background:transparent;font-size:12px;width:100%;padding:0;outline:none;color:var(--text-primary)" />' +
        '</div>' +
      '</div>' +
      '<div style="flex:1;overflow:auto;position:relative" id="trabajoScrollWrap">' +
        '<table id="trabajoTable" style="border-collapse:collapse;min-width:100%">' +
          '<thead style="position:sticky;top:0;z-index:2"><tr>' +
            '<th style="width:40px;background:var(--bg-primary);border-right:1px solid var(--border);border-bottom:1px solid var(--border);cursor:pointer;position:sticky;top:0;z-index:3;left:0" onclick="selectAll()" title="Seleccionar todo"></th>' +
            colHeaders +
          '</tr></thead>' +
          '<tbody id="trabajoTableBody" style="font-family:monospace">' + bodyRows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="sheet-footer">' +
        '<div class="sheet-footer-main">' +
          '<div class="sheet-tabs-scroll" id="sheetTabsScroll">' +
            getTrabajoTabsHTML() +
          '</div>' +
          '<div class="sheet-footer-actions">' +
            (trabajoSheets.length > 1 ? '<button type="button" class="sheet-tool-btn" onclick="deleteAllButFirstSheet()" title="Borrar todas las hojas excepto la primera" aria-label="Borrar todas las hojas excepto la primera">🗑️</button>' : '') +
            '<button type="button" class="sheet-add-btn" onclick="createNewSheet()" title="Agregar otra hoja" aria-label="Agregar otra hoja">' +
              '<span class="sheet-add-ico" aria-hidden="true">＋</span><span>Nueva hoja</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">' +
          '<span style="font-size:11px">' + totalRows + ' filas · ' + cols.length + ' cols · ' + missingCount + ' faltantes</span>' +
          (totalRows > trabajoPageSize ? '<div style="display:flex;align-items:center;gap:4px">' +
            '<button class="btn btn-secondary" style="font-size:10px;padding:2px 5px" onclick="trabajoGoPage(0)" ' + (trabajoPage===0?'disabled':'') + ' title="Primera">⏮</button>' +
            '<button class="btn btn-secondary" style="font-size:10px;padding:2px 5px" onclick="trabajoGoPage(' + (trabajoPage-1) + ')" ' + (trabajoPage===0?'disabled':'') + ' title="Anterior">◀</button>' +
            '<span style="font-size:11px">' + (trabajoPage+1) + '/' + totalPages + '</span>' +
            '<button class="btn btn-secondary" style="font-size:10px;padding:2px 5px" onclick="trabajoGoPage(' + (trabajoPage+1) + ')" ' + (trabajoPage>=totalPages-1?'disabled':'') + ' title="Siguiente">▶</button>' +
            '<button class="btn btn-secondary" style="font-size:10px;padding:2px 5px" onclick="trabajoGoPage(' + (totalPages-1) + ')" ' + (trabajoPage>=totalPages-1?'disabled':'') + ' title="Última">⏭</button>' +
            '<select style="font-size:10px;padding:1px 4px;background:var(--bg-primary);color:var(--text-muted);border:1px solid var(--border);border-radius:4px" onchange="trabajoChangePageSize(parseInt(this.value))">' +
              '<option value="100"' + (trabajoPageSize===100?' selected':'') + '>100</option>' +
              '<option value="200"' + (trabajoPageSize===200?' selected':'') + '>200</option>' +
              '<option value="500"' + (trabajoPageSize===500?' selected':'') + '>500</option>' +
              '<option value="1000"' + (trabajoPageSize===1000?' selected':'') + '>1000</option>' +
            '</select>' +
          '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  },

  datos: function() {
    return '<div id="datosRightPanel">' +
      '<div class="datos-toolbar">' +
        '<div class="datos-preview-title">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-eye"/></svg>' +
          'Vista previa' +
        '</div>' +
        '<span class="datos-count" id="datosRecordBadge">Sin datos</span>' +
        '<div class="datos-toolbar-actions">' +
          '<button class="btn btn-secondary btn-sm" id="btnFilterRows"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-filter"/></svg>Filtrar</button>' +
          '<button class="btn btn-primary btn-sm" id="btnSendToTrabajo" title="Enviar a Hoja de Trabajo"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-page-trabajo"/></svg>Trabajo</button>' +
          '<button class="btn btn-secondary btn-sm" id="btnExport"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-download"/></svg>Exportar</button>' +
        '</div>' +
      '</div>' +
      '<div id="datosFilterBar" style="display:none"></div>' +
      '<div class="preview-wrap" style="flex:1;border-radius:0;overflow-y:auto;overflow-x:auto">' +
        '<div id="datosTableContainer" style="display:none">' +
          '<table class="data-table" style="min-width:600px">' +
            '<thead id="datosTableHead"><tr><th style="width:44px">#</th></tr></thead>' +
            '<tbody id="datosTableBody"></tbody>' +
          '</table>' +
        '</div>' +
        '<div id="datosEmptyState" class="datos-empty">' +
          '<div class="datos-empty-mark"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-upload"/></svg></div>' +
          '<div class="datos-empty-title">Sin dataset</div>' +
          '<p>Importá un archivo CSV, Excel o JSON desde el panel de la izquierda.</p>' +
        '</div>' +
      '</div>' +
      '<div class="pagination-bar" id="datosPaginationBar" style="display:none">' +
        '<button class="pg-btn" id="pgFirst" onclick="goPage(0)">«</button>' +
        '<button class="pg-btn" id="pgPrev" onclick="goPage(datosPage-1)">‹</button>' +
        '<span class="pg-info" id="pgInfo"></span>' +
        '<button class="pg-btn" id="pgNext" onclick="goPage(datosPage+1)">›</button>' +
        '<button class="pg-btn" id="pgLast" onclick="goPage(999999)">»</button>' +
        '<select class="pg-size-sel" id="pgSizeSel" onchange="changePageSize(this.value)">' +
          '<option value="25">25/pág</option><option value="50" selected>50/pág</option><option value="100">100/pág</option><option value="250">250/pág</option>' +
        '</select>' +
      '</div>' +
    '</div>';
  },

  analisis: function() { 
    // 1. Mostrar resultado si existe
    if (analisisSelectedTest && analisisResultContent) {
      var testLabel = analisisLastResult && analisisLastResult.testName ? analisisLastResult.testName : analisisSelectedTest;
      var _originName = analisisResultOrigin && analisisResultOrigin.name ? analisisResultOrigin.name : (getCurrentSheet() ? getCurrentSheet().name : '');
      return '<div class="page-body anl-results-scope">' +
        '<div class="anl-result-head anl-sticky-bar">' +
          '<span class="anl-result-title">' + escapeHtml(testLabel) + '</span>' +
          '<span class="anl-result-origin" title="Hoja que originó este análisis">' + escapeHtml(_originName || 'Sin hoja') + '</span>' +
          '<div class="anl-result-actions">' +
            '<button class="btn btn-secondary anl-btn" onclick="analisisResultContent=null;analisisSelectedTest=null;loadPage(&#39;analisis&#39;)">Cerrar resultado</button>' +
          '</div>' +
        '</div>' +
        '<div class="anl-result-summary">' +
          '<span class="anl-sum-item"><span class="anl-sum-k">n</span><span class="anl-sum-v">' +
            (analisisLastResult && analisisLastResult.n != null ? analisisLastResult.n : '—') + '</span></span>' +
          '<span class="anl-sum-item"><span class="anl-sum-k">p</span><span class="anl-sum-v anl-num">' +
            ((typeof formatPValue === 'function') ? formatPValue(analisisLastResult ? analisisLastResult.pValue : null) : '—') + '</span></span>' +
          '<span class="anl-sum-item"><span class="anl-sum-k">α</span><span class="anl-sum-v anl-num">' +
            (analisisLastResult && analisisLastResult.alfa != null ? analisisLastResult.alfa : '—') + '</span></span>' +
          '<span class="anl-sum-decision' + (analisisLastResult && analisisLastResult.significativo === true ? ' is-sig' : '') + '">' +
            (analisisLastResult && analisisLastResult.significativo === true ? 'Rechazar H₀'
              : (analisisLastResult && analisisLastResult.significativo === false ? 'No rechazar H₀' : '—')) + '</span>' +
        '</div>' +
        '<div class="page-card anl-result-card">' +
          '<div class="page-card-body anl-result-body">' + analisisResultContent + '</div>' +
        '</div>' +
      '</div>';
    }

    // 2. Mostrar cards si hay tests seleccionados en el sidebar
    var sideTests = getSidebarSelectedTests();
    if (sideTests.length > 0) {
      return buildStatCardsHTML(sideTests);
    }
    
    // 3. Estado inicial / carga (wrapper con tres secciones solapadas)
    return '<div class="page-body">' +
      // Wrapper con tres secciones que se solapan
      '<div id="analisis-content-wrapper" class="analisis-wrapper" style="flex:1;position:relative;overflow:hidden">' +
        // MAIN 1: Estado inicial (sin analíticos seleccionados)
        '<div class="analisis-main analisis-main-initial" style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:20px' + (analisisSelectedTest ? ';display:none' : '') + '">' +
          '<div class="anl-empty">' +
            '<div class="anl-empty-mark"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-page-analisis"/></svg></div>' +
            '<h3>Sin análisis todavía</h3>' +
            '<p>Elegí un test en el menú Análisis, configuralo y ejecutalo. El resultado queda acá con sus métricas y su decisión.</p>' +
            '<div class="anl-empty-steps">' +
              '<span><b>01</b> Elegir test</span>' +
              '<span><b>02</b> Ejecutar</span>' +
              '<span><b>03</b> Revisar</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        // MAIN 2: Estado de carga/ejecución (cuando hay test seleccionado pero sin resultado)
        '<div class="analisis-main analisis-main-loading" style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:20px' + (analisisSelectedTest && !analisisResultContent ? '' : ';display:none') + '">' +
          '<div style="text-align:center;padding:40px;width:100%;max-width:500px">' +
            '<div style="font-size:15px;font-weight:500;color:var(--text-muted);margin-bottom:8px">Ejecutando: ' + (analisisSelectedTest || '...') + '</div>' +
            '<div style="height:4px;background:var(--border);border-radius:2px;overflow:hidden;margin:16px 0">' +
              '<div style="height:100%;width:30%;background:var(--accent);animation:analisis-loading 1.5s infinite"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        // MAIN 3: Estado de resultados (cuando hay resultado disponible)
        '<div class="analisis-main analisis-main-results" style="position:absolute;top:0;left:0;right:0;bottom:0;padding:20px;overflow-y:auto' + (analisisResultContent ? '' : ';display:none') + '">' +
          '<div class="anl-result-inline anl-results-scope" style="background:var(--card-bg);border:1px solid var(--border);border-radius:8px;padding:20px">' +
            '<div class="anl-sticky-bar" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--border)">' +
              '<span style="font-size:14px;font-weight:600;color:var(--text-primary)">' + (analisisLastResult ? analisisLastResult.testName : 'Resultado') + '</span>' +
              '<span class="anl-result-origin" title="Hoja que originó este análisis">' + escapeHtml((analisisResultOrigin && analisisResultOrigin.name) || (getCurrentSheet() ? getCurrentSheet().name : 'Sin hoja')) + '</span>' +
              '<div style="display:flex;gap:6px">' +
                '<button class="btn btn-secondary" style="font-size:11px;padding:4px 8px" onclick="analisisResultContent=null;analisisSelectedTest=null;loadPage(&#39;analisis&#39;)">Cerrar</button>' +
              '</div>' +
            '</div>' +
            '<div>' + (analisisResultContent || '<div style="color:var(--text-faint)">Sin resultados</div>') + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<style>@keyframes analisis-loading{0%{transform:translateX(-100%)}50%{transform:translateX(100%)}100%{transform:translateX(-100%)}}</style>' +
    '</div>';
  },
  visualizacion: function() { return '<div class="page-body viz-root" style="display:flex;flex-direction:column;height:100%;padding:0;overflow:hidden">' +
    '<div class="viz-gallery-bar">' +
      '<div class="viz-gallery-meta">Gráficos guardados <strong id="vizGalCount">0</strong></div>' +
      '<button class="viz-clear-btn" id="vizGalClear" type="button" onclick="vizClearGallery()" title="Borrar todos los gráficos guardados" aria-label="Borrar todos los gráficos guardados">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>' +
        '<span>Borrar todo</span>' +
      '</button>' +
    '</div>' +
    '<div class="gallery" id="vizGallery"><div class="gal-label">Gráficos guardados</div></div>' +
    '<div class="chart-area">' +
      '<div class="empty-state" id="vizEmptyState">' +
        '<div class="empty-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-page-visualizacion"/></svg></div>' +
        '<h3>Sin gráfico activo</h3>' +
        '<p>Elegí tipo, variables y estilo en el panel izquierdo; después, Renderizar.</p>' +
        '<div class="empty-steps">' +
          '<div class="estep"><div class="estep-num">1</div>Tipo</div>' +
          '<div class="estep"><div class="estep-num">2</div>Variables</div>' +
          '<div class="estep"><div class="estep-num">3</div>Estilo</div>' +
          '<div class="estep"><div class="estep-num">4</div>Renderizar</div>' +
        '</div>' +
      '</div>' +
      '<div class="chart-wrapper" id="vizChartWrapper">' +
        '<div class="chart-type-tag" id="vizChartTypeTag"></div>' +
        '<div class="chart-ttl" id="vizChartTtl"></div>' +
        '<div class="canvas-wrap"><canvas id="vizMainChart"></canvas></div>' +
      '</div>' +
    '</div>' +
    '<div class="toolbar">' +
      '<div class="toolbar-info" id="vizToolbarInfo">Sin datos renderizados</div>' +
      '<span id="vizGalNav" style="display:none;gap:4px;align-items:center">' +
        '<button class="tbtn" onclick="_V_galleryNavigate(-1)" title="Anterior">◀</button>' +
        '<button class="tbtn" onclick="_V_galleryNavigate(1)" title="Siguiente">▶</button>' +
        '<span style="font-size:10px;color:var(--t3);margin-left:2px">A / D</span>' +
      '</span>' +
      '<button class="tbtn" onclick="vizExportPNG()">PNG</button>' +
      '<div class="tbtn-dropdown">' +
        '<button class="tbtn" onclick="vizDownloadGallery()" title="Descargar galería completa">Galería</button>' +
        '<div class="tbtn-dropdown-menu" id="vizDownloadMenu">' +
          '<button class="tbtn-dropdown-item" onclick="vizDownloadGalleryZip()" style="width:100%;text-align:left;padding:8px 12px;background:transparent;border:none;color:var(--t1);font:inherit;cursor:pointer;display:flex;align-items:center;gap:8px" onmouseover="this.style.background=\'var(--bg3)\'" onmouseout="this.style.background=\'transparent\'">Descargar ZIP (JPEGs)</button>' +
          '<button class="tbtn-dropdown-item" onclick="vizDownloadGalleryPDF()" style="width:100%;text-align:left;padding:8px 12px;background:transparent;border:none;color:var(--t1);font:inherit;cursor:pointer;display:flex;align-items:center;gap:8px" onmouseover="this.style.background=\'var(--bg3)\'" onmouseout="this.style.background=\'transparent\'">Descargar PDF</button>' +
        '</div>' +
      '</div>' +
      '<button class="tbtn" onclick="vizToggleFS()">Pantalla completa</button>' +
    '</div>' +
  '</div>'; },
  reportes: function() { return '<div class="page-body"><div id="reportes-editor-container"></div></div>'; },
  auditoria: function() { return '<div class="page-body"><div id="auditoria-container" style="width:100%"></div></div>'; },
  usuarios: function() { return '<div class="page-body"><div id="usuarios-container" style="width:100%"></div></div>'; },
  ml: function() { return typeof MLManager !== 'undefined' ? MLManager.buildRightPanel() : ''; },
  firmarReporte: function() { return '<div class="page-body" style="display:flex;flex-direction:column;gap:12px;height:100%">' +
    '<div class="page-card" style="flex:1;display:flex;flex-direction:column;min-height:0">' +
      '<div class="page-card-header"><span class="page-card-icon">📄</span><span class="page-card-title">Vista previa del reporte</span><button onclick="firmaToggleFS()" style="margin-left:auto;padding:5px 10px;border-radius:5px;font-size:11px;font-weight:600;cursor:pointer;background:rgba(124,106,247,.12);color:#9d94f5;border:none;font-family:inherit;transition:all .14s;display:flex;align-items:center" title="Pantalla completa" onmouseover="this.style.background=\'rgba(124,106,247,.22)\'" onmouseout="this.style.background=\'rgba(124,106,247,.12)\'"><span style="font-size:22px;line-height:1">⛶</span></button></div>' +
      '<div class="page-card-body" id="firmaPreview" style="flex:1;padding:0;overflow:auto;display:flex;align-items:center;justify-content:center;min-height:300px">' +
        '<div style="color:var(--text-primary);font-size:13px">Carga un reporte .html para previsualizarlo aquí</div></div></div></div>'; },
  'modelo-estadistico': function() { return typeof MLStatsManager !== 'undefined' ? MLStatsManager.renderModelPage() : '<div class="page-body"><div style="color:var(--text-faint)">Modelo no disponible</div></div>'; },
  dispositivos: function() { return '<div class="page-body"><div id="dsp-container"></div></div>'; },
  despliegue: function() { return typeof DespliegueUI !== 'undefined' ? DespliegueUI.buildRightPanel() : '<div class="page-body"><div style="color:var(--text-faint)">Panel no disponible</div></div>'; }
};

var _PAGES = (typeof SIGMA_PAGES !== 'undefined') ? SIGMA_PAGES : [];
var pageIcons = {};
var pageTitles = {};
var pageOrder = {};
var _SIGMA_PAGE_GROUP = {};
_PAGES.forEach(function(p, i) {
  pageIcons[p.id] = p.icon;
  pageTitles[p.id] = p.title;
  pageOrder[p.id] = i;
  if (p.lazyGroup) _SIGMA_PAGE_GROUP[p.id] = p.lazyGroup;
});

function loadPage(name, _retry) {
  if (typeof hideColStatsForRender === 'function') hideColStatsForRender();
  else if (typeof hideColStats === 'function') hideColStats();
  if (typeof hideDatasetPreviewForRender === 'function') hideDatasetPreviewForRender();
  else if (typeof hideDatasetPreview === 'function') hideDatasetPreview();
  try {
  if (name !== 'login' && typeof _getAllowedPages === 'function') {
    var allowed = _getAllowedPages();
    if (allowed.indexOf(name) === -1) {
      showToast('🔒 No tienes acceso a esta página');
      var fallback = allowed.length ? allowed[0] : 'datos';
      if (name !== fallback) { name = fallback; } else { return; }
    }
  }
  // Última página pedida: si el usuario cambia mientras un grupo carga,
  // el callback no debe devolverlo a la página anterior.
  try { window.__sigmaPageWanted = name; } catch (e) {}
  var _grp = _SIGMA_PAGE_GROUP[name];
  if (_grp && !_retry && typeof window !== 'undefined' &&
      typeof window.__sigmaLoadGroup === 'function' &&
      typeof window.__sigmaGroupReady === 'function' &&
      !window.__sigmaGroupReady(_grp)) {
    window.__sigmaPageLoading = window.__sigmaPageLoading || {};
    if (!window.__sigmaPageLoading[name]) {
      window.__sigmaPageLoading[name] = true;
      try {
        rightPaneBody.innerHTML = '<div class="page-body"><div style="padding:28px;color:var(--text-faint);font-size:13px">Cargando ' + (pageTitles[name] || name) + '…</div></div>';
      } catch (e) {}
      window.__sigmaLoadGroup(_grp).then(function() {
        delete window.__sigmaPageLoading[name];
        if (window.__sigmaPageWanted !== name) return;
        try { loadPage(name, true); } catch (e) { showToast('Error al cargar ' + name + ': ' + e.message, 1); }
      });
    }
    return;
  }
  currentPage = name;
  try { if (typeof _storageScope === 'function') _storageScope().sSet('sigmaPro_lastPage', JSON.stringify(name)); } catch (e) {}
  document.querySelectorAll('.snav-card').forEach(function(n){ n.classList.remove('active'); n.removeAttribute('aria-current'); });
  var navEl = document.querySelector('.snav-card[data-page="' + name + '"]');
  if (navEl) { navEl.classList.add('active'); navEl.setAttribute('aria-current', 'page'); }
  var pageTab = tabbar.querySelector('[data-page-tab="' + name + '"]');
  if (!pageTab) {
    pageTab = document.createElement('div'); pageTab.className = 'tab'; pageTab.dataset.pageTab = name;
    pageTab.innerHTML = pageTitles[name] + ' <span class="tab-close" aria-hidden="true">×</span>';
    var _ref = tabbar.querySelector('.tabbar-spacer');
    var _order = pageOrder[name];
    if (_order !== undefined) {
      var _tabs = tabbar.querySelectorAll('.tab[data-page-tab]');
      for (var _i = 0; _i < _tabs.length; _i++) {
        var _other = pageOrder[_tabs[_i].dataset.pageTab];
        if (_other !== undefined && _other > _order) { _ref = _tabs[_i]; break; }
      }
    }
    tabbar.insertBefore(pageTab, _ref);
    initTabEl(pageTab);
    pageTab.querySelector('.tab-close').addEventListener('click', function(e){ closeTab(pageTab, e); });
    pageTab.addEventListener('click', function(e){ if (!e.target.classList.contains('tab-close')) { makeTabActive(pageTab); try{loadPage(name)}catch(ex){showToast('Error: '+ex.message,1)} } });
  }
  makeTabActive(pageTab);
  if (name === 'analisis' && typeof _validarSeleccionActual === 'function') {
    try { _validarSeleccionActual(true); } catch (_e) {}
  }
  leftPaneTitle.textContent = pageTitles[name];
  rightPaneTitle.textContent = pageTitles[name];
  var leftFn = leftPanels[name];
  try { leftPaneBody.innerHTML = leftFn ? leftFn() : ''; } catch(e) { leftPaneBody.innerHTML = '<div style="padding:20px;color:#f87171;font-size:13px">Error en panel izquierdo: ' + escapeHtml(e.message) + '</div>'; }
  leftPaneBody.style.overflow = (name === 'datos') ? 'hidden' : '';
  document.getElementById('paneLeft')?.classList.toggle('pane-reportes', name === 'reportes');
  document.getElementById('paneLeft')?.classList.toggle('pane-ml', name === 'ml');
  document.getElementById('paneLeft')?.classList.toggle('pane-trabajo', name === 'trabajo');
  document.getElementById('paneLeft')?.classList.toggle('pane-firmarReporte', name === 'firmarReporte');
  document.getElementById('paneLeft')?.classList.toggle('pane-datos', name === 'datos');
  document.getElementById('paneLeft')?.classList.toggle('pane-analisis', name === 'analisis');
  document.getElementById('paneLeft')?.classList.toggle('pane-reportes', name === 'reportes');
  document.getElementById('paneLeft')?.classList.toggle('pane-visualizacion', name === 'visualizacion');
  // El panel siempre arranca en su mínimo permitido (se puede ensanchar, pero
  // al entrar a cada página vuelve al mínimo).
  try {
    var _pl = document.getElementById('paneLeft');
    if (_pl) _pl.style.width = paneMinWidthFor(name) + 'px';
  } catch (_e) {}
  var rightFn = rightPanels[name];
  try { rightPaneBody.innerHTML = rightFn ? rightFn() : '<div class="page-body"><div style="color:var(--text-faint)">Página no encontrada</div></div>'; } catch(e) { rightPaneBody.innerHTML = '<div class="page-body"><div style="padding:20px;color:#f87171;font-size:13px">Error al cargar página: ' + escapeHtml(e.message) + '</div></div>'; }
  if (name === 'trabajo') {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(syncSheetTabsOverflow);
    else setTimeout(syncSheetTabsOverflow, 0);
  }
  if (name === 'datos' || name === 'trabajo') rightPaneBody.classList.add('flush');
  else rightPaneBody.classList.remove('flush');

  if (name === 'analisis') { setTimeout(function() { try {
    updateAnalisisDatasetBadge();
    updateColumnAnalysisSummary();
  } catch(e) { showToast('Error en análisis: ' + e.message, 1); } }, 30); }
  if (name === 'datos') { setTimeout(function() { try { initDatosPage(); } catch(e) { showToast('Error en datos: ' + e.message, 1); } }, 60); }
  if (name === 'trabajo') { setTimeout(function() { try { initTrabajoKeyboard(); renderLimitsPanel(); } catch(e) { showToast('Error en trabajo: ' + e.message, 1); } }, 30); }
  if (name === 'visualizacion') {
    var pl = document.getElementById('paneLeft');
    if (pl) pl.style.width = '480px';
    setTimeout(function() { try { initVizPage(); } catch(e) { showToast('Error en visualización: ' + e.message, 1); } }, 60);
  }
  if (name === 'reportes') { setTimeout(function() { try { if (typeof ReporteManager !== 'undefined') ReporteManager.buildReportesView(); } catch(e) { showToast('Error en reportes: ' + e.message, 1); } }, 60); }
  if (name === 'auditoria') { setTimeout(function() { try {
    if (!_auditoriaInited && typeof AuditoriaManager !== 'undefined') { AuditoriaManager.init(API_URL); _auditoriaInited = true; }
    if (typeof AuditoriaManager !== 'undefined') AuditoriaManager.buildView();
  } catch(e) { showToast('Error en auditoría: ' + e.message, 1); } }, 60); }
  if (name === 'usuarios') { setTimeout(function() { try {
    if (!_usuariosInited && typeof UsuariosManager !== 'undefined') { UsuariosManager.init(API_URL); _usuariosInited = true; }
    if (typeof UsuariosManager !== 'undefined') UsuariosManager.buildView();
  } catch(e) { showToast('Error en usuarios: ' + e.message, 1); } }, 60); }
  if (name === 'firmarReporte') { setTimeout(function() { try { initFirmarReportePage(); } catch(e) { showToast('Error en firma: ' + e.message, 1); } }, 60); }
  if (name === 'ml') { setTimeout(function() { try { if (typeof MLManager !== 'undefined') MLManager.init(); } catch(e) { showToast('Error en ML: ' + e.message, 1); } }, 60); }
  if (name === 'modelo-estadistico') { setTimeout(function() { try { if (typeof MLStatsManager !== 'undefined') MLStatsManager.init(); } catch(e) { showToast('Error en modelo: ' + e.message, 1); } }, 60); }
  if (name === 'dispositivos') { setTimeout(function() { try { if (typeof DispositivosManager !== 'undefined') { DispositivosManager.init(API_URL); DispositivosManager.buildView(); } } catch(e) { showToast('Error en dispositivos: ' + e.message, 1); } }, 60); }
  if (name === 'despliegue') { setTimeout(function() { try { if (typeof DespliegueUI !== 'undefined') DespliegueUI.init(); } catch(e) { showToast('Error en despliegue: ' + e.message, 1); } }, 60); }
  updateBottomNav(name);
  updateToolsMenuState();
  updateRibbonNavPopup();
  } catch(e) { showToast('Error al cambiar de página: ' + e.message, 1); }
}

function updateToolsMenuState() {
  setTimeout(function() {
    var isTrabajo = currentPage === 'trabajo';
    var items = document.querySelectorAll('.menu-item[data-menu="Tools"] .dd-item[data-action]');
    items.forEach(function(item) {
      if (isTrabajo) {
        item.classList.remove('disabled');
      } else {
        item.classList.add('disabled');
      }
    });
  }, 10);
}

document.querySelector('.sidebar-nav')?.addEventListener('click', function(e) {
  var item = e.target.closest('.snav-card[data-page]');
  if (item) loadPage(item.dataset.page);
});

// ── Iconos de página (sprite SVG; reemplaza los emoji del registro) ──
var PAGE_ICON_SYMBOL = {
  datos: 'i-page-datos',
  trabajo: 'i-page-trabajo',
  analisis: 'i-page-analisis',
  visualizacion: 'i-page-visualizacion',
  reportes: 'i-page-reportes',
  firmarReporte: 'i-page-firmar',
  ml: 'i-page-ml',
  'modelo-estadistico': 'i-page-modelo',
  auditoria: 'i-page-auditoria',
  usuarios: 'i-page-usuarios',
  dispositivos: 'i-page-dispositivos',
  despliegue: 'i-page-despliegue'
};
function pageIconSvg(pageId) {
  var symbol = PAGE_ICON_SYMBOL[pageId];
  if (!symbol) return '';
  return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#' + symbol + '"/></svg>';
}

// ── Sidebar nav (generada desde SIGMA_PAGES) ──
function buildSidebarNav() {
  var nav = document.querySelector('.sidebar-nav');
  if (!nav || typeof SIGMA_PAGES === 'undefined') return;
  nav.textContent = '';
  var groups = (typeof SIGMA_PAGE_GROUPS !== 'undefined') ? SIGMA_PAGE_GROUPS : [];
  groups.forEach(function(g) {
    var section = document.createElement('section');
    section.className = 'snav-group';
    section.setAttribute('aria-label', g.label);
    var title = document.createElement('div');
    title.className = 'nav-section-title';
    title.textContent = g.label;
    section.appendChild(title);
    SIGMA_PAGES.filter(function(p) { return p.group === g.id; }).forEach(function(p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'snav-card';
      btn.dataset.page = p.id;
      var icon = document.createElement('span');
      icon.className = 'nav-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = pageIconSvg(p.id);
      var tx = document.createElement('span');
      tx.className = 'snav-tx';
      var name = document.createElement('b');
      name.textContent = p.label;
      var desc = document.createElement('span');
      desc.textContent = p.desc;
      tx.appendChild(name);
      tx.appendChild(desc);
      var chev = document.createElement('span');
      chev.className = 'snav-chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '›';
      btn.appendChild(icon);
      btn.appendChild(tx);
      btn.appendChild(chev);
      section.appendChild(btn);
    });
    nav.appendChild(section);
  });
}

// ── Ribbon nav popup (collapsed sidebar) ──
function buildRibbonNavPopup() {
  var popup = document.getElementById('ribbonNavPopup');
  if (!popup) return;
  popup.innerHTML = '';
  document.querySelectorAll('.snav-card[data-page]').forEach(function(item) {
    var page = item.dataset.page;
    if (typeof _getAllowedPages === 'function' && _getAllowedPages().indexOf(page) === -1) return;
    var icon = pageIconSvg(page);
    var label = pageTitles[page] || page;
    var el = document.createElement('div');
    el.className = 'ribbon-nav-item' + (currentPage === page ? ' active' : '');
    el.dataset.page = page;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', label);
    if (currentPage === page) el.setAttribute('aria-current', 'page');
    el.innerHTML = '<span class="ribbon-nav-ico">' + icon + '</span><span>' + label + '</span>';
    el.addEventListener('click', function() {
      loadPage(page);
      document.getElementById('ribbonNavPopup').classList.remove('open');
    });
    popup.appendChild(el);
  });
}

function updateRibbonNavPopup() {
  document.querySelectorAll('.ribbon-nav-item').forEach(function(el) {
    var active = el.dataset.page === currentPage;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

// ── Mobile sidebar backdrop close ──
document.getElementById('sidebarBackdrop')?.addEventListener('click', function() {
  document.getElementById('sidebar')?.classList.remove('open');
  this.classList.remove('show');
});

// ── Dropdown toggle for sidebar toolbar ──
function toggleDropdown(btn) {
  var menu = btn.nextElementSibling;
  if (!menu || !menu.classList.contains('dd-menu')) return;
  var isOpen = menu.classList.contains('open');
  // Close all other dropdowns
  document.querySelectorAll('.tb-dropdown .dd-menu.open').forEach(function(m){ m.classList.remove('open'); });
  if (!isOpen) menu.classList.add('open');
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('.tb-dropdown')) {
    document.querySelectorAll('.tb-dropdown .dd-menu.open').forEach(function(m){ m.classList.remove('open'); });
  }
});

// ═══════════════════════════════════════
// BOTTOM NAVIGATION BAR
// ═══════════════════════════════════════
const WORKFLOW = _PAGES.filter(function(p) { return p.workflow; }).map(function(p) {
  return { id: p.id, icon: p.icon, name: p.workflowName || p.label };
});

const workflowIds = WORKFLOW.map(p => p.id);

function updateBottomNav(name) {
  var dotsEl   = document.getElementById('stepIndicator');
  var navLabel = document.getElementById('navCurrentPage');
  var btnPrev  = document.getElementById('btnPrev');
  var btnNext  = document.getElementById('btnNext');
  if (!dotsEl || !navLabel) return;

  var title = pageTitles[name] || name;
  navLabel.textContent = title;

  var idx = workflowIds.indexOf(name);
  var isWorkflowPage = idx !== -1;

  dotsEl.innerHTML = '';
  WORKFLOW.forEach(function(page, i) {
    var dot = document.createElement('div');
    dot.className = 'step-dot';
    if (isWorkflowPage) {
      if (i === idx) dot.classList.add('active');
      else if (i < idx) dot.classList.add('done');
    }
    dot.title = page.name;
    dot.setAttribute('role', 'button');
    dot.setAttribute('tabindex', '0');
    dot.setAttribute('aria-label', 'Ir a ' + page.name);
    if (isWorkflowPage && i === idx) dot.setAttribute('aria-current', 'step');
    dot.addEventListener('click', function() { loadPage(page.id); });
    dotsEl.appendChild(dot);
  });

  if (btnPrev) btnPrev.disabled = !isWorkflowPage || idx <= 0;
  if (btnNext) btnNext.disabled = !isWorkflowPage || idx >= WORKFLOW.length - 1;
}

// ── Bottom nav button events ──
document.getElementById('btnPrev')?.addEventListener('click', function() {
  var idx = workflowIds.indexOf(currentPage);
  if (idx > 0) loadPage(workflowIds[idx - 1]);
});
document.getElementById('btnNext')?.addEventListener('click', function() {
  var idx = workflowIds.indexOf(currentPage);
  if (idx < WORKFLOW.length - 1 && idx !== -1) loadPage(workflowIds[idx + 1]);
});

// ── Keyboard navigation ──
document.addEventListener('keydown', function(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') {
    var idx = workflowIds.indexOf(currentPage);
    if (idx > 0) { e.preventDefault(); loadPage(workflowIds[idx - 1]); }
  }
  if (e.key === 'ArrowRight') {
    var idx = workflowIds.indexOf(currentPage);
    if (idx >= 0 && idx < WORKFLOW.length - 1) { e.preventDefault(); loadPage(workflowIds[idx + 1]); }
  }
});


// ── Muesca de perfil: montar en el shell activo ──
(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function boot() {
    try { mountPerfilNotch(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
  window.addEventListener('sigma-area', function () { setTimeout(boot, 0); });
  window.addEventListener('resize', function () { setTimeout(boot, 0); });
})();
