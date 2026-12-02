// ════════════════════════════════════════════════════════════════
// indexx-viz.js — Visualización (rediseño z_error.md adaptado)
// ════════════════════════════════════════════════════════════════

// ══ STATE ═══════════════════════════════════════════════════════
var _V = {
  cat: 'comp',
  type: null,
  vals: {},
  palette: 'violet',
  opts: { legend: true, grid: true, anim: true, smooth: true },
  chart: null,
  gallery: [],
  _selectedForReport: null,
};

// ══ CONSTANTS ════════════════════════════════════════════════════
var _V_ACC = 'currentColor';
var _V_ACC2 = 'currentColor';
var _V_ACCL = 'currentColor';
var _V_SEP = 'currentColor';

var _V_PALETTES = [
  { id: 'violet', lbl: 'Azul', c: ['#2f81f7','#58a6ff','#a5d6ff','#1f6feb','#cae8ff'] },
  { id: 'ocean',  lbl: 'Océano',  c: ['#0ea5e9','#38bdf8','#7dd3fc','#0369a1','#bae6fd'] },
  { id: 'coral',  lbl: 'Coral',   c: ['#f97316','#fb923c','#fdba74','#c2410c','#fed7aa'] },
  { id: 'forest', lbl: 'Bosque',  c: ['#22c55e','#4ade80','#86efac','#15803d','#bbf7d0'] },
  { id: 'rose',   lbl: 'Rosa',    c: ['#ec4899','#f472b6','#fbcfe8','#9d174d','#fce7f3'] },
  { id: 'sunset', lbl: 'Sunset',  c: ['#f97316','#eab308','#84cc16','#06b6d4','#8b5cf6'] },
  { id: 'claro',  lbl: 'Claro',   c: ['#2563eb','#dc2626','#16a34a','#d97706','#9333ea'] },
];

function _V_destroyChart() {
  if (_V.chart) { try { _V.chart.destroy(); } catch(e) {} _V.chart = null; }
  _V._lastType = null; // OPT-5: invalida reutilización de instancia
}

// ══ CROSSHAIR PLUGIN ════════════════════════════════════════════
var _V_xhair = { x: null, y: null, show: false };

var _V_crosshairPlugin = {
  id: 'crosshair',
  afterDraw: function(chart) {
    if (!_V_xhair.show || _V_xhair.x === null) return;
    var chartArea = chart.chartArea;
    if (!chartArea) return;
    var ctx = chart.ctx;
    var x = _V_xhair.x;
    var y = _V_xhair.y;

    ctx.save();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(47,129,247,0.55)';
    ctx.lineWidth = 2;

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = 'rgba(47,129,247,0.5)';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 2 * Math.PI);
    ctx.fill();

    ctx.restore();
  },
};

if (typeof Chart !== 'undefined') {
  Chart.register(_V_crosshairPlugin);
}

var _V_CATS = [
  { id: 'comp',  lbl: 'Comparación', types: ['barras','agrupadas','apiladas'] },
  { id: 'dist',  lbl: 'Distribución', types: ['histograma','dispersion','burbuja'] },
  { id: 'tend',  lbl: 'Tendencia',   types: ['lineas','area','multi'] },
  { id: 'comp2', lbl: 'Composición', types: ['circular','dona','polar'] },
  { id: 'stat',  lbl: 'Estadístico', types: ['radar','linealidad','control','dotplot'] },
];

var _V_TYPES = {
  barras:     { lbl: 'Barras',      cat: 'comp',  desc: 'Muestra valores lado a lado.',              svg: _V_svgBarras() },
  agrupadas:  { lbl: 'Agrupadas',   cat: 'comp',  desc: 'Compara series por categoría.',             svg: _V_svgAgrupadas() },
  apiladas:   { lbl: 'Apiladas',    cat: 'comp',  desc: 'Compara partes dentro de cada total.',      svg: _V_svgApiladas() },
  histograma: { lbl: 'Histograma',  cat: 'dist',  desc: 'Explora la distribución de frecuencias.',   svg: _V_svgHistograma() },
  dispersion: { lbl: 'Dispersión',  cat: 'dist',  desc: 'Explora relaciones entre variables.',       svg: _V_svgDispersion() },
  burbuja:    { lbl: 'Burbuja',     cat: 'dist',  desc: 'Compara tres dimensiones con burbujas.',    svg: _V_svgBurbuja() },
  lineas:     { lbl: 'Líneas',      cat: 'tend',  desc: 'Muestra cambios a lo largo del tiempo.',    svg: _V_svgLineas() },
  area:       { lbl: 'Área',        cat: 'tend',  desc: 'Destaca la evolución y la magnitud.',       svg: _V_svgArea() },
  multi:      { lbl: 'Multi',       cat: 'tend',  desc: 'Compara varias series en un mismo eje.',    svg: _V_svgMulti() },
  circular:   { lbl: 'Circular',    cat: 'comp2', desc: 'Representa partes de un total.',            svg: _V_svgCircular() },
  dona:       { lbl: 'Dona',        cat: 'comp2', desc: 'Compara proporciones con un centro libre.', svg: _V_svgDona() },
  polar:      { lbl: 'Polar',       cat: 'comp2', desc: 'Compara valores en un eje radial.',         svg: _V_svgPolar() },
  radar:      { lbl: 'Radar',       cat: 'stat',  desc: 'Compara varias variables en un radar.',     svg: _V_svgRadar() },
  linealidad: { lbl: 'Linealidad',  cat: 'stat',  desc: 'Evalúa la relación lineal entre variables.',svg: _V_svgLinealidad() },
  control:    { lbl: 'Control',     cat: 'stat',  desc: 'Sigue una variable frente a sus límites.',  svg: _V_svgControl() },
  dotplot:    { lbl: 'Puntos',      cat: 'stat',  desc: 'Muestra la dispersión de cada valor.',      svg: _V_svgDotplot() },
};

var _V_AXIS = {
  barras:     [{ k: 'x', lbl: 'Eje X (Categoría)' }, { k: 'y', lbl: 'Eje Y (Valor)' }],
  agrupadas:  [{ k: 'x', lbl: 'Eje X' }, { k: 'y', lbl: 'Eje Y' }, { k: 'grupo', lbl: 'Variable de Grupo' }],
  apiladas:   [{ k: 'x', lbl: 'Eje X' }, { k: 'y', lbl: 'Eje Y' }, { k: 'pila', lbl: 'Variable de Pila' }],
  histograma: [{ k: 'variable', lbl: 'Variable a analizar' }],
  dispersion: [{ k: 'x', lbl: 'Variable X' }, { k: 'y', lbl: 'Variable Y' }],
  burbuja:    [{ k: 'x', lbl: 'Eje X' }, { k: 'y', lbl: 'Eje Y' }, { k: 'r', lbl: 'Radio (tamaño)' }],
  lineas:     [{ k: 'x', lbl: 'Eje X (Tiempo)' }, { k: 'y', lbl: 'Eje Y' }],
  area:       [{ k: 'x', lbl: 'Eje X' }, { k: 'y', lbl: 'Eje Y' }],
  multi:      [{ k: 'x', lbl: 'Eje X' }, { k: 'y1', lbl: 'Serie 1' }, { k: 'y2', lbl: 'Serie 2' }, { k: 'y3', lbl: 'Serie 3 (opcional)' }],
  circular:   [{ k: 'etq', lbl: 'Etiquetas' }, { k: 'val', lbl: 'Valores' }],
  dona:       [{ k: 'etq', lbl: 'Etiquetas' }, { k: 'val', lbl: 'Valores' }],
  polar:      [{ k: 'etq', lbl: 'Categorías' }, { k: 'val', lbl: 'Valores' }],
  radar:      [{ k: 'etq', lbl: 'Categorías' }, { k: 'y', lbl: 'Serie' }],
  linealidad: [{ k: 'x', lbl: 'Variable Independiente (X)' }, { k: 'y', lbl: 'Variable Dependiente (Y)' }],
  control:    [{ k: 'x', lbl: 'Eje X (Tiempo, opcional)' }, { k: 'y', lbl: 'Variable a controlar' }],
  dotplot:    [{ k: 'variable', lbl: 'Variable a analizar' }],
};

// ══ CSS INJECTION ════════════════════════════════════════════════
var _V_CSS_INJECTED = false;

function _V_injectCSS() {
  if (_V_CSS_INJECTED) return;
  _V_CSS_INJECTED = true;
  var css = '.viz-root{--bg0:var(--bg-primary);--bg1:var(--bg-panel);--bg2:var(--bg-secondary);--bg3:var(--item-bg);--bg4:var(--item-hover);--acc:var(--accent);--acc2:var(--accent-hover);--accDim:var(--bg-accent);--accBorder:var(--border);--t1:var(--text-primary);--t2:var(--text-muted);--t3:var(--text-faint);--sep:var(--border);--sepH:var(--border);--sans:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;--r:8px;--rs:5px;font-family:var(--sans);font-size:13px;color:var(--t1)}'
    + '.viz-root .sec{border-bottom:1px solid var(--sep);flex-shrink:0}'
    + '.viz-root .sec-hdr{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;cursor:pointer;user-select:none}'
    + '.viz-root .sec-hdr-label{font-size:10px;font-weight:700;letter-spacing:.9px;color:var(--t2);text-transform:uppercase}'
    + '.viz-root .sec-hdr .chev{color:var(--t3);font-size:10px;transition:transform .2s}'
    + '.viz-root .sec-hdr.closed .chev{transform:rotate(-90deg)}'
    + '.viz-root .sec-body{overflow:hidden;max-height:500px;transition:max-height .25s ease}'
    + '.viz-root .sec-body.closed{max-height:0}'
    + '.viz-root .cat-tabs{display:flex;gap:2px;padding:10px 14px 2px;overflow-x:auto;scrollbar-width:none;flex-shrink:0}'
    + '.viz-root .cat-tabs::-webkit-scrollbar{display:none}'
    + '.viz-root .cat-tab{flex-shrink:0;padding:5px 11px;border-radius:var(--rs);font-size:11px;font-weight:600;cursor:pointer;color:var(--t2);background:transparent;border:none;transition:all .15s;white-space:nowrap}'
    + '.viz-root .cat-tab:hover{color:var(--t1);background:var(--bg3)}'
    + '.viz-root .cat-tab.act{color:var(--acc2);background:var(--accDim)}'
    + '.viz-root .chart-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:10px 14px 14px;overflow-y:auto;max-height:195px;scrollbar-width:thin;scrollbar-color:var(--bg4) transparent}'
    + '.viz-root .ct{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 4px 7px;border-radius:var(--r);border:1.5px solid var(--sep);cursor:pointer;background:var(--bg2);transition:all .14s}'
    + '.viz-root .ct:hover{border-color:var(--accBorder);background:var(--bg3);transform:translateY(-1px)}'
    + '.viz-root .ct.sel{border-color:var(--acc);background:var(--accDim);box-shadow:0 0 0 3px rgba(47,129,247,.08)}'
    + '.viz-root .ct svg{width:42px;height:30px;display:block}'
    + '.viz-root .ct-lbl{font-size:10px;font-weight:600;color:var(--t2);text-align:center}'
    + '.viz-root .ct.sel .ct-lbl{color:var(--acc2)}'
    // ── Rediseño "Tipo de gráfico" (mockup) ──
    + '.viz-root .viz-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}'
    + '.viz-root .viz-card-title-wrap{display:flex;align-items:center;gap:11px;min-width:0}'
    + '.viz-root .viz-card-icon{width:38px;height:38px;display:grid;place-items:center;border:1px solid var(--accBorder);border-radius:12px;background:var(--accDim);color:var(--acc2);flex-shrink:0}'
    + '.viz-root .viz-card-title{font-size:14px;font-weight:750;letter-spacing:-.02em;color:var(--t1)}'
    + '.viz-root .viz-card-sub{font-size:11px;color:var(--t3);margin-top:2px}'
    + '.viz-root .viz-collapse{display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--sep);border-radius:10px;background:var(--bg3);color:var(--t2);cursor:pointer;transition:.18s;flex-shrink:0}'
    + '.viz-root .viz-collapse:hover{color:var(--t1);border-color:var(--accBorder)}'
    + '.viz-root .viz-collapse svg{transition:transform .2s}'
    + '.viz-root .viz-card.collapsed .viz-collapse svg{transform:rotate(-90deg)}'
    + '.viz-root .viz-card-content{display:block}'
    + '.viz-root .viz-card.collapsed .viz-card-content{display:none}'
    + '.viz-root .viz-tabs{display:flex;gap:4px;margin-bottom:14px;padding:4px;border:1px solid var(--sep);border-radius:12px;background:var(--bg0);flex-shrink:0}'
    + '.viz-root .viz-tab{position:relative;flex:1 0 auto;min-width:max-content;padding:8px 7px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--t2);font-size:10.5px;font-weight:700;letter-spacing:-.01em;cursor:pointer;transition:.18s;white-space:nowrap;font-family:var(--sans)}'
    + '.viz-root .viz-tab:hover{color:var(--t1);background:var(--bg3)}'
    + '.viz-root .viz-tab[aria-selected="true"]{color:var(--acc2);border-color:var(--accBorder);background:var(--accDim)}'
    + '.viz-root .viz-tab[aria-selected="true"]::after{content:"";position:absolute;bottom:-5px;left:32%;right:32%;height:2px;background:var(--acc);border-radius:5px}'
    + '.viz-root .viz-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'
    + '.viz-root .viz-option{position:relative;min-width:0;min-height:108px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:11px 7px;border:1px solid var(--sep);border-radius:14px;background:var(--bg2);color:var(--t2);cursor:pointer;text-align:center;transition:transform .18s,border-color .18s,background .18s,box-shadow .18s;font-family:var(--sans)}'
    + '.viz-root .viz-option:hover{transform:translateY(-2px);border-color:var(--accBorder);background:var(--bg3)}'
    + '.viz-root .viz-option[aria-pressed="true"]{color:var(--acc2);border-color:var(--acc);background:var(--accDim);box-shadow:inset 0 0 0 1px var(--accBorder),0 0 0 3px var(--accDim)}'
    + '.viz-root .viz-option svg{width:43px;height:34px;color:var(--acc2);transition:transform .18s;display:block}'
    + '.viz-root .viz-option:hover svg{transform:scale(1.05)}'
    + '.viz-root .viz-option-label{font-size:11px;font-weight:750}'
    + '.viz-root .viz-check{position:absolute;top:8px;right:8px;width:18px;height:18px;display:grid;place-items:center;border-radius:50%;background:var(--acc2);color:#201b35;font-size:11px;font-weight:900;opacity:0;transform:scale(.75);transition:.18s}'
    + '.viz-root .viz-option[aria-pressed="true"] .viz-check{opacity:1;transform:scale(1)}'
    + '.viz-root .viz-card-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;color:var(--t3);font-size:10px}'
    + '.viz-root .viz-hint{display:flex;align-items:center;gap:7px}'
    + '.viz-root .viz-hint svg{color:var(--acc2);flex:none}'
    + '.viz-root .viz-selected{color:var(--acc2);font-weight:700;text-align:right}'
    // Contenido de las cards (Variables/Estilo/Acciones): sin padding duplicado.
    + '.viz-root .viz-card-content .axis-body{padding:0;max-height:none}'
    + '.viz-root .viz-card-content .style-body{padding:0}'
    + '.viz-root .viz-card-content .action-bar{padding:0;border-top:none;background:transparent;margin-top:0}'
    + '.viz-root .axis-body{padding:10px 14px 14px;display:flex;flex-direction:column;gap:9px;overflow-y:auto;max-height:180px;scrollbar-width:thin;scrollbar-color:var(--bg4) transparent}'
    + '.viz-root .axis-hint{color:var(--t3);font-size:11px;padding:2px 0}'
    + '.viz-root .slot{display:flex;flex-direction:column;gap:4px}'
    + '.viz-root .slot-lbl{font-size:11px;font-weight:600;color:var(--t2);display:flex;align-items:center;gap:5px}'
    + '.viz-root .slot-badge{font-size:9px;padding:1px 5px;border-radius:99px;background:var(--accDim);color:var(--acc2);font-weight:700}'
    + '.viz-root .slot-sel{width:100%;padding:7px 28px 7px 10px;background:var(--bg2);border:1.5px solid var(--sep);border-radius:var(--rs);color:var(--t1);font-size:12px;cursor:pointer;outline:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'6\'%3E%3Cpath d=\'M0 0l5 6 5-6z\' fill=\'%237878a0\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 8px center;transition:border-color .14s;font-family:var(--sans)}'
    + '.viz-root .slot-sel:hover{border-color:var(--sepH)}'
    + '.viz-root .slot-sel:focus{border-color:var(--acc)}'
    + '.viz-root .slot-sel option{background:var(--bg2)}'
    + '.viz-root .style-body{padding:10px 14px 14px;display:flex;flex-direction:column;gap:10px}'
    + '.viz-root .style-row{display:flex;flex-direction:column;gap:4px}'
    + '.viz-root .style-lbl{font-size:11px;font-weight:600;color:var(--t2)}'
    + '.viz-root .style-inp{width:100%;padding:7px 10px;background:var(--bg2);border:1.5px solid var(--sep);border-radius:var(--rs);color:var(--t1);font-size:12px;outline:none;transition:border-color .14s;font-family:var(--sans)}'
    + '.viz-root .style-inp:focus{border-color:var(--acc)}'
    + '.viz-root .style-inp::placeholder{color:var(--t3)}'
    + '.viz-root .palettes{display:flex;gap:6px;flex-wrap:wrap}'
    + '.viz-root .pal{padding:5px;border-radius:var(--rs);border:2px solid transparent;cursor:pointer;display:flex;gap:2px;transition:border-color .14s}'
    + '.viz-root .pal.act{border-color:var(--acc)}'
    + '.viz-root .pal-sw{width:13px;height:13px;border-radius:3px}'
    + '.viz-root .toggles{display:flex;gap:6px;flex-wrap:wrap}'
    + '.viz-root .tog{padding:5px 11px;border-radius:var(--rs);font-size:11px;font-weight:600;cursor:pointer;border:1.5px solid var(--sep);background:var(--bg2);color:var(--t2);transition:all .14s}'
    + '.viz-root .tog.on{background:var(--accDim);border-color:var(--accBorder);color:var(--acc2)}'
    + '.viz-root .action-bar{margin-top:auto;padding:12px 14px;display:flex;gap:7px;border-top:1px solid var(--sep);background:var(--bg1);flex-shrink:0}'
    + '.viz-root .btn-viz{padding:9px 6px;border-radius:var(--rs);font-size:12px;font-weight:700;cursor:pointer;border:none;transition:all .15s;display:flex;align-items:center;justify-content:center;gap:5px;font-family:var(--sans)}'
    + '.viz-root .btn-prim{flex:2;background:var(--acc);color:#fff}'
    + '.viz-root .btn-prim:hover{background:var(--acc2);box-shadow:0 2px 16px rgba(47,129,247,.4)}'
    + '.viz-root .btn-sec{flex:1;background:var(--bg3);color:var(--t2);border:1.5px solid var(--sep)}'
    + '.viz-root .btn-sec:hover{background:var(--bg4);color:var(--t1)}'
    + '.viz-root .gallery{display:none;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--sep);background:var(--bg1);overflow-x:auto;flex-shrink:0;scrollbar-width:thin;scrollbar-color:var(--bg4) transparent}'
    + '.viz-root .gallery.visible{display:flex}'
    + '.viz-root .gal-label{flex-shrink:0;font-size:10px;font-weight:700;letter-spacing:.8px;color:var(--t3);text-transform:uppercase;padding-right:6px;border-right:1px solid var(--sep);margin-right:4px}'
    + '.viz-root .gal-thumb{flex-shrink:0;width:90px;height:62px;background:var(--bg2);border:1.5px solid var(--sep);border-radius:var(--rs);overflow:hidden;position:relative;cursor:pointer;transition:border-color .14s}'
    + '.viz-root .gal-thumb:hover{border-color:var(--acc)}'
    + '.viz-root .gal-thumb.active{border-color:var(--acc);border-width:2px;box-shadow:0 0 0 2px var(--accDim),0 2px 10px rgba(47,129,247,.35)}' +
'.viz-root .gal-thumb.active::after{content:"";position:absolute;bottom:-2px;left:2px;right:2px;height:3px;background:var(--acc);border-radius:2px;z-index:3}'
    + '.viz-root .gal-thumb img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.viz-root .gal-noimg{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:var(--t3);background:var(--bg3)}'
    + '.viz-root .gal-del{position:absolute;top:3px;right:3px;width:18px;height:18px;border-radius:50%;background:rgba(0,0,0,.75);border:none;color:#fff;font-size:9px;cursor:pointer;display:none;align-items:center;justify-content:center}'
    + '.viz-root .gal-thumb:hover .gal-del{display:flex}'
    + '.viz-root .gal-name{position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,.65);font-size:9px;color:var(--t2);padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.viz-root .gal-num{position:absolute;top:3px;left:3px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:rgba(47,129,247,.92);color:#fff;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;box-sizing:border-box;z-index:2}'
    + '.viz-root .chart-area{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;overflow:hidden;position:relative;background:var(--bg0)}'
    + '.viz-root .empty-state{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}'
    + '.viz-root .empty-icon{width:72px;height:72px;border-radius:50%;background:var(--accDim);border:1.5px solid var(--accBorder);display:flex;align-items:center;justify-content:center;font-size:30px}'
    + '.viz-root .empty-state h3{font-size:15px;font-weight:700;color:var(--t2)}'
    + '.viz-root .empty-state p{font-size:12px;color:var(--t3);line-height:1.7;max-width:300px}'
    + '.viz-root .empty-steps{display:flex;gap:8px;margin-top:4px}'
    + '.viz-root .estep{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 14px;border-radius:var(--r);border:1px solid var(--sep);background:var(--bg2);font-size:11px;color:var(--t2);min-width:80px}'
    + '.viz-root .estep-num{width:22px;height:22px;border-radius:50%;background:var(--accDim);color:var(--acc2);font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center}'
    + '.viz-root .chart-wrapper{width:100%;height:100%;display:none;flex-direction:column;gap:10px}'
    + '.viz-root .chart-wrapper.vis{display:flex}'
    + '.viz-root .chart-ttl{font-size:15px;font-weight:700;text-align:center;color:var(--t1);flex-shrink:0;letter-spacing:-.2px}'
    + '.viz-root .chart-type-tag{font-size:10px;font-weight:700;letter-spacing:.6px;color:var(--acc2);background:var(--accDim);padding:2px 8px;border-radius:99px;display:inline-block;margin:0 auto;flex-shrink:0;width:fit-content;align-self:center}'
    + '.viz-root .canvas-wrap{flex:1;position:relative;min-height:0;min-width:0}'
    + '.viz-root .canvas-wrap canvas{display:block;width:100%;height:100%}'
    + '.viz-root .toolbar{display:flex;align-items:center;gap:8px;padding:10px 16px;border-top:1px solid var(--sep);background:var(--bg1);flex-shrink:0}'
    + '.viz-root .toolbar-info{flex:1;font-size:11px;color:var(--t3)}'
    + '.viz-root .toolbar-info strong{color:var(--t2);font-weight:600}'
    + '.viz-root .tbtn{padding:6px 12px;border-radius:var(--rs);font-size:11px;font-weight:700;cursor:pointer;background:var(--bg3);color:var(--t2);border:1.5px solid var(--sep);transition:all .14s;font-family:var(--sans)}'
    + '.viz-root .tbtn:hover{background:var(--bg4);color:var(--t1)}'
    + '.viz-root .tbtn-acc{background:var(--accDim);color:var(--acc2);border-color:var(--accBorder)}'
    + '.viz-root .tbtn-dropdown{position:relative;display:inline-block}'
    + '.viz-root .tbtn-dropdown-menu{display:none;position:absolute;bottom:100%;right:0;margin-bottom:4px;background:var(--bg1);border:1px solid var(--sep);border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,.15);min-width:140px;z-index:100;overflow:hidden}'
    + '.viz-root .tbtn-dropdown-item{width:100%;text-align:left;padding:8px 12px;background:transparent;border:none;color:var(--t1);font:inherit;cursor:pointer;display:flex;align-items:center;gap:8px}'
    + '.viz-root .tbtn-dropdown-item:hover{background:var(--bg3)}'
    + '.viz-root .tbtn-dropdown.open .tbtn-dropdown-menu{display:block}'
    + '.viz-root .tbtn-dropdown.open .tbtn{background:var(--bg4);color:var(--t1)}'
    + '.viz-root .tbtn-acc{background:var(--bg3);color:var(--t2);border-color:var(--sep)}'
    + '.viz-root .tbtn-acc:hover{background:var(--bg4);color:var(--t1)}'
    + '.viz-root .viz-tabs{overflow-x:auto;scrollbar-width:none}'
    + '.viz-root .viz-tabs::-webkit-scrollbar{display:none}'
    + '@media (max-width:640px){.viz-root .toolbar{flex-wrap:wrap}.viz-root .toolbar-info{flex-basis:100%}.viz-root .tbtn{white-space:nowrap}.viz-root .viz-options{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    // ── Ola 1: chrome sobrio, miniaturas neutras, un solo acento ──
    + '.viz-root .sec-hdr-label{font-size:11px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--t2)}'
    + '.viz-root .viz-card-title{font-size:14px;font-weight:600;letter-spacing:0}'
    + '.viz-root .viz-card-sub{font-size:11.5px}'
    + '.viz-root .viz-card-icon{width:32px;height:32px;border:1px solid var(--sep);border-radius:8px;background:var(--bg3);color:var(--t2)}'
    + '.viz-root .viz-collapse{width:28px;height:28px;border-radius:6px;border-color:transparent;background:transparent}'
    + '.viz-root .viz-tabs{border-radius:8px;padding:3px}'
    + '.viz-root .viz-tab{font-size:11px;font-weight:500;padding:7px 6px}'
    + '.viz-root .viz-option{min-height:96px;border-radius:10px;box-shadow:none;transition:background .15s,border-color .15s,color .15s}'
    + '.viz-root .viz-option:hover{transform:none;background:var(--bg3);border-color:var(--sep)}'
    + '.viz-root .viz-option:hover svg{transform:none}'
    + '.viz-root .viz-option svg{color:var(--t3)}'
    + '.viz-root .viz-option[aria-pressed="true"]{box-shadow:none}'
    + '.viz-root .viz-option[aria-pressed="true"] svg{color:var(--acc)}'
    + '.viz-root .viz-option-label{font-size:11px;font-weight:500}'
    + '.viz-root .ct:hover{transform:none}'
    + '.viz-root .gal-label{font-size:11px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--t3)}'
    + '.viz-root .chart-type-tag{background:none;padding:0;font-size:11px;font-weight:500;letter-spacing:0;color:var(--t3)}'
    + '.viz-root .btn-prim:hover{box-shadow:none}'
    + '.viz-root .empty-icon{width:52px;height:52px;border:1px solid var(--sep);border-radius:50%;background:var(--bg3);color:var(--t3)}'
    + '.viz-root .empty-icon svg{width:22px;height:22px}'
    + '.viz-root .empty-state h3{font-size:15px;font-weight:600}'
    + '.viz-root .empty-state p{font-size:12px;line-height:1.6;color:var(--t3)}'
    + '.viz-root .empty-steps{gap:14px}'
    + '.viz-root .estep{flex-direction:row;gap:6px;min-width:0;padding:0;border:0;background:none;font-size:11px;color:var(--t3)}'
    + '.viz-root .estep-num{width:auto;height:auto;border-radius:0;background:none;font-family:var(--font-mono);font-size:10px;font-weight:400;color:var(--t2)}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

// ══ SVG THUMBNAILS ════════════════════════════════════════════════
function _V_svg(html) { return '<svg viewBox="0 0 48 36" xmlns="http://www.w3.org/2000/svg">' + html + '</svg>'; }

function _V_svgBarras() { return _V_svg('<rect x="3" y="22" width="8" height="12" rx="1.5" fill="' + _V_ACC + '" opacity=".65"/><rect x="14" y="14" width="8" height="20" rx="1.5" fill="' + _V_ACC + '"/><rect x="25" y="8" width="8" height="26" rx="1.5" fill="' + _V_ACC + '" opacity=".85"/><rect x="36" y="18" width="8" height="16" rx="1.5" fill="' + _V_ACC + '" opacity=".7"/><line x1="1" y1="34" x2="47" y2="34" stroke="' + _V_SEP + '" stroke-width="1"/>'); }
function _V_svgLineas() { return _V_svg('<polyline points="2,28 10,18 20,23 30,10 40,15 47,9" stroke="' + _V_ACC + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="2" cy="28" r="2.2" fill="' + _V_ACC2 + '"/><circle cx="10" cy="18" r="2.2" fill="' + _V_ACC2 + '"/><circle cx="20" cy="23" r="2.2" fill="' + _V_ACC2 + '"/><circle cx="30" cy="10" r="2.2" fill="' + _V_ACC2 + '"/><circle cx="40" cy="15" r="2.2" fill="' + _V_ACC2 + '"/><circle cx="47" cy="9" r="2.2" fill="' + _V_ACC2 + '"/>'); }
function _V_svgArea() { return _V_svg('<path d="M2,28 L10,18 L20,23 L30,10 L40,15 L47,9 L47,34 L2,34Z" fill="' + _V_ACCL + '"/><polyline points="2,28 10,18 20,23 30,10 40,15 47,9" stroke="' + _V_ACC + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'); }
function _V_svgMulti() { return _V_svg('<polyline points="2,28 12,18 22,23 32,11 42,16 47,10" stroke="' + _V_ACC + '" fill="none" stroke-width="1.8" stroke-linecap="round"/><polyline points="2,32 12,26 22,28 32,20 42,24 47,19" stroke="#0ea5e9" fill="none" stroke-width="1.8" stroke-linecap="round"/><polyline points="2,30 12,22 22,18 32,25 42,16 47,22" stroke="#22c55e" fill="none" stroke-width="1.8" stroke-linecap="round"/>'); }
function _V_svgApiladas() { return _V_svg('<rect x="3" y="24" width="8" height="10" rx="1" fill="' + _V_ACC + '"/><rect x="3" y="16" width="8" height="8" rx="1" fill="' + _V_ACC2 + '" opacity=".75"/><rect x="14" y="18" width="8" height="16" rx="1" fill="' + _V_ACC + '"/><rect x="14" y="10" width="8" height="8" rx="1" fill="' + _V_ACC2 + '" opacity=".75"/><rect x="25" y="12" width="8" height="22" rx="1" fill="' + _V_ACC + '"/><rect x="25" y="4" width="8" height="8" rx="1" fill="' + _V_ACC2 + '" opacity=".75"/><rect x="36" y="20" width="8" height="14" rx="1" fill="' + _V_ACC + '"/><rect x="36" y="12" width="8" height="8" rx="1" fill="' + _V_ACC2 + '" opacity=".75"/>'); }
function _V_svgAgrupadas() { return _V_svg('<rect x="3" y="16" width="5" height="18" rx="1" fill="' + _V_ACC + '"/><rect x="9" y="22" width="5" height="12" rx="1" fill="' + _V_ACC2 + '" opacity=".8"/><rect x="18" y="10" width="5" height="24" rx="1" fill="' + _V_ACC + '"/><rect x="24" y="18" width="5" height="16" rx="1" fill="' + _V_ACC2 + '" opacity=".8"/><rect x="33" y="14" width="5" height="20" rx="1" fill="' + _V_ACC + '"/><rect x="39" y="20" width="5" height="14" rx="1" fill="' + _V_ACC2 + '" opacity=".8"/>'); }
function _V_svgHistograma() { return _V_svg('<rect x="2" y="27" width="6" height="7" rx="1" fill="' + _V_ACC + '" opacity=".55"/><rect x="9" y="20" width="6" height="14" rx="1" fill="' + _V_ACC + '" opacity=".7"/><rect x="16" y="10" width="6" height="24" rx="1" fill="' + _V_ACC + '"/><rect x="23" y="14" width="6" height="20" rx="1" fill="' + _V_ACC + '" opacity=".85"/><rect x="30" y="20" width="6" height="14" rx="1" fill="' + _V_ACC + '" opacity=".7"/><rect x="37" y="26" width="6" height="8" rx="1" fill="' + _V_ACC + '" opacity=".55"/><rect x="44" y="30" width="3" height="4" rx="1" fill="' + _V_ACC + '" opacity=".4"/><line x1="1" y1="34" x2="47" y2="34" stroke="' + _V_SEP + '" stroke-width="1"/>'); }
function _V_svgDispersion() { return _V_svg([[5,30],[9,24],[14,28],[18,18],[22,25],[26,14],[30,21],[34,10],[38,18],[43,7]].map(function(p){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5" fill="' + _V_ACC + '" opacity=".8"/>'; }).join('')); }
function _V_svgLinealidad() { return _V_svg([[4,31],[8,26],[13,24],[18,20],[23,18],[28,15],[33,11],[38,9]].map(function(p){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2" fill="' + _V_ACC + '" opacity=".7"/>'; }).join('') + '<line x1="2" y1="33" x2="46" y2="6" stroke="' + _V_ACC2 + '" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>'); }
function _V_svgBurbuja() { return _V_svg('<circle cx="12" cy="24" r="7" fill="' + _V_ACC + '" opacity=".55"/><circle cx="32" cy="13" r="10" fill="' + _V_ACC + '" opacity=".45"/><circle cx="40" cy="27" r="4" fill="' + _V_ACC + '" opacity=".7"/><circle cx="20" cy="29" r="3" fill="' + _V_ACC2 + '" opacity=".8"/><circle cx="22" cy="10" r="5" fill="' + _V_ACC + '" opacity=".5"/>'); }
function _V_svgCircular() { return _V_svg('<circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACCL + '" stroke-width="14"/><circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACC + '" stroke-width="14" stroke-dasharray="36 52" stroke-dashoffset="0"/><circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACC2 + '" stroke-width="14" stroke-dasharray="22 66" stroke-dashoffset="-36"/><circle cx="24" cy="18" r="14" fill="none" stroke="currentColor" stroke-width="14" stroke-dasharray="14 74" stroke-dashoffset="-58"/>'); }
function _V_svgDona() { return _V_svg('<circle cx="24" cy="18" r="13" fill="none" stroke="' + _V_ACC + '" stroke-width="8" stroke-dasharray="36 46" stroke-dashoffset="0"/><circle cx="24" cy="18" r="13" fill="none" stroke="' + _V_ACC2 + '" stroke-width="8" stroke-dasharray="24 58" stroke-dashoffset="-36"/><circle cx="24" cy="18" r="13" fill="none" stroke="currentColor" stroke-width="8" stroke-dasharray="16 66" stroke-dashoffset="-60"/><circle cx="24" cy="18" r="7" fill="none"/>'); }
function _V_svgPolar() { return _V_svg('<circle cx="24" cy="18" r="14" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1"/><circle cx="24" cy="18" r="8" fill="none" stroke="rgba(255,255,255,.04)" stroke-width="1"/><circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACC + '" stroke-width="14" stroke-dasharray="20 68" stroke-dashoffset="0" opacity=".6"/><circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACC2 + '" stroke-width="11" stroke-dasharray="16 72" stroke-dashoffset="-25" opacity=".5"/><circle cx="24" cy="18" r="14" fill="none" stroke="' + _V_ACCL + '" stroke-width="8" stroke-dasharray="12 76" stroke-dashoffset="-48" opacity=".7"/>'); }
function _V_svgRadar() { return _V_svg('<polygon points="24,4 38,14 33,30 15,30 10,14" fill="' + _V_ACCL + '" stroke="' + _V_ACC + '" stroke-width="1.5"/><polygon points="24,10 33,17 29,27 19,27 15,17" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1"/>' + [['24,4'],['38,14'],['33,30'],['15,30'],['10,14']].map(function(p){ var coords = p[0].split(','); return '<circle cx="' + coords[0] + '" cy="' + coords[1] + '" r="2.5" fill="' + _V_ACC2 + '"/>'; }).join('')); }
function _V_svgControl() { return _V_svg('<polyline points="2,28 8,22 14,26 20,14 26,20 32,8 38,16 44,12" stroke="' + _V_ACC + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<line x1="2" y1="12" x2="46" y2="12" stroke="rgba(239,68,68,.7)" stroke-width="1.5" stroke-dasharray="4,3"/>' +
  '<line x1="2" y1="28" x2="46" y2="28" stroke="rgba(239,68,68,.7)" stroke-width="1.5" stroke-dasharray="4,3"/>' +
  '<line x1="2" y1="20" x2="46" y2="20" stroke="rgba(34,197,94,.7)" stroke-width="1.5" stroke-dasharray="4,3"/>'); }
function _V_svgDotplot() { return _V_svg([[5,26],[8,20],[12,24],[15,14],[19,22],[22,10],[26,19],[30,8],[34,17],[39,6],[42,14],[46,11]].map(function(p){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="' + _V_ACC + '"/>'; }).join('') + '<line x1="2" y1="17" x2="47" y2="17" stroke="rgba(34,197,94,.8)" stroke-width="1.8" stroke-dasharray="4,3"/>'); }

// ══ DATA HELPERS ═════════════════════════════════════════════════
function _V_getSheet() {
  if (_V._sheetOverride) return _V._sheetOverride;
  try { return getCurrentSheet() || { headers: [], rows: [] }; } catch(e) { return { headers: [], rows: [] }; }
}

function _V_cols() {
  var sheet = _V_getSheet();
  if (!sheet.headers || !sheet.rows) return { all: [], num: [], cat: [] };
  var num = [], cat = [];
  sheet.headers.forEach(function(col, ci) {
    if (col == null) return;
    var numCount = 0, total = Math.min(sheet.rows.length, 100);
    if (total === 0) { cat.push(String(col)); return; }
    for (var ri = 0; ri < total; ri++) {
      if (ci < sheet.rows[ri].length) {
        var v = sheet.rows[ri][ci];
        if (v !== null && v !== '' && !isNaN(parseFloat(String(v).replace(',', '.'))) && isFinite(v)) numCount++;
      }
    }
    if (numCount > total * 0.5) num.push(String(col));
    else cat.push(String(col));
  });
  return { all: sheet.headers.slice(), num: num, cat: cat };
}

function _V_colData(col, maxLen) {
  if (!col) return [];
  var sheet = _V_getSheet();
  var ci = sheet.headers.indexOf(col);
  if (ci < 0) return [];
  var data = [];
  var limit = maxLen || sheet.rows.length;
  for (var ri = 0; ri < sheet.rows.length && data.length < limit; ri++) {
    if (ci < sheet.rows[ri].length) {
      var v = parseFloat(String(sheet.rows[ri][ci]).replace(',', '.'));
      if (!isNaN(v)) data.push(v);
    }
  }
  return data;
}

function _V_colLabels(col, maxLen) {
  if (!col) return [];
  var sheet = _V_getSheet();
  var ci = sheet.headers.indexOf(col);
  if (ci < 0) return [];
  var labels = [];
  var limit = maxLen || sheet.rows.length;
  for (var ri = 0; ri < sheet.rows.length && labels.length < limit; ri++) {
    if (ci < sheet.rows[ri].length) {
      labels.push(String(sheet.rows[ri][ci]));
    }
  }
  return labels;
}

function _V_numCols() { return _V_cols().num; }
function _V_catCols() { return _V_cols().cat; }

function _V_idxLabels() {
  return _V_getSheet().rows.map(function(_, i) { return String(i + 1); });
}
function _V_idxData(maxLen) {
  var sheet = _V_getSheet();
  var limit = maxLen || sheet.rows.length;
  var data = [];
  for (var i = 0; i < sheet.rows.length && data.length < limit; i++) data.push(i + 1);
  return data;
}

// ══ EXTERNAL API (Reportes) ═══════════════════════════════════
// ¿Este gráfico pertenece al dataset/hoja que tiene el foco ahora?
// ceiling: si dos hojas distintas comparten nombre de columna, no importa aquí;
// comparamos archivo + hoja (nombre e índice), no contenido de columnas.
function _V_graficoPerteneceActual(g) {
  var currentFile = typeof datosCurrentFileName !== 'undefined' ? datosCurrentFileName : '';
  // sourceFile ausente = gráfico guardado antes de persistirlo: no se puede comparar por archivo.
  // Con un dataset cargado se valida por hoja; sin dataset cargado se deja en hold (por si se borró).
  var legacy = (g.sourceFile == null);
  if (legacy) { if (!currentFile) return false; }
  else if (g.sourceFile !== currentFile) return false;
  var currentSheet = '';
  var currentSheetIdx = -1;
  if (typeof trabajoSheets !== 'undefined' && typeof trabajoActiveSheetIndex !== 'undefined') {
    var s = trabajoSheets[trabajoActiveSheetIndex];
    currentSheet = s ? s.name : '';
    currentSheetIdx = trabajoActiveSheetIndex;
  }
  if (currentSheet !== '') {
    if (!(g.sourceSheetName === currentSheet || g.sourceSheetIndex === currentSheetIdx)) return false;
  }
  // Adopción pegajosa: un gráfico heredado (sin sourceFile) que ya se ha
  // validado contra el dataset/hoja actuales queda con su origen fijado. Sin
  // esto se asumía el dataset actual en cada llamada y un gráfico de otro
  // archivo podía entrar en el reporte de un dataset distinto.
  if (legacy) g.sourceFile = currentFile;
  return true;
}

window.Visualizacion = {
  // Conteo de gráficos asociados a un archivo/hoja (para avisos al borrar datos).
  _countChartsForFile: function(file) {
    if (!_V.gallery) return 0;
    if (!file) return _V.gallery.length; // sin archivo de referencia: todos pueden quedar huérfanos
    return _V.gallery.filter(function(g) {
      return !g.sourceFile || g.sourceFile === file;
    }).length;
  },
  _countChartsForSheet: function(sheetName, file) {
    if (!_V.gallery || !sheetName) return 0;
    return _V.gallery.filter(function(g) {
      var fileOk = !file || !g.sourceFile || g.sourceFile === file;
      return fileOk && g.sourceSheetName === sheetName;
    }).length;
  },
  _getGalleryGraphs: function() {
    var graficos = [];
    if (typeof _V === 'undefined' || !_V.gallery) return graficos;
    _V.gallery.forEach(function(g) {
      if (!g) return;
      var hold = !_V_graficoPerteneceActual(g);
      var url = g.url;
      if (!url && g.vars) {
        try { url = _V_generateStaticImage(g); } catch(e) { /* skip */ }
      }
      if (url) graficos.push({ id: g.id, imagen: url, titulo: g.title, tipo: g.type || 'desconocido', hold: hold });
    });
    return graficos;
  },
  getGraficosParaReporte: function(includeAll) {
    if (_V._selectedForReport && _V._selectedForReport.length > 0) {
      var all = this._getGalleryGraphs();
      return all.filter(function(g){ return _V._selectedForReport.indexOf(g.id) >= 0; });
    }
    var graficos = [];
    try {
      var cutoff = Date.now() - 30 * 60 * 1000;
      var currentFile = typeof datosCurrentFileName !== 'undefined' ? datosCurrentFileName : null;
      // Gráficos de otro dataset/hoja (hold) nunca entran al reporte,
      // aunque se pida "incluir todos": no tienen sentido sobre datos ajenos.
      _V.gallery.forEach(function(g) {
        if (!g) return;
        if (!_V_graficoPerteneceActual(g)) return;
        if (!includeAll && g.createdAt && g.createdAt < cutoff) return;
        if (currentFile && g.sourceFile && g.sourceFile !== currentFile) return;
        if (g && g.url) graficos.push({ id: g.id, imagen: g.url, titulo: g.title, tipo: g.type || 'desconocido' });
        else if (g && g.vars) {
          var staticImg = _V_generateStaticImage(g);
          if (staticImg) graficos.push({ id: g.id, imagen: staticImg, titulo: g.title, tipo: g.type || 'desconocido' });
        }
      });
      if (graficos.length === 0 && _V.chart && _V.chart.canvas) {
        graficos.push({ id: null, imagen: _V.chart.canvas.toDataURL('image/jpeg', 0.7), titulo: (document.getElementById('vizChartTtl') || {}).textContent || 'Gráfico', tipo: _V.type || 'desconocido' });
      }
    } catch(e) { console.warn('[Viz] Error en getGraficosParaReporte:', e); }
    return graficos;
  }
};

// ══ INIT ═════════════════════════════════════════════════════════
function initVizPage() {
  _V_injectCSS();

  _V_destroyChart();

  _V.cat = 'comp';
  _V.type = null;
  _V.vals = {};
  _V.vals.x = '__index__';
  _V.palette = 'violet';
  _V._galleryMode = false;

  vizBuildCatTabs();
  vizBuildChartGrid();
  vizBuildPalettes();
  vizBuildAxisConfig();
  _V_loadGallery();
  vizRefreshGallery();

  _V_observeTheme();
  _V_syncAutoIdxUI();

  // Dropdown close on outside click
  document.addEventListener('click', function(e) {
    var dd = document.querySelector('.tbtn-dropdown');
    if (dd && !dd.contains(e.target)) dd.classList.remove('open');
  });

  try {
    var savedType = sessionStorage.getItem('sigmaPro_vizType');
    var savedVals = sessionStorage.getItem('sigmaPro_vizVals');
    var savedPalette = sessionStorage.getItem('sigmaPro_vizPalette');
    var savedSheetName = sessionStorage.getItem('sigmaPro_vizSheetName');
    if (savedType && savedVals) {
      _V.type = savedType;
      _V.vals = JSON.parse(savedVals);
      if (savedPalette) _V.palette = savedPalette;
      if (savedSheetName && typeof trabajoSheets !== 'undefined') {
        for (var i = 0; i < trabajoSheets.length; i++) {
          if (trabajoSheets[i].name === savedSheetName) { _V._sheetOverride = trabajoSheets[i]; break; }
        }
      }
      vizBuildCatTabs();
      vizBuildChartGrid();
      vizBuildAxisConfig();
      vizBuildPalettes();
      vizRenderChart();
      _V._sheetOverride = null;
    }
  } catch(e) { /* ignore */ }

  document.removeEventListener('keydown', _V_galleryKeydown);
  document.addEventListener('keydown', _V_galleryKeydown);
}

function _V_galleryKeydown(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (_V.gallery.length < 2) return;
  var key = e.key.toLowerCase();
  if (key === 'a') { e.preventDefault(); _V_galleryNavigate(-1); }
  if (key === 'd') { e.preventDefault(); _V_galleryNavigate(1); }
}

function _V_observeTheme() {
  var html = document.documentElement;
  var observer = new MutationObserver(function() {
    if (_V.chart && _V.chart.canvas && document.contains(_V.chart.canvas)) {
      if (_V._galleryMode && _V._activeGalleryId) {
        var activeG = null;
        for (var gi = 0; gi < _V.gallery.length; gi++) {
          if (_V.gallery[gi].id === _V._activeGalleryId) { activeG = _V.gallery[gi]; break; }
        }
        if (activeG && typeof trabajoSheets !== 'undefined') {
          if (activeG.sourceSheetName) {
            for (var si = 0; si < trabajoSheets.length; si++) {
              if (trabajoSheets[si].name === activeG.sourceSheetName) { _V._sheetOverride = trabajoSheets[si]; break; }
            }
          }
          if (!_V._sheetOverride && activeG.sourceSheetIndex !== undefined && activeG.sourceSheetIndex >= 0 && activeG.sourceSheetIndex < trabajoSheets.length) {
            _V._sheetOverride = trabajoSheets[activeG.sourceSheetIndex];
          }
        }
      }
      vizRenderChart();
      if (_V._galleryMode) {
        var ttlEl = document.getElementById('vizChartTtl');
        if (ttlEl && _V._galleryTitle) ttlEl.textContent = _V._galleryTitle;
      }
      _V._sheetOverride = null;
    }
  });
  observer.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  _V._themeObserver = observer;
}

// ══ UI BUILDERS ════════════════════════════════════════════════
function vizBuildCatTabs() {
  var el = document.getElementById('vizCatTabs');
  if (!el) return;
  el.innerHTML = _V_CATS.map(function(c) {
    var sel = c.id === _V.cat;
    return '<button type="button" class="viz-tab" role="tab" aria-selected="' + (sel ? 'true' : 'false') + '" onclick="vizSelCat(\'' + c.id + '\')">' + c.lbl + '</button>';
  }).join('');
}

function vizBuildChartGrid() {
  var el = document.getElementById('vizChartGrid');
  if (!el) return;
  var cat = null;
  for (var i = 0; i < _V_CATS.length; i++) {
    if (_V_CATS[i].id === _V.cat) { cat = _V_CATS[i]; break; }
  }
  if (!cat) return;
  el.innerHTML = cat.types.map(function(t) {
    var typeDef = _V_TYPES[t];
    if (!typeDef) return '';
    var sel = _V.type === t;
    return '<button type="button" class="viz-option" aria-pressed="' + (sel ? 'true' : 'false') + '" onclick="vizSelType(\'' + t + '\')" title="' + typeDef.lbl + '">' +
      typeDef.svg +
      '<span class="viz-option-label">' + typeDef.lbl + '</span>' +
      '<span class="viz-check">✓</span></button>';
  }).join('');
  var cur = _V_TYPES[_V.type];
  var hintEl = document.getElementById('vizTypeHint');
  var selEl = document.getElementById('vizSelectedType');
  if (hintEl) hintEl.textContent = (cur && cur.desc) ? cur.desc : 'Elige un tipo de gráfico para continuar.';
  if (selEl) selEl.textContent = cur ? ('Seleccionado: ' + cur.lbl) : '';
}

// Contrae/expande cualquier card del sidebar (.viz-card).
function vizToggleCard(btn) {
  var card = btn && btn.closest ? btn.closest('.viz-card') : null;
  if (!card) return;
  var collapsed = card.classList.toggle('collapsed');
  if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
}
// Compat: el botón de "Tipo de gráfico" usa vizToggleTypeCard.
function vizToggleTypeCard(btn) { vizToggleCard(btn); }

function vizBuildPalettes() {
  var el = document.getElementById('vizPalettes');
  if (!el) return;
  el.innerHTML = _V_PALETTES.map(function(p) {
    return '<div class="pal' + (p.id === _V.palette ? ' act' : '') + '" onclick="vizSelPalette(\'' + p.id + '\')" title="' + p.lbl + '">' +
      p.c.map(function(c) { return '<div class="pal-sw" style="background:' + c + '"></div>'; }).join('') +
      '</div>';
  }).join('');
}

function vizBuildAxisConfig() {
  var el = document.getElementById('vizAxisBody');
  if (!el) return;
  if (!_V.type) {
    el.innerHTML = '<div class="axis-hint">Selecciona un tipo de gráfico primero</div>';
    return;
  }
  var slots = _V_AXIS[_V.type];
  if (!slots) { el.innerHTML = '<div class="axis-hint">Configuración no disponible</div>'; return; }
  var cols = _V_cols().all;
  var hasX = slots.some(function(s) { return s.k === 'x'; });
  var useIndex = _V.vals.x === '__index__';

  var html = '';

  if (hasX) {
    html += '<label class="auto-idx-cb" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--t2);cursor:pointer;padding:4px 0 8px;border-bottom:1px solid var(--sep);margin-bottom:6px">' +
      '<input type="checkbox" id="vizAutoIdx"' + (useIndex ? ' checked' : '') + '> 🔢 Índice automático (1, 2, 3...)</label>';
  }

  html += slots.map(function(slot) {
    var isX = slot.k === 'x';
    var disabled = isX && useIndex;
    return '<div class="slot">' +
      '<label class="slot-lbl">' + slot.lbl +
        (slot.k.indexOf('3') >= 0 || slot.lbl.indexOf('opcional') >= 0 ? '<span class="slot-badge">opcional</span>' : '') +
      '</label>' +
      '<select class="slot-sel" id="vizAx_' + slot.k + '"' +
        (disabled ? ' disabled style="opacity:.4;pointer-events:none"' : '') +
        ' onchange="_V.vals[\'' + slot.k + '\']=this.value">' +
        '<option value="">— Seleccionar —</option>' +
        cols.map(function(c) {
          var sel = (!useIndex && _V.vals[slot.k] === c) ? ' selected' : '';
          return '<option value="' + c.replace(/"/g, '&quot;') + '"' + sel + '>' + escapeHtml(c) + '</option>';
        }).join('') +
      '</select></div>';
  }).join('');

  el.innerHTML = html;

  if (hasX) {
    var cb = document.getElementById('vizAutoIdx');
    if (cb) cb.onchange = function() {
      _V.vals.x = this.checked ? '__index__' : '';
      _V_syncAutoIdxUI();
      vizBuildAxisConfig();
    };
  }
}

// ══ INTERACTIONS ═══════════════════════════════════════════════
function vizSelCat(id) {
  _V.cat = id;
  vizBuildCatTabs();
  vizBuildChartGrid();
}

function vizSelType(type) {
  _V.type = type;
  _V.vals = {};
  _V._galleryMode = false;
  vizBuildChartGrid();
  vizBuildAxisConfig();
  var axisEl = document.getElementById('vizAxisBody');
  if (axisEl) axisEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function vizSelPalette(id) {
  _V.palette = id;
  vizBuildPalettes();
}

function vizFlipToggle(key, btnId) {
  _V.opts[key] = !_V.opts[key];
  var btn = document.getElementById(btnId);
  if (btn) btn.classList.toggle('on', _V.opts[key]);
}

function vizToggleSec(hdr) {
  if (!hdr) return;
  var body = hdr.nextElementSibling;
  if (!body) return;
  var closed = body.style.maxHeight === '0px';
  body.style.maxHeight = closed ? '500px' : '0px';
  hdr.classList.toggle('closed', !closed);
  var chev = hdr.querySelector('.chev');
  if (chev) chev.textContent = closed ? '▼' : '▶';
}

// ══ CHART HELPERS ═══════════════════════════════════════════════
function _V_isLight() {
  return document.documentElement.getAttribute('data-theme') === 'light';
}

// Fondo de las miniaturas de la galería = fondo de la tarjeta en el tema
// actual. Antes se pintaba #ffffff fijo: en modo oscuro el gráfico (texto y
// ejes claros) quedaba sobre blanco y la miniatura se veía "lavada", distinta
// a las de "Generar múltiples" (que salían oscuras porque Chart.js borra el
// canvas y el JPEG rellena lo transparente con negro).
function _V_thumbBg() {
  var fallback = _V_isLight() ? '#ffffff' : '#1a1a24';
  try {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--bg-secondary');
    v = String(v || '').trim();
    if (/^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(v)) return v;
  } catch (e) { /* sin estilos computados (tests) → fallback */ }
  return fallback;
}
function _V_thumbBgPlugin() {
  var bg = _V_thumbBg();
  return { id: 'thumbBg', beforeDraw: function(chart) { var ctx = chart.ctx; ctx.save(); ctx.fillStyle = bg; ctx.fillRect(0, 0, chart.width, chart.height); ctx.restore(); } };
}

function _V_palette() {
  for (var i = 0; i < _V_PALETTES.length; i++) {
    if (_V_PALETTES[i].id === _V.palette) return _V_PALETTES[i].c;
  }
  return _V_PALETTES[0].c;
}

function _V_baseOpts() {
  var isLight = _V_isLight();
  var gc = isLight ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)';
  var tc = isLight ? 'rgba(100,116,139,.8)' : 'rgba(200,200,220,.5)';
  var acc = isLight ? '#0969da' : '#2f81f7';
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: _V.opts.anim ? 700 : 0 },
    interaction: {
      mode: 'nearest',
      axis: 'xy',
      intersect: true,
    },
    plugins: {
      legend: {
        display: _V.opts.legend,
        labels: { color: tc, font: { size: 11 }, boxWidth: 12, padding: 12 },
      },
      tooltip: {
        backgroundColor: isLight ? 'rgba(255,255,255,.96)' : 'rgba(18,18,38,.95)',
        titleColor: isLight ? '#0f172a' : '#eaeaf8',
        bodyColor: isLight ? '#64748b' : '#7878a0',
        borderColor: isLight ? 'rgba(100,116,139,.25)' : 'rgba(47,129,247,.3)',
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label: function(ctx) {
            var label = ctx.dataset.label || '';
            var chartType = ctx.chart.config.type;
            // Pie/Doughnut/PolarArea no tienen scales: su valor está en ctx.parsed
            // (número) o ctx.parsed.r (polar). Comparar por el tipo real de Chart.js,
            // no por el id interno del tipo de gráfico (circular/dona/polar).
            if (chartType === 'pie' || chartType === 'doughnut' || chartType === 'polarArea') {
              var slice = typeof ctx.parsed === 'number' ? ctx.parsed : (ctx.parsed && ctx.parsed.r != null ? ctx.parsed.r : ctx.raw);
              var total = ctx.dataset.data.reduce(function(a, b) { return a + (typeof b === 'number' ? b : (b && b.r) || 0); }, 0);
              var pct = total > 0 ? (slice / total * 100).toFixed(1) : 0;
              return label + ': ' + Number(slice).toFixed(2) + ' (' + pct + '%)';
            }
            var val = ctx.parsed.y != null ? ctx.parsed.y : ctx.parsed.r;
            return label + ': ' + (typeof val === 'number' ? val.toFixed(4) : val);
          },
        },
      },
    },
    onClick: function(e) {
      var els = this.getElementsAtEventForMode(e, 'nearest', { axis: 'xy', intersect: true }, true);
      if (els && els.length) {
        var ds = els[0].datasetIndex;
        var idx = els[0].index;
        var chart = this;
        var dataset = chart.data.datasets[ds];
        var label = chart.data.labels ? chart.data.labels[idx] : '';
        var val = dataset.data[idx];
        var dsLabel = dataset.label || 'Serie ' + (ds + 1);
        var infoEl = document.getElementById('vizToolbarInfo');
        if (infoEl) {
          infoEl.innerHTML = '<strong>' + escapeHtml(dsLabel) + '</strong> · ' + escapeHtml(String(label)) + ' = <strong style="color:' + acc + '">' + (typeof val === 'number' ? val.toFixed(4) : escapeHtml(String(val))) + '</strong>';
        }
      }
    },
    onHover: function(e) {
      var point = this.getElementsAtEventForMode(e, 'nearest', { axis: 'xy', intersect: true }, true);
      e.native.target.style.cursor = point.length ? 'pointer' : 'default';
    },
    scales: {
      x: {
        grid: { color: _V.opts.grid ? gc : 'transparent', drawTicks: false },
        ticks: { color: tc, font: { size: 11 }, padding: 6 },
        border: { display: false },
      },
      y: {
        grid: { color: _V.opts.grid ? gc : 'transparent' },
        ticks: { color: tc, font: { size: 11 }, padding: 6 },
        border: { display: false },
      },
    },
    zoom: {
      wheel: { enabled: true, speed: 0.05, modifierKey: 'ctrl' },
      drag: { enabled: true, mode: 'x', backgroundColor: 'rgba(47,129,247,0.08)', borderColor: acc, borderWidth: 1 },
      pan: { enabled: true, mode: 'x' },
      limits: {
        x: { minRange: 5 },
        y: { minRange: 0.01 },
      },
    },
  };
}

function _V_buildConfig() {
  var c = _V_palette();
  var v = _V.vals;
  var opts = _V_baseOpts();

  switch (_V.type) {
    case 'barras': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var dat = _V_colData(v.y || _V_numCols()[0] || '', lbl.length);
      if (!dat.length) { showToast('No hay datos para Barras'); return null; }
      return { type: 'bar', data: { labels: lbl, datasets: [{ label: v.y || 'Valor', data: dat, backgroundColor: c[0] + 'cc', borderColor: c[0], borderWidth: 1, borderRadius: 5, borderSkipped: false }] }, options: opts };
    }
    case 'agrupadas': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var d1 = _V_colData(v.y || _V_numCols()[0] || '', lbl.length);
      var d2 = _V_colData(v.grupo || (_V_numCols()[1] || ''), lbl.length);
      if (!d1.length) { showToast('No hay datos para Agrupadas'); return null; }
      return { type: 'bar', data: { labels: lbl, datasets: [
        { label: v.y || 'Grupo A', data: d1, backgroundColor: c[0] + 'cc', borderRadius: 4 },
        { label: v.grupo || 'Grupo B', data: d2.length ? d2 : d1.map(function(n){ return Math.round(n * 0.7); }), backgroundColor: c[1] + 'cc', borderRadius: 4 },
      ]}, options: opts };
    }
    case 'apiladas': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var d1 = _V_colData(v.y || _V_numCols()[0] || '', lbl.length);
      var d2 = _V_colData(v.pila || (_V_numCols()[1] || ''), lbl.length);
      var nc = _V_numCols();
      var d3 = _V_colData(nc[2] || '', lbl.length);
      if (!d1.length) { showToast('No hay datos para Apiladas'); return null; }
      var o2 = _V_baseOpts();
      o2.scales.x.stacked = true; o2.scales.y.stacked = true;
      return { type: 'bar', data: { labels: lbl, datasets: [
        { label: 'Capa A', data: d1, backgroundColor: c[0] + 'cc', borderRadius: 2 },
        { label: 'Capa B', data: d2.length ? d2 : d1.map(function(n){ return Math.round(n * 0.5); }), backgroundColor: c[1] + 'cc', borderRadius: 2 },
        { label: 'Capa C', data: d3.length ? d3 : d1.map(function(n){ return Math.round(n * 0.3); }), backgroundColor: c[2] + 'cc', borderRadius: 2 },
      ]}, options: o2 };
    }
    case 'lineas': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var dat = _V_colData(v.y || _V_numCols()[0] || '', lbl.length);
      if (!dat.length) { showToast('No hay datos para Líneas'); return null; }
      return { type: 'line', data: { labels: lbl, datasets: [{ label: v.y || 'Valor', data: dat, borderColor: c[0], backgroundColor: 'transparent', pointBackgroundColor: c[1], pointRadius: 4, pointHoverRadius: 6, tension: _V.opts.smooth ? 0.4 : 0.1 }]}, options: opts };
    }
    case 'area': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var dat = _V_colData(v.y || _V_numCols()[0] || '', lbl.length);
      if (!dat.length) { showToast('No hay datos para Área'); return null; }
      return { type: 'line', data: { labels: lbl, datasets: [{ label: v.y || 'Valor', data: dat, borderColor: c[0], backgroundColor: c[0] + '33', fill: true, tension: _V.opts.smooth ? 0.4 : 0.1, pointBackgroundColor: c[1], pointRadius: 3, pointHoverRadius: 5 }]}, options: opts };
    }
    case 'multi': {
      var lbl = v.x === '__index__' ? _V_idxLabels() : _V_colLabels(v.x || _V_catCols()[0] || '');
      var nc = _V_numCols();
      var ds = [v.y1 || nc[0], v.y2 || nc[1], v.y3 || nc[2]].filter(function(x){ return x; }).map(function(col, i) {
        return { label: col, data: _V_colData(col, lbl.length), borderColor: c[i], backgroundColor: 'transparent', tension: _V.opts.smooth ? 0.35 : 0.1, pointRadius: 3, pointHoverRadius: 5 };
      });
      if (!ds.length || !ds[0].data.length) { showToast('No hay datos para Multi'); return null; }
      return { type: 'line', data: { labels: lbl, datasets: ds }, options: opts };
    }
    case 'histograma': {
      var raw = _V_colData(v.variable || _V_numCols()[0] || '');
      if (!raw.length) { showToast('No hay datos para Histograma'); return null; }
      var bins = Math.min(Math.max(Math.round(Math.sqrt(raw.length)), 5), 30);
      var mn = Math.min.apply(null, raw), mx = Math.max.apply(null, raw);
      if (mn === mx) { showToast('Todos los valores son iguales'); return null; }
      var step = (mx - mn) / bins;
      var counts = Array(bins).fill(0);
      raw.forEach(function(val) { var i = Math.min(Math.floor((val - mn) / step), bins - 1); counts[i]++; });
      var lbl = counts.map(function(_, i) { return (mn + i * step).toFixed(1); });
      return { type: 'bar', data: { labels: lbl, datasets: [{ label: 'Frecuencia', data: counts, backgroundColor: c[0] + 'cc', borderColor: c[0], borderWidth: 1, borderRadius: 2, barPercentage: 0.95, categoryPercentage: 1 }]}, options: opts };
    }
    case 'dispersion': {
      var xd = v.x === '__index__' ? _V_idxData() : _V_colData(v.x || _V_numCols()[0] || '');
      var yd = _V_colData(v.y || (_V_numCols()[1] || _V_numCols()[0] || ''), xd.length);
      if (!xd.length || !yd.length) { showToast('No hay datos para Dispersión'); return null; }
      var pts = [];
      var minLen = Math.min(xd.length, yd.length);
      for (var i = 0; i < minLen; i++) pts.push({ x: xd[i], y: yd[i] });
      var no = _V_baseOpts();
      return { type: 'scatter', data: { datasets: [{ label: 'Datos', data: pts, backgroundColor: c[0] + '99', pointRadius: 6, pointHoverRadius: 8 }]}, options: no };
    }
    case 'linealidad': {
      var xd = v.x === '__index__' ? _V_idxData() : _V_colData(v.x || _V_numCols()[0] || '');
      var yd = _V_colData(v.y || (_V_numCols()[1] || _V_numCols()[0] || ''), xd.length);
      if (!xd.length || !yd.length) { showToast('No hay datos para Linealidad'); return null; }
      var minLen = Math.min(xd.length, yd.length);
      var pts = [];
      for (var i = 0; i < minLen; i++) pts.push({ x: xd[i], y: yd[i] });
      var n = pts.length;
      var sx = 0, sy = 0, sxy = 0, sx2 = 0;
      for (var i = 0; i < n; i++) { sx += pts[i].x; sy += pts[i].y; sxy += pts[i].x * pts[i].y; sx2 += pts[i].x * pts[i].x; }
      var den = n * sx2 - sx * sx;
      if (den === 0) { showToast('Varianza cero en X'); return null; }
      var m = (n * sxy - sx * sy) / den;
      var b = (sy - m * sx) / n;
      var xMin = Math.min.apply(null, xd);
      var xMax = Math.max.apply(null, xd);
      var ssTot = 0, ssRes = 0;
      for (var i = 0; i < n; i++) {
        ssTot += (pts[i].y - sy / n) * (pts[i].y - sy / n);
        ssRes += (pts[i].y - (m * pts[i].x + b)) * (pts[i].y - (m * pts[i].x + b));
      }
      var r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
      if (!isFinite(r2)) r2 = 0;
      var no = _V_baseOpts();
      return { type: 'scatter', data: { datasets: [
        { label: 'Datos', data: pts, backgroundColor: c[0] + '99', pointRadius: 5, order: 2 },
        { label: 'Regresión (R²=' + r2.toFixed(4) + ')', data: [{ x: xMin, y: m * xMin + b }, { x: xMax, y: m * xMax + b }], type: 'line', borderColor: c[1], backgroundColor: 'transparent', pointRadius: 0, borderWidth: 2, order: 1 },
      ]}, options: no };
    }
    case 'burbuja': {
      var xd = v.x === '__index__' ? _V_idxData() : _V_colData(v.x || _V_numCols()[0] || '');
      var yd = _V_colData(v.y || (_V_numCols()[1] || _V_numCols()[0] || ''), xd.length);
      var rd = _V_colData(v.r || (_V_numCols()[2] || _V_numCols()[0] || ''), xd.length);
      if (!xd.length || !yd.length) { showToast('No hay datos para Burbuja'); return null; }
      var bMinLen = Math.min(xd.length, yd.length, rd.length || xd.length);
      var bData = [];
      for (var i = 0; i < bMinLen; i++) {
        bData.push({ x: xd[i], y: yd[i], r: Math.max(Math.abs(rd[i] || xd[i]) / 10 + 2, 2) });
      }
      return { type: 'bubble', data: { datasets: [{ label: 'Datos', data: bData, backgroundColor: c[0] + '88', borderColor: c[0], borderWidth: 1 }]}, options: opts };
    }
    case 'circular': {
      var lbl = _V_colLabels(v.etq || _V_catCols()[0] || '', 10);
      var dat = _V_colData(v.val || _V_numCols()[0] || '');
      if (!dat.length || !lbl.length) { showToast('No hay datos para Circular'); return null; }
      var vals = lbl.map(function(_, i) { return dat[i] != null ? dat[i] : Math.round(10 + Math.random() * 80); });
      var noScales = _V_baseOpts();
      delete noScales.scales;
      return { type: 'pie', data: { labels: lbl, datasets: [{ data: vals, backgroundColor: c.slice(0, lbl.length), borderColor: 'rgba(0,0,0,.07)', borderWidth: 2, hoverOffset: 8 }]}, options: noScales };
    }
    case 'dona': {
      var lbl = _V_colLabels(v.etq || _V_catCols()[0] || '', 10);
      var dat = _V_colData(v.val || _V_numCols()[0] || '');
      if (!dat.length || !lbl.length) { showToast('No hay datos para Dona'); return null; }
      var vals = lbl.map(function(_, i) { return dat[i] != null ? dat[i] : Math.round(10 + Math.random() * 80); });
      var noScales = _V_baseOpts();
      delete noScales.scales;
      return { type: 'doughnut', data: { labels: lbl, datasets: [{ data: vals, backgroundColor: c.slice(0, lbl.length), borderColor: 'rgba(0,0,0,.05)', borderWidth: 2, hoverOffset: 6 }]}, options: Object.assign(noScales, { cutout: '62%' }) };
    }
    case 'polar': {
      var lbl = _V_colLabels(v.etq || _V_catCols()[0] || '', 8);
      var dat = _V_colData(v.val || _V_numCols()[0] || '');
      if (!dat.length || !lbl.length) { showToast('No hay datos para Polar'); return null; }
      var vals = lbl.map(function(_, i) { return dat[i] != null ? dat[i] : Math.round(20 + Math.random() * 80); });
      var noScales = _V_baseOpts();
      delete noScales.scales;
      return { type: 'polarArea', data: { labels: lbl, datasets: [{ data: vals, backgroundColor: c.slice(0, lbl.length).map(function(cl){ return cl + '99'; }), borderColor: c.slice(0, lbl.length), borderWidth: 1 }]}, options: noScales };
    }
    case 'radar': {
      var lbl = _V_colLabels(v.etq || _V_catCols()[0] || '', 12);
      var d1 = _V_colData(v.y || _V_numCols()[0] || '');
      if (!d1.length || !lbl.length) { showToast('No hay datos para Radar'); return null; }
      var vals = lbl.map(function(_, i) { return d1[i] != null ? d1[i] : Math.round(40 + Math.random() * 60); });
      var d2 = _V_colData(_V_numCols()[1] || '', lbl.length);
      var vals2 = d2.length ? d2 : lbl.map(function() { return Math.round(30 + Math.random() * 60); });
      var noScales = _V_baseOpts();
      delete noScales.scales;
      var gc = _V_isLight() ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)';
      var tc2 = _V_isLight() ? 'rgba(100,116,139,.7)' : 'rgba(200,200,220,.5)';
      return { type: 'radar', data: { labels: lbl, datasets: [
        { label: 'Serie A', data: vals, borderColor: c[0], backgroundColor: c[0] + '33', pointBackgroundColor: c[0], pointRadius: 3 },
        { label: 'Serie B', data: vals2, borderColor: c[1], backgroundColor: c[1] + '22', pointBackgroundColor: c[1], pointRadius: 3 },
      ]}, options: Object.assign(noScales, { scales: { r: { grid: { color: gc }, angleLines: { color: gc }, ticks: { color: tc2, font: { size: 10 }, backdropColor: 'transparent' }, pointLabels: { color: tc2, font: { size: 11 } } } } }) };
    }
    case 'dotplot': {
      var col = v.variable || _V_numCols()[0] || '';
      var raw = _V_colData(col);
      if (!raw.length) { showToast('No hay datos para Puntos'); return null; }
      var n = raw.length;
      var mean = raw.reduce(function(a, b) { return a + b; }, 0) / n;
      var pts = raw.map(function(val) {
        return { x: (Math.random() - 0.5) * 1.4, y: val };
      });
      var o = _V_baseOpts();
      o.scales.x = Object.assign(o.scales.x || {}, {
        type: 'linear', min: -1.2, max: 1.2,
        grid: { display: false },
        ticks: { display: false },
        title: { display: false },
      });
      return { type: 'scatter', data: { datasets: [
        { label: col, data: pts, backgroundColor: raw.map(function(v) { return v >= mean ? c[0] + '99' : c[2] + '99'; }), pointRadius: 5, pointHoverRadius: 7, order: 2 },
        { label: 'Promedio (' + mean.toFixed(2) + ')', data: [{ x: -1.2, y: mean }, { x: 1.2, y: mean }], type: 'line', borderColor: '#22c55e', borderWidth: 2, borderDash: [4, 3], pointRadius: 0, order: 1 },
      ]}, options: o };
    }
    case 'control': {
      var xCol = v.x;
      var yCol = v.y || _V_numCols()[0] || '';
      var lbl, dat;

      if (xCol && xCol !== '__index__') {
        lbl = _V_colLabels(xCol);
        dat = _V_colData(yCol, lbl.length);
        var minLen = Math.min(lbl.length, dat.length);
        lbl = lbl.slice(0, minLen);
        dat = dat.slice(0, minLen);
      } else {
        dat = _V_colData(yCol);
        lbl = dat.map(function(_, i) { return String(i + 1); });
      }

      if (!dat.length) { showToast('No hay datos para Gráfico de Control'); return null; }

      var limits = null;
      try { limits = typeof getLimits === 'function' ? getLimits(yCol) : null; } catch(e) {}

      var ucl = limits && limits.ls != null ? limits.ls : null;
      var lcl = limits && limits.li != null ? limits.li : null;
      var cl = limits && limits.lc != null ? limits.lc : null;

      if (cl == null) {
        cl = dat.reduce(function(a, b) { return a + b; }, 0) / dat.length;
      }

      var halfRange = (ucl != null && lcl != null) ? Math.max(ucl - cl, cl - lcl) : 0;
      if (ucl == null && halfRange > 0) ucl = cl + halfRange;
      if (lcl == null && halfRange > 0) lcl = cl - halfRange;

      var datasets = [{
        label: yCol,
        data: dat,
        borderColor: c[0],
        backgroundColor: 'transparent',
        pointBackgroundColor: dat.map(function(v) {
          if ((ucl != null && v > ucl) || (lcl != null && v < lcl)) return '#ef4444';
          return c[1];
        }),
        pointBorderColor: dat.map(function(v) {
          if ((ucl != null && v > ucl) || (lcl != null && v < lcl)) return '#ef4444';
          return c[1];
        }),
        pointRadius: 4,
        pointHoverRadius: 7,
        tension: _V.opts.smooth ? 0.25 : 0.05,
        fill: false,
        order: 2,
      }];

      var limStyle = { borderWidth: 1.5, pointRadius: 0, fill: false, order: 1 };

      if (ucl != null) {
        datasets.push(Object.assign({
          label: 'UCL (' + ucl.toFixed(2) + ')',
          data: lbl.map(function() { return ucl; }),
          borderColor: '#ef4444',
          borderDash: [6, 3],
        }, limStyle));
      }

      if (lcl != null) {
        datasets.push(Object.assign({
          label: 'LCL (' + lcl.toFixed(2) + ')',
          data: lbl.map(function() { return lcl; }),
          borderColor: '#ef4444',
          borderDash: [6, 3],
        }, limStyle));
      }

      datasets.push(Object.assign({
        label: 'Central (' + cl.toFixed(2) + ')',
        data: lbl.map(function() { return cl; }),
        borderColor: '#22c55e',
        borderDash: [4, 3],
      }, limStyle));

      return { type: 'line', data: { labels: lbl, datasets: datasets }, options: opts };
    }
    default: return null;
  }
}

// ══ RENDER ═══════════════════════════════════════════════════════
// saveToGallery === true → el render nace del botón "Renderizar" del panel
// izquierdo y se guarda en la galería igual que la generación múltiple.
// Los renders internos (restaurar sesión, tema, abrir un gráfico guardado)
// llaman sin argumentos y NO duplican entradas.
function vizRenderChart(saveToGallery) {
  if (!_V.type) { showToast('Selecciona un tipo de gráfico'); return; }

  if (saveToGallery === true) {
    // Render explícito del usuario: sale del modo galería para no re-guardar
    // el gráfico que se estaba visualizando.
    _V._galleryMode = false;
    _V._galleryTitle = '';
  }

  var config = _V_buildConfig();
  if (!config) return;

  var titleInput = document.getElementById('vizChartTitle');
  var title = titleInput ? titleInput.value.trim() : '';
  if (!title) {
    title = _V_autoTitle();
  }

  var ttlEl = document.getElementById('vizChartTtl');
  var tagEl = document.getElementById('vizChartTypeTag');
  var emptyEl = document.getElementById('vizEmptyState');
  var wrapperEl = document.getElementById('vizChartWrapper');
  if (ttlEl) ttlEl.textContent = title;
  if (tagEl && _V_TYPES[_V.type]) tagEl.textContent = _V_TYPES[_V.type].lbl.toUpperCase();
  if (emptyEl) emptyEl.style.display = 'none';
  if (wrapperEl) wrapperEl.classList.add('vis');

  // OPT-5: reutilizar instancia cuando el tipo no cambió — chart.update()
  // en vez de destroy+new (evita re-layout, re-registro de plugins y GC).
  // Fail-open: cualquier fallo → destroy + crear como antes.
  var _reuse = !!(_V.chart && _V._lastType && _V._lastType === _V.type);
  if (!_reuse) _V_destroyChart();

  var canvas = document.getElementById('vizMainChart');
  if (!canvas) { showToast('Error: canvas no encontrado'); return; }

  try {
    Chart.defaults.color = _V_isLight() ? 'rgba(100,116,139,.7)' : 'rgba(200,200,220,.5)';
    if (_reuse) {
      try {
        _V.chart.config.data = config.data;
        _V.chart.config.options = config.options;
        _V.chart.update();
      } catch(_e) {
        _V_destroyChart();
        _V.chart = new Chart(canvas.getContext('2d'), config);
      }
    } else {
      _V.chart = new Chart(canvas.getContext('2d'), config);
    }
    _V._lastType = _V.type;
  } catch(e) { showToast('Error al renderizar: ' + e.message); return; }

  // Crosshair mouse tracking
  _V_xhair.show = false;
  canvas.onmousemove = function(e) {
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var chartArea = _V.chart ? _V.chart.chartArea : null;
    if (chartArea && x >= chartArea.left && x <= chartArea.right && y >= chartArea.top && y <= chartArea.bottom) {
      _V_xhair.x = x;
      _V_xhair.y = y;
      _V_xhair.show = true;
    } else {
      _V_xhair.show = false;
    }
    if (_V.chart) _V.chart.draw();
  };
  canvas.onmouseleave = function() {
    _V_xhair.show = false;
    if (_V.chart) _V.chart.draw();
  };

  var axCount = 0;
  for (var k in _V.vals) { if (_V.vals[k]) axCount++; }
  var infoEl = document.getElementById('vizToolbarInfo');
  if (infoEl) {
    var paletteLabel = '';
    for (var i = 0; i < _V_PALETTES.length; i++) {
      if (_V_PALETTES[i].id === _V.palette) { paletteLabel = _V_PALETTES[i].lbl; break; }
    }
    infoEl.innerHTML = '<strong>' + (_V_TYPES[_V.type] ? _V_TYPES[_V.type].lbl : '') + '</strong> · Paleta: ' + paletteLabel + ' · ' + axCount + ' variable(s) configurada(s)';
  }

  try {
    sessionStorage.setItem('sigmaPro_vizType', _V.type || '');
    sessionStorage.setItem('sigmaPro_vizVals', JSON.stringify(_V.vals || {}));
    sessionStorage.setItem('sigmaPro_vizPalette', _V.palette || 'violet');
    var curSheet = _V._sheetOverride || (typeof getCurrentSheet === 'function' ? getCurrentSheet() : null);
    sessionStorage.setItem('sigmaPro_vizSheetName', curSheet ? curSheet.name : '');
  } catch(e) {}

  // Paridad con "Generar múltiples gráficos": cada gráfico renderizado desde el
  // panel se persiste en la galería. El dedup por tipo/variables/paleta/hoja
  // evita que re-renderizar el mismo gráfico cree copias repetidas.
  var savedId = null;
  if (saveToGallery === true) {
    try { savedId = vizSaveToGallery({ silent: true }); } catch(e) { savedId = null; }
    try {
      if (typeof Logger !== 'undefined') {
        Logger.log('CHART:CREATE', Logger.MODULES.GRAFICOS, {
          chartType: _V.type || null,
          palette: _V.palette || null,
          x: (_V.vals || {}).x || null,
          y: (_V.vals || {}).y || null
        });
      }
    } catch (_e) {}
  }
  showToast(savedId !== null ? '✓ Gráfico renderizado y guardado en galería' : '✓ Gráfico renderizado');
}

function _V_applyReportColors(config) {
  var dark = '#1e293b';
  Chart.defaults.color = dark;
  if (config.options && config.options.plugins) {
    var p = config.options.plugins;
    if (p.legend && p.legend.labels) p.legend.labels.color = dark;
    if (p.title) p.title.color = dark;
  }
  if (config.options && config.options.scales) {
    ['x', 'y'].forEach(function(axis) {
      var s = config.options.scales[axis];
      if (!s) return;
      if (s.ticks) s.ticks.color = dark;
      if (s.title) s.title.color = dark;
      if (s.grid) s.grid.color = 'rgba(0,0,0,.12)';
    });
  }
  return config;
}

function _V_generateStaticImage(g) {
  if (g.url) return g.url;
  if (!g.vars) return null;
  var savedType = _V.type;
  var savedVals = structuredClone(_V.vals);
  var savedPalette = _V.palette;
  var savedOverride = _V._sheetOverride;
  if (!_V._sheetOverride && typeof trabajoSheets !== 'undefined') {
    if (g.sourceSheetName) {
      for (var i = 0; i < trabajoSheets.length; i++) {
        if (trabajoSheets[i].name === g.sourceSheetName) { _V._sheetOverride = trabajoSheets[i]; break; }
      }
    }
    if (!_V._sheetOverride && (!g.sourceSheetName) && g.sourceSheetIndex !== undefined && g.sourceSheetIndex >= 0 && g.sourceSheetIndex < trabajoSheets.length) {
      _V._sheetOverride = trabajoSheets[g.sourceSheetIndex];
    }
  }
  _V.type = g.type;
  _V.vals = structuredClone(g.vars);
  if (g.palette) _V.palette = g.palette;
  var config = _V_buildConfig();
  if (!config) {
    _V.type = savedType; _V.vals = savedVals; _V.palette = savedPalette; _V._sheetOverride = savedOverride;
    return null;
  }
  config = _V_applyReportColors(config);
  config.options.responsive = false;
  config.options.animation = false;
  var tc = document.createElement('canvas');
  tc.width = 600; tc.height = 380;
  var tctx = tc.getContext('2d');
  tctx.fillStyle = '#ffffff';
  tctx.fillRect(0, 0, tc.width, tc.height);
  var savedChartColor = Chart.defaults.color;
  var whiteBgPlugin = { id: 'whiteBg', beforeDraw: function(chart) { var ctx = chart.ctx; ctx.save(); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, chart.width, chart.height); ctx.restore(); } };
  try {
    config.plugins = [whiteBgPlugin];
    var tch = new Chart(tctx, config);
    var url = tc.toDataURL('image/jpeg', 0.7);
    tch.destroy();
    Chart.defaults.color = savedChartColor;
    _V.type = savedType; _V.vals = savedVals; _V.palette = savedPalette; _V._sheetOverride = savedOverride;
    return url;
  } catch(e) {
    Chart.defaults.color = savedChartColor;
    _V.type = savedType; _V.vals = savedVals; _V.palette = savedPalette; _V._sheetOverride = savedOverride;
    return null;
  }
}

function _V_formatDate(d) {
  var ms = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  return ('0' + d.getDate()).slice(-2) + '/' + ms[d.getMonth()] + '/' + d.getFullYear();
}
function _V_autoTitle() {
  var col = _V.vals.variable || _V.vals.y || _V.vals.y1 || '';
  var typeDef = _V_TYPES[_V.type];
  var parts = [];
  var sheet = _V._sheetOverride || (typeof trabajoSheets !== 'undefined' && typeof trabajoActiveSheetIndex !== 'undefined' ? trabajoSheets[trabajoActiveSheetIndex] : null);
  var sheetName = sheet ? sheet.name : '';
  if (sheetName) parts.push(sheetName);
  if (col) parts.push(col);
  if (typeDef) parts.push(typeDef.lbl);
  parts.push(_V_formatDate(new Date()));
  return parts.join(' - ');
}

// ══ GALLERY ════════════════════════════════════════════════════
// Copia de la configuración del gráfico. structuredClone cubre cualquier valor
// anidado; si el entorno no lo soporta o algún valor no es clonable, basta con
// una copia plana: los slots de _V.vals son siempre cadenas (nombre de columna).
function _V_cloneVals(vals) {
  try { return structuredClone(vals); } catch (e) {
    var out = {};
    if (vals && typeof vals === 'object') {
      for (var k in vals) { if (Object.prototype.hasOwnProperty.call(vals, k)) out[k] = vals[k]; }
    }
    return out;
  }
}

// opts.silent = true → no muestra toast (lo usa el render, que ya informa).
// Devuelve el id guardado, o null si no había gráfico que guardar.
function vizSaveToGallery(opts) {
  var silent = !!(opts && opts.silent);
  if (!_V.chart) { showToast('Renderiza un gráfico primero'); return null; }
  var canvas = document.getElementById('vizMainChart');
  if (!canvas) return null;
  var ttlEl = document.getElementById('vizChartTtl');
  var title = ttlEl ? (ttlEl.textContent || (_V_TYPES[_V.type] ? _V_TYPES[_V.type].lbl : 'Gráfico')) : 'Gráfico';

  // La miniatura es opcional: igual que en la generación múltiple, un fallo de
  // canvas (contexto no disponible, canvas 0×0) NO debe abortar el guardado.
  var thumb = '';
  try {
    var thumbC = document.createElement('canvas');
    thumbC.width = 80; thumbC.height = 48;
    var thumbCtx = thumbC.getContext('2d');
    if (thumbCtx) {
      thumbCtx.fillStyle = _V_thumbBg();
      thumbCtx.fillRect(0, 0, 80, 48);
      thumbCtx.drawImage(canvas, 0, 0, 80, 48);
      thumb = thumbC.toDataURL('image/jpeg', 0.5);
    }
  } catch (e) { thumb = ''; }

  var id = Date.now();
  var sheetIdx = typeof trabajoActiveSheetIndex !== 'undefined' ? trabajoActiveSheetIndex : -1;
  var sheetName = (typeof trabajoSheets !== 'undefined' && trabajoSheets[sheetIdx]) ? trabajoSheets[sheetIdx].name : '';
  _V.gallery.unshift({ id: id, title: title, type: _V.type || '', vars: _V_cloneVals(_V.vals), palette: _V.palette, thumb: thumb, createdAt: Date.now(), sourceFile: (typeof datosCurrentFileName !== 'undefined' ? datosCurrentFileName : '') || '', sourceSheetIndex: sheetIdx, sourceSheetName: sheetName });
  if (_V.gallery.length > 100) _V.gallery = _V.gallery.slice(0, 100);
  _V.gallery = _V_galleryDedup(_V.gallery);
  // El gráfico visible es el recién guardado: se marca activo en la tira.
  _V._activeGalleryId = id;
  vizRefreshGallery();
  _V_saveGallery();
  if (!silent) {
    try {
      if (typeof Logger !== 'undefined') {
        Logger.log('CHART:GALLERY_ADD', Logger.MODULES.GRAFICOS, { chartId: id, chartType: _V.type || null });
      }
    } catch (_e) {}
    showToast('✓ Guardado en galería');
  }
  return id;
}

function _V_updateGalleryNav() {
  var nav = document.getElementById('vizGalNav');
  if (!nav) return;
  if (_V.gallery.length < 2) { nav.style.display = 'none'; return; }
  nav.style.display = 'inline-flex';
}

function vizRefreshGallery() {
  var strip = document.getElementById('vizGallery');
  var countEl = document.getElementById('vizGalCount');
  if (!strip) return;
  if (countEl) countEl.textContent = _V.gallery.length;
  var clearBtn = document.getElementById('vizGalClear');
  if (clearBtn) clearBtn.disabled = _V.gallery.length === 0;

  if (!_V.gallery.length) { strip.classList.remove('visible'); _V_updateGalleryNav(); return; }
  strip.classList.add('visible');
  _V_updateGalleryNav();

  var existing = strip.querySelectorAll('.gal-thumb');
  existing.forEach(function(el) { el.remove(); });

  var currentFile = typeof datosCurrentFileName !== 'undefined' ? datosCurrentFileName : '';
  var currentSheet = '';
  var currentSheetIdx = -1;
  if (typeof trabajoSheets !== 'undefined' && typeof trabajoActiveSheetIndex !== 'undefined') {
    var s = trabajoSheets[trabajoActiveSheetIndex];
    currentSheet = s ? s.name : '';
    currentSheetIdx = trabajoActiveSheetIndex;
  }
  _V.gallery.forEach(function(g, idx) {
    var belongs = _V_graficoPerteneceActual(g);
    var div = document.createElement('div');
    div.className = 'gal-thumb' + (_V._activeGalleryId === g.id ? ' active' : '') + (belongs ? '' : ' hold');
    if (!belongs) {
      div.style.opacity = '0.45';
      div.style.pointerEvents = 'none';
      div.style.cursor = 'not-allowed';
      var _why = (g.sourceFile && currentFile && g.sourceFile !== currentFile)
        ? 'Gráfico de otro dataset — no seleccionable'
        : (!currentFile ? 'Dataset no disponible — vuelve a cargar el archivo original' : 'Gráfico de otra hoja — no seleccionable');
      div.title = _why + '\nArchivo: ' + (g.sourceFile || '—') + '\nHoja: ' + (g.sourceSheetName || '—');
    } else {
      div.style.opacity = '';
      div.style.pointerEvents = '';
      // Tooltip con datos del gráfico: número, tipo, hoja, archivo y fecha.
      var _td = _V_TYPES[g.type];
      var _tip = '#' + (idx + 1) + ' · ' + escapeHtml(g.title || 'Gráfico');
      if (_td && _td.lbl) _tip += '\nTipo: ' + escapeHtml(_td.lbl);
      _tip += '\nHoja: ' + escapeHtml(g.sourceSheetName || '—');
      _tip += '\nArchivo: ' + escapeHtml(g.sourceFile || currentFile || '—');
      if (g.createdAt) _tip += '\nFecha: ' + escapeHtml(_V_formatDate(new Date(g.createdAt)));
      div.title = _tip;
    }
    var thumbSrc = escapeHtml(g.thumb || g.url || '');
    div.innerHTML = '<span class="gal-num">' + (idx + 1) + '</span>' +
      (thumbSrc ? '<img src="' + thumbSrc + '" alt="' + escapeHtml(g.title) + '">' : '<div class="gal-noimg">' + (g.type ? g.type[0].toUpperCase() : '?') + '</div>') +
      '<button class="gal-del" onclick="event.stopPropagation();vizDelGallery(' + g.id + ')">✕</button>' +
      '<div class="gal-name">' + escapeHtml(g.title) + '</div>';
    if (belongs) div.onclick = function() { _V_showGalleryChart(g); };
    strip.appendChild(div);
  });
}

function _V_galleryNavigate(delta) {
  if (!_V.gallery || _V.gallery.length < 2) return;
  var idx = -1;
  for (var i = 0; i < _V.gallery.length; i++) {
    if (_V.gallery[i].id === _V._activeGalleryId) { idx = i; break; }
  }
  if (idx === -1) idx = 0;
  idx = (idx + delta + _V.gallery.length) % _V.gallery.length;
  _V_showGalleryChart(_V.gallery[idx]);
}

function _V_showGalleryChart(g) {
  // Si la hoja original ya no existe, no se renderiza un gráfico vacío:
  // se avisa y se conserva la miniatura (archivada).
  if (g.vars && g.sourceSheetName && typeof trabajoSheets !== 'undefined') {
    var _exists = false;
    for (var _i0 = 0; _i0 < trabajoSheets.length; _i0++) {
      if (trabajoSheets[_i0].name === g.sourceSheetName) { _exists = true; break; }
    }
    if (!_exists) {
      showToast('⚠️ La hoja "' + g.sourceSheetName + '" ya no está en el dataset. Vuelve a cargar el archivo original.', true);
      return;
    }
  }
  _V._activeGalleryId = g.id;
  vizRefreshGallery();
  var emptyEl = document.getElementById('vizEmptyState');
  var wrapperEl = document.getElementById('vizChartWrapper');
  var ttlEl = document.getElementById('vizChartTtl');
  var tagEl = document.getElementById('vizChartTypeTag');
  var infoEl = document.getElementById('vizToolbarInfo');

  if (emptyEl) emptyEl.style.display = 'none';
  if (wrapperEl) wrapperEl.classList.add('vis');

  if (g.vars) {
    _V.type = g.type;
    _V.vals = structuredClone(g.vars);
    if (g.palette) _V.palette = g.palette;
    _V._galleryMode = true;
    _V._galleryTitle = g.title;

    var foundIdx = -1;
    if (g.sourceSheetName && typeof trabajoSheets !== 'undefined') {
      for (var i = 0; i < trabajoSheets.length; i++) {
        if (trabajoSheets[i].name === g.sourceSheetName) { foundIdx = i; break; }
      }
    }
    if (foundIdx < 0 && (!g.sourceSheetName) && g.sourceSheetIndex !== undefined && g.sourceSheetIndex >= 0 && typeof trabajoSheets !== 'undefined' && g.sourceSheetIndex < trabajoSheets.length) {
      foundIdx = g.sourceSheetIndex;
    }
    if (foundIdx >= 0) {
      _V._sheetOverride = trabajoSheets[foundIdx];
    } else if (g.sourceSheetName) {
      showToast('⚠️ La hoja "' + g.sourceSheetName + '" no está en el dataset actual. Carga el archivo original.', true);
    }

    vizBuildCatTabs();
    vizBuildChartGrid();
    vizBuildAxisConfig();
    vizBuildPalettes();

    vizRenderChart();

    _V._sheetOverride = null;

    if (ttlEl) ttlEl.textContent = g.title;
    if (tagEl) tagEl.textContent = g.type ? g.type.toUpperCase() : 'GRÁFICO';
    if (infoEl) infoEl.innerHTML = '<strong>' + escapeHtml(g.title) + '</strong>' + (g.sourceSheetName ? ' · <span style="opacity:.6">' + escapeHtml(g.sourceSheetName) + '</span>' : '') + ' · Desde galería';

  } else {
    if (ttlEl) ttlEl.textContent = g.title;
    if (tagEl) tagEl.textContent = g.type ? g.type.toUpperCase() : 'GRÁFICO';
    if (infoEl) infoEl.innerHTML = '<strong>' + escapeHtml(g.title) + '</strong> · Desde galería (estático)';

    _V_destroyChart();
    _V._galleryMode = false;

    if (g.url) {
      var canvas = document.getElementById('vizMainChart');
      if (canvas) {
        var ctx = canvas.getContext('2d');
        var img = new Image();
        img.onload = function() {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = g.url;
      }
    }
  }
}

function vizDelGallery(id) {
  _V.gallery = _V.gallery.filter(function(g) { return g.id !== id; });
  vizRefreshGallery();
  _V_saveGallery();
  if (!_V.gallery.length) _V_clearChartDisplay();
}

function vizClearGallery() {
  var _nClear = (_V.gallery && _V.gallery.length) || 0;
  if (!_V.gallery.length) { showToast('No hay gráficos guardados'); return; }
  if (!confirm('¿Borrar todos los ' + _V.gallery.length + ' gráficos guardados?')) return;
  _V.gallery = [];
  _V_scopedRemove('sigmaPro_vizGallery');
  _V_scopedRemove('sigmaPro_vizGalleryMeta');
  try {
    if (typeof Logger !== 'undefined') {
      Logger.log('CHART:GALLERY_CLEAR', Logger.MODULES.GRAFICOS, { count: _nClear });
    }
  } catch (_e) {}
  vizRefreshGallery();
  _V_clearChartDisplay();
  showToast('🗑 Galería limpiada');
}

function _V_clearChartDisplay() {
  _V._activeGalleryId = null;
  var emptyEl = document.getElementById('vizEmptyState');
  var wrapperEl = document.getElementById('vizChartWrapper');
  var ttlEl = document.getElementById('vizChartTtl');
  var tagEl = document.getElementById('vizChartTypeTag');
  var infoEl = document.getElementById('vizToolbarInfo');
  if (emptyEl) emptyEl.style.display = '';
  if (wrapperEl) wrapperEl.classList.remove('vis');
  if (ttlEl) ttlEl.textContent = '';
  if (tagEl) tagEl.textContent = '';
  if (infoEl) infoEl.innerHTML = '';
  _V_destroyChart();
}

function _V_storageScope() {
  if (typeof StorageScope !== 'undefined' && StorageScope) return StorageScope;
  return {
    sGet: function(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    sSet: function(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    sRemove: function(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
}
function _V_scopedRemove(k) { _V_storageScope().sRemove(k); }

function _V_saveGallery() {
  try {
    _V_storageScope().sSet('sigmaPro_vizGallery', JSON.stringify(_V.gallery.map(function(g) {
      var item = { id: g.id, title: g.title, type: g.type };
      if (g.vars) item.vars = g.vars;
      if (g.palette) item.palette = g.palette;
      if (g.thumb) item.thumb = g.thumb;
      if (g.url) item.url = g.url;
      if (g.createdAt) item.createdAt = g.createdAt;
      if (g.sourceFile !== undefined) item.sourceFile = g.sourceFile;
      if (g.sourceSheetIndex !== undefined) item.sourceSheetIndex = g.sourceSheetIndex;
      if (g.sourceSheetName) item.sourceSheetName = g.sourceSheetName;
      return item;
    })));
  } catch(e) {
    if (e.name === 'QuotaExceededError') {
      _V.gallery.forEach(function(g) { delete g.thumb; });
      try {
        _V_storageScope().sSet('sigmaPro_vizGallery', JSON.stringify(_V.gallery.map(function(g) {
          var item = { id: g.id, title: g.title, type: g.type };
          if (g.vars) item.vars = g.vars;
          if (g.palette) item.palette = g.palette;
          if (g.url) item.url = g.url;
          if (g.createdAt) item.createdAt = g.createdAt;
          if (g.sourceFile !== undefined) item.sourceFile = g.sourceFile;
          if (g.sourceSheetIndex !== undefined) item.sourceSheetIndex = g.sourceSheetIndex;
          if (g.sourceSheetName) item.sourceSheetName = g.sourceSheetName;
          return item;
        })));
      } catch(e2) { /* ignore */ }
    }
  }
}

function _V_gallerySig(g) {
  return JSON.stringify({ t: g.type, v: g.vars, p: g.palette, s: g.sourceSheetName || '' });
}
// Elimina remanentes repetidos (mismo tipo/columnas/hoja/paleta) quedando la copia más reciente.
// techo: si dos hojas distintas tienen una columna con el mismo nombre, colapsan a una; aceptable.
function _V_galleryDedup(arr) {
  var seen = {}, out = [];
  for (var i = 0; i < arr.length; i++) {
    var g = arr[i];
    if (!g) continue;
    var sig = _V_gallerySig(g);
    if (seen[sig]) continue;
    seen[sig] = true;
    out.push(g);
  }
  return out;
}

function _V_loadGallery() {
  try {
    var saved = _V_storageScope().sGet('sigmaPro_vizGallery');
    if (saved) {
      var parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        var loaded = parsed.slice(0, 100);
        _V.gallery = _V_galleryDedup(loaded);
        var dirty = _V.gallery.length !== loaded.length;
        _V.gallery.forEach(function(g) {
          if (g.thumb && g.thumb.indexOf('image/png') >= 0) { delete g.thumb; dirty = true; }
        });
        if (dirty) _V_saveGallery();
      }
    }
  } catch(e) { /* ignore */ }
}

// ══ EXPORT ═══════════════════════════════════════════════════════
function vizExportPNG() {
  var canvas = document.getElementById('vizMainChart');
  if (!canvas) { showToast('Renderiza un gráfico primero'); return; }

  if (_V.chart && _V.chart.canvas) {
    var ttl = ((document.getElementById('vizChartTtl') || {}).textContent || 'grafico').replace(/\s+/g, '_');
    var a = document.createElement('a');
    a.download = ttl + '_' + (_V.type || 'chart') + '.png';
    a.href = _V.chart.canvas.toDataURL('image/png', 1.0);
    a.click();
    try {
      if (typeof Logger !== 'undefined') {
        Logger.log('CHART:EXPORT_PNG', Logger.MODULES.GRAFICOS, { chartType: _V.type || null });
      }
    } catch (_e) {}
    showToast('✓ Exportado como PNG');
    return;
  }

  try {
    var a = document.createElement('a');
    a.download = 'grafico.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    showToast('✓ Exportado como PNG');
  } catch(e) { showToast('Error al exportar'); }
}

function vizToggleFS() {
  var el = document.querySelector('.viz-root .chart-area');
  if (!el) return;
  if (!document.fullscreenElement) {
    if (el.requestFullscreen) el.requestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
  }
}

// ══ DESCARGA DE GALERÍA ═════════════════════════════════════════════════
// Carga librerías externas bajo demanda
// integrity (SRI) obligatorio para scripts de CDN: auditoría ZAP 2026-11-18.
function _V_loadScript(url, integrity) {
  return new Promise(function(resolve, reject) {
    if (document.querySelector('script[src="' + url + '"]')) return resolve();
    var s = document.createElement('script');
    s.src = url;
    if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; }
    s.onload = resolve;
    s.onerror = function() { reject(new Error('Failed to load ' + url)); };
    document.head.appendChild(s);
  });
}

function vizDownloadGallery() {
  var dd = document.querySelector('.tbtn-dropdown');
  if (!dd) return;
  dd.classList.toggle('open');
}

// Genera imagen estática para un item de galería
function _V_generateGalleryImage(g) {
  if (!g || !_V_TYPES[g.type]) return null;
  return _V_generateStaticImage(g);
}

// Descargar galería como ZIP (JPEGs)
async function vizDownloadGalleryZip() {
  if (!_V.gallery || !_V.gallery.length) { showToast('Galería vacía'); return; }
  var dd = document.querySelector('.tbtn-dropdown'); if (dd) dd.classList.remove('open');
  showToast('Generando ZIP...', 0);

  try {
    await _V_loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
      'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG');
    var zip = new JSZip();
    var count = 0;
    for (var g of _V.gallery) {
      var url = _V_generateGalleryImage(g);
      if (url) {
        var base64 = url.split(',')[1];
        var name = (g.title || 'grafico').replace(/[^\w]/g, '_') + '.jpg';
        zip.file(name, base64, { base64: true });
        count++;
      }
    }
    if (count === 0) { showToast('No se pudieron generar imágenes'); return; }
    var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url;
    a.download = 'viz-gallery-' + Date.now() + '.zip';
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ ' + count + ' gráficos en ZIP');
  } catch(e) {
    console.error(e);
    showToast('Error generando ZIP: ' + e.message, 1);
  }
}

// Descargar galería como PDF
async function vizDownloadGalleryPDF() {
  if (!_V.gallery || !_V.gallery.length) { showToast('Galería vacía'); return; }
  var dd = document.querySelector('.tbtn-dropdown'); if (dd) dd.classList.remove('open');
  showToast('Generando PDF...', 0);

  try {
    await _V_loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
      'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk');
    var pdf = new jspdf.jsPDF({ orientation: 'landscape', unit: 'px', format: [800, 480] });
    var count = 0;
    for (var i = 0; i < _V.gallery.length; i++) {
      var g = _V.gallery[i];
      var url = _V_generateGalleryImage(g);
      if (!url) continue;
      if (i > 0) pdf.addPage();
      pdf.addImage(url, 'JPEG', 0, 0, 800, 480);
      // Título
      pdf.setFontSize(14);
      pdf.text(g.title || 'Gráfico ' + (i+1), 40, 30);
      count++;
    }
    if (count === 0) { showToast('No se pudieron generar imágenes'); return; }
    pdf.save('viz-gallery-' + Date.now() + '.pdf');
    showToast('✓ ' + count + ' gráficos en PDF');
  } catch(e) {
    console.error(e);
    showToast('Error generando PDF: ' + e.message, 1);
  }
}

// ══ BATCH GRAPH (mantener por compatibilidad) ═══════════════════
var _V_TYPE_MAP = {
  bar: 'barras', line: 'lineas', area: 'area',
  histogram: 'histograma', scatter: 'dispersion',
  control: 'control',
  dotplot: 'dotplot'
};

function showBatchGraphModal() {
  var sheet = _V_getSheet();
  if (!sheet || !sheet.headers || !sheet.headers.length) { showToast('No hay datos cargados'); return; }
  var prev = document.getElementById('vizBatchModal');
  if (prev) prev.remove();
  var modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'vizBatchModal';
  var autoChecked = (_V.vals && _V.vals.x === '__index__') ? ' checked' : '';
  var colOpts = '<option value="">— Seleccionar —</option>';
  sheet.headers.forEach(function(c) { colOpts += '<option value="' + c.replace(/"/g, '&quot;') + '">' + escapeHtml(c) + '</option>'; });
  var typeItems = [
    {v:'histogram', l:'Histograma', svg:'<path d="M3 20V12h5v8M8 20V5h6v15M14 20V9h6v11"/>'},
    {v:'bar', l:'Barras', svg:'<rect x="3" y="22" width="8" height="12" rx="1.5"/><rect x="14" y="14" width="8" height="20" rx="1.5"/><rect x="25" y="8" width="8" height="26" rx="1.5"/><rect x="36" y="18" width="8" height="16" rx="1.5"/>'},
    {v:'line', l:'Líneas', svg:'<polyline points="2,28 10,18 20,23 30,10 40,15 47,9" stroke-linecap="round" stroke-linejoin="round"/>'},
    {v:'area', l:'Área', svg:'<path d="M2,28 L10,18 L20,23 L30,10 L40,15 L47,9 L47,34 L2,34Z"/><polyline points="2,28 10,18 20,23 30,10 40,15 47,9" stroke-linecap="round" stroke-linejoin="round"/>'},
    {v:'scatter', l:'Dispersión', svg:'<circle cx="5" cy="30" r="2.5"/><circle cx="9" cy="24" r="2.5"/><circle cx="14" cy="28" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="22" cy="25" r="2.5"/><circle cx="26" cy="14" r="2.5"/>'},
    {v:'control', l:'Control', svg:'<polyline points="2,28 8,22 14,26 20,14 26,20 32,8 38,16 44,12" stroke-linecap="round" stroke-linejoin="round"/><line x1="2" y1="28" x2="46" y2="28" stroke-dasharray="4,3"/>'},
    {v:'dotplot', l:'Puntos', svg:'<circle cx="5" cy="26" r="2.2"/><circle cx="8" cy="20" r="2.2"/><circle cx="12" cy="24" r="2.2"/><circle cx="15" cy="14" r="2.2"/><circle cx="19" cy="22" r="2.2"/><circle cx="22" cy="10" r="2.2"/><circle cx="26" cy="19" r="2.2"/><circle cx="30" cy="8" r="2.2"/><circle cx="34" cy="17" r="2.2"/><circle cx="39" cy="6" r="2.2"/><circle cx="42" cy="14" r="2.2"/><circle cx="46" cy="11" r="2.2"/>'}
  ];
  var typeHtml = typeItems.map(function(t) {
    return '<div class="type">' +
      '<input type="radio" name="type" id="ty-'+t.v+'" value="'+t.v+'"'+(t.v==='histogram'?' checked':'')+'>' +
      '<label for="ty-'+t.v+'"><svg viewBox="0 0 34 22" aria-hidden="true" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+t.svg+'</svg>'+escapeHtml(t.l)+'</label>' +
      '</div>';
  }).join('');
  var css = '<style>' +
    '#vizBatchModal{--panel:var(--bg-panel);--panel-2:var(--item-bg);--line:var(--border);--text:var(--text-primary);--muted:var(--text-muted);--accent:var(--text-accent);--accent-2:var(--accent-hover);--danger:var(--text-danger);--r-modal:16px;--r-ctl:10px;--r-chip:8px;color:var(--text);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}'+
    '*{box-sizing:border-box}'+
    'button{font:inherit;color:inherit;cursor:pointer}'+
    '.backdrop{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;place-items:center;padding:16px}'+
    '.backdrop.open{display:grid}'+
    '.modal{width:min(560px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:var(--r-modal);box-shadow:0 24px 60px rgba(0,0,0,.5)}'+
    '.head{display:flex;justify-content:space-between;align-items:flex-start;padding:20px 22px 4px}'+
    '.head h2{margin:0;font-size:17px;font-weight:600}'+
    '.head p{margin:4px 0 0;font-size:13px;color:var(--muted)}'+
    '.x{background:none;border:0;color:var(--muted);font-size:20px;line-height:1;padding:4px 8px;border-radius:6px}'+
    '.x:hover{background:var(--panel-2);color:var(--text)}'+
    '.body{padding:16px 22px;overflow:auto;display:flex;flex-direction:column;gap:20px}'+
    '.sec-title{font-size:13px;font-weight:600;margin:0 0 8px;color:var(--text)}'+
    '.types{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}'+
    '.type input{position:absolute;opacity:0}'+
    '.type{position:relative}'+
    '.type label{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px 10px;background:var(--panel-2);border:1px solid var(--line);border-radius:var(--r-ctl);font-size:12.5px;color:var(--muted);cursor:pointer;transition:border-color .15s,color .15s}'+
    '.type svg{width:34px;height:22px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}'+
    '.type label:hover{color:var(--text)}'+
    '.type input:checked + label{border-color:var(--accent);color:var(--text);background:var(--bg-accent)}'+
    '.type input:focus-visible + label{outline:2px solid var(--accent-2);outline-offset:2px}'+
    '.col-tools{display:flex;gap:8px;align-items:center;margin-bottom:10px}'+
    '.search{flex:1;background:var(--panel-2);border:1px solid var(--line);border-radius:var(--r-ctl);padding:8px 12px;color:var(--text);font:inherit;font-size:13px}'+
    '.search::placeholder{color:var(--muted)}'+
    '.search:focus{outline:2px solid var(--accent-2);outline-offset:1px;border-color:transparent}'+
    '.chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;max-height:210px;overflow:auto;padding:2px}'+
    '.chip{position:relative}'+
    '.chip input{position:absolute;opacity:0}'+
    '.chip label{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:var(--r-chip);background:var(--panel-2);font-size:13px;cursor:pointer;user-select:none}'+
    '.chip .box{width:16px;height:16px;border-radius:4px;border:1.5px solid var(--muted);flex:none;display:grid;place-items:center}'+
    '.chip .box svg{width:10px;height:10px;stroke:#fff;stroke-width:2.2;fill:none;opacity:0}'+
    '.chip .name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '.chip .kind{font-size:11px;color:var(--muted)}'+
    '.chip input:checked + label{border-color:var(--accent);background:var(--bg-accent)}'+
    '.chip input:checked + label .box{background:var(--accent);border-color:var(--accent)}'+
    '.chip input:checked + label .box svg{opacity:1}'+
    '.chip input:focus-visible + label{outline:2px solid var(--accent-2);outline-offset:2px}'+
    '.chip input:disabled + label{opacity:.4;cursor:not-allowed}'+
    '.selall{position:relative;margin-bottom:10px}'+
    '.selall input{position:absolute;opacity:0}'+
    '.selall label{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px dashed var(--line);border-radius:var(--r-ctl);font-size:13.5px;font-weight:600;cursor:pointer;user-select:none}'+
    '.selall label:hover{background:var(--panel-2)}'+
    '.selall .box{width:16px;height:16px;border-radius:4px;border:1.5px solid var(--muted);display:grid;place-items:center;flex:none}'+
    '.selall .box svg{width:10px;height:10px;stroke:#fff;stroke-width:2.2;fill:none}'+
    '.selall .tick,.selall .dash{opacity:0}'+
    '.selall input:checked + label .box,.selall input:indeterminate + label .box{background:var(--accent);border-color:var(--accent)}'+
    '.selall input:checked + label .tick{opacity:1}'+
    '.selall input:indeterminate + label .dash{opacity:1}'+
    '.selall input:focus-visible + label{outline:2px solid var(--accent-2);outline-offset:2px}'+
    '.hint{font-size:12.5px;color:var(--muted);margin:8px 0 0;min-height:1.2em}'+
    '.hint.warn{color:var(--danger)}'+
    '.foot{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px 20px;border-top:1px solid var(--line)}'+
    '.btn{border-radius:var(--r-ctl);padding:10px 16px;font-size:14px;font-weight:600;border:1px solid var(--line);background:transparent}'+
    '.btn:hover{background:var(--panel-2)}'+
    '.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}'+
    '.btn.primary:hover{background:var(--accent-2)}'+
    '.btn.primary:disabled{background:var(--panel-2);border-color:var(--line);color:var(--muted);cursor:not-allowed}'+
    '.btn:focus-visible,.x:focus-visible{outline:2px solid var(--accent-2);outline-offset:2px}'+
    '@media (max-width:480px){.types{grid-template-columns:repeat(2,1fr)}}'+
    '@media (prefers-reduced-motion:reduce){*{transition:none!important}}'+
    '</style>';
  modal.innerHTML = css +
  '<div class="backdrop open" id="vizbBackdrop">' +
    '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="vizbT">' +
      '<div class="head">' +
        '<div>' +
          '<h2 id="vizbT">🔁 Generar múltiples gráficos</h2>' +
          '<p>Se crea un gráfico por cada columna seleccionada.</p>' +
        '</div>' +
        '<button class="x" id="vizbClose" aria-label="Cerrar">×</button>' +
      '</div>' +
      '<div class="body">' +
        '<fieldset style="border:0;padding:0;margin:0">' +
          '<legend class="sec-title" style="padding:0">Tipo de gráfico</legend>' +
          '<div class="types" id="vizbTypes">'+typeHtml+'</div>' +
        '</fieldset>' +
        '<div>' +
          '<p class="sec-title">Columnas</p>' +
          '<div class="col-tools">' +
            '<input class="search" id="vizbQ" type="search" placeholder="Buscar columna" aria-label="Buscar columna">' +
          '</div>' +
          '<div class="selall">' +
            '<input type="checkbox" id="vizbSelall">' +
            '<label for="vizbSelall"><span class="box"><svg viewBox="0 0 10 10"><path class="tick" d="M1.5 5.2l2.4 2.4L8.5 2.5"/><path class="dash" d="M2 5h6"/></svg></span><span id="vizbSelallText">Seleccionar todas</span></label>' +
          '</div>' +
          '<div class="chips" id="vizbChips"></div>' +
          '<p class="hint" id="vizbHint"></p>' +
        '</div>' +
        '<div id="vizbXRow" style="display:none;margin-top:10px">' +
          '<span style="font-size:11px;color:var(--text-muted);white-space:nowrap;display:block;margin-bottom:2px">Eje X</span>' +
          '<select id="vizbColX" style="width:100%;background:var(--panel-2);border:1px solid var(--line);border-radius:8px;color:var(--text);padding:6px 8px;font:inherit">'+colOpts+'</select>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--text-muted);cursor:pointer;margin-top:4px">' +
          '<input type="checkbox" id="vizbAutoIdx"'+autoChecked+'> <span style="user-select:none">🔢 Índice automático</span>' +
        '</div>' +
      '</div>' +
      '<div class="foot">' +
        '<button class="btn" id="vizbCancel">Cancelar</button>' +
        '<button class="btn primary" id="vizbGo" disabled>Generar</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.appendChild(modal);
  if (typeof a11yModal === 'function') a11yModal(modal);

  var selected = new Set();
  var MAX = 12;
  var elQ = modal.querySelector('#vizbQ');
  var elSel = modal.querySelector('#vizbSelall');
  var elSelText = modal.querySelector('#vizbSelallText');
  var elChips = modal.querySelector('#vizbChips');
  var elHint = modal.querySelector('#vizbHint');
  var elGo = modal.querySelector('#vizbGo');
  var elX = modal.querySelector('#vizbColX');
  var elAuto = modal.querySelector('#vizbAutoIdx');
  var elTypes = modal.querySelector('#vizbTypes');

  function visibleHeaders() {
    var q = (elQ.value || '').toLowerCase();
    return sheet.headers.filter(function(c) { return c.toLowerCase().indexOf(q) >= 0; });
  }

  function renderChips() {
    var hs = visibleHeaders();
    elChips.innerHTML = hs.length ? hs.map(function(col) {
      var sid = 'vizbChk-' + String(col).replace(/[^a-zA-Z0-9_-]/g, '_');
      return '<div class="chip">' +
        '<input type="checkbox" id="'+sid+'" data-col="'+escapeHtml(col)+'"'+(selected.has(col)?' checked':'')+'>' +
        '<label for="'+sid+'"><span class="box"><svg viewBox="0 0 10 10"><path d="M1.5 5.2l2.4 2.4L8.5 2.5"/></svg></span>' +
        '<span class="name">'+escapeHtml(col)+'</span><span class="kind">'+escapeHtml(col)+'</span></label>' +
        '</div>';
    }).join('') : '<p class="hint" style="grid-column:1/-1">Ninguna columna coincide.</p>';
  }

  function update() {
    var n = selected.size;
    elGo.disabled = n === 0;
    elGo.textContent = n === 0 ? 'Generar' : 'Generar '+n+(n===1?' gráfico':' gráficos');
    elHint.className = 'hint';
    if (n === 0) elHint.textContent = 'Selecciona al menos una columna.';
    else if (n > MAX) { elHint.textContent = 'Vas a generar '+n+' gráficos; puede tardar.'; elHint.className = 'hint warn'; }
    else elHint.textContent = n+' columna'+(n!==1?'s':'')+' seleccionada'+(n!==1?'s':'');
    var hs = visibleHeaders();
    var sel = hs.filter(function(c){ return selected.has(c); }).length;
    elSel.checked = hs.length > 0 && sel === hs.length;
    elSel.indeterminate = sel > 0 && sel < hs.length;
    elSel.disabled = hs.length === 0;
    elSelText.textContent = elQ.value ? 'Seleccionar los '+hs.length+' resultados' : 'Seleccionar todas';
  }

  var hideX = true;
  // Event delegation en el contenedor de tipos (evita querySelectorAll().forEach
  // sobre elementos creados vía innerHTML, que falla en algunos entornos vm).
  elTypes.addEventListener('change', function(e) {
    if (e.target.tagName === 'INPUT' && e.target.name === 'type') {
      var hide = e.target.value === 'histogram' || e.target.value === 'dotplot';
      if (elX && elX.parentElement) elX.parentElement.style.display = hide ? 'none' : '';
      if (hide) { elAuto.checked = false; _V.vals.x = ''; }
      renderChips(); update();
    }
  });
  var rChecked = elTypes.querySelector('input:checked');
  if (rChecked) hideX = (rChecked.value === 'histogram' || rChecked.value === 'dotplot');
  if (elX && elX.parentElement) elX.parentElement.style.display = hideX ? 'none' : '';

  // Al abrir, seleccionar todas las columnas visibles y activar índice automático.
  var hs0 = visibleHeaders();
  hs0.forEach(function(c){ selected.add(c); });
  elAuto.checked = true;
  _V.vals.x = '__index__';
  renderChips();
  update();

  elQ.addEventListener('input', function() { renderChips(); update(); });
  elSel.addEventListener('change', function() {
    var hs = visibleHeaders();
    if (elSel.checked) hs.forEach(function(c){ selected.add(c); });
    else hs.forEach(function(c){ selected.delete(c); });
    renderChips(); update();
  });
  elAuto.addEventListener('change', function() {
    _V.vals.x = elAuto.checked ? '__index__' : '';
    _V_syncAutoIdxUI();
  });
  elChips.addEventListener('change', function(e) {
    var cb = e.target.tagName === 'INPUT' ? e.target : null;
    if (!cb || !cb.dataset.col) return;
    if (cb.checked) selected.add(cb.dataset.col);
    else selected.delete(cb.dataset.col);
    renderChips(); update();
  });
  modal.querySelector('#vizbCancel').addEventListener('click', function() { modal.remove(); });
  modal.querySelector('#vizbClose').addEventListener('click', function() { modal.remove(); });
  modal.querySelector('#vizbGo').addEventListener('click', function() {
    var tr = elTypes.querySelector('input:checked');
    var type = tr ? tr.value : 'histogram';
    var autoIdx = elAuto.checked;
    var colX = autoIdx ? '__index__' : elX.value;
    var arr = [], seen = {};
    selected.forEach(function(c){ if (!seen[c]) { seen[c] = true; arr.push(c); } });
    if (!arr.length) { showToast('Selecciona al menos una columna'); return; }
    if (type !== 'histogram' && type !== 'dotplot' && !autoIdx && !colX) { showToast('Selecciona Eje X o activa índice automático'); return; }
    modal.remove();
    loadPage('visualizacion');
    setTimeout(function() { _V_batchGenerate(type, colX, arr); }, 150);
  });
  modal.addEventListener('click', function(e) { if (e.target === modal) modal.remove(); });
}
function _V_batchGenerate(type, colX, selectedCols) {
  var mappedType = _V_TYPE_MAP[type] || 'barras';
  var count = 0;
  var errs = 0;
  var oldAnim = _V.opts.anim;
  _V.opts.anim = false;
  Chart.defaults.color = _V_isLight() ? 'rgba(100,116,139,.7)' : 'rgba(200,200,220,.5)';

  selectedCols.forEach(function(col) {
    if (!col) return;
    var sheet = _V_getSheet();
    if (sheet.headers.indexOf(col) < 0) return;

    if (type === 'histogram') {
      _V.type = 'histograma';
      _V.vals = { variable: col };
    } else if (type === 'dotplot') {
      _V.type = 'dotplot';
      _V.vals = { variable: col };
    } else if (type === 'scatter') {
      if (col === colX) {
        errs++;
        showToast('⚠️ ' + escapeHtml(col) + ': es la misma que el Eje X', true);
        return;
      }
      _V.type = 'dispersion';
      _V.vals = { x: colX, y: col };
    } else {
      if (col === colX) {
        errs++;
        showToast('⚠️ ' + escapeHtml(col) + ': es la misma que el Eje X', true);
        return;
      }
      _V.type = mappedType;
      _V.vals = { x: colX, y: col };
    }

    var config = _V_buildConfig();
    if (!config) {
      errs++;
      showToast('⚠️ ' + escapeHtml(col) + ': no hay datos para este tipo de gráfico', true);
      return;
    }
    config.options.responsive = false;
    config.options.animation = false;

    var savedVars = structuredClone(_V.vals);
    var savedType = _V.type;

    var thumb = '';
    try {
      var tc = document.createElement('canvas');
      tc.width = 80; tc.height = 48;
      var tctx = tc.getContext('2d');
      tctx.fillStyle = _V_thumbBg();
      tctx.fillRect(0, 0, 80, 48);
      // Chart.js limpia el canvas al dibujar: el fondo se repinta con un plugin
      // (solo en esta copia de la config, el resto del flujo no cambia).
      var thumbCfg = Object.assign({}, config, { plugins: (config.plugins || []).concat([_V_thumbBgPlugin()]) });
      var tch = new Chart(tctx, thumbCfg);
      thumb = tc.toDataURL('image/jpeg', 0.5);
      tch.destroy();
    } catch(e) { /* thumbnail optional */ }

    var title = _V_autoTitle();
    var id = Date.now() + count;
    var sheetIdx = typeof trabajoActiveSheetIndex !== 'undefined' ? trabajoActiveSheetIndex : -1;
    var sheetName = (typeof trabajoSheets !== 'undefined' && trabajoSheets[sheetIdx]) ? trabajoSheets[sheetIdx].name : '';
    _V.gallery.unshift({ id: id, title: title, type: savedType, vars: savedVars, palette: _V.palette, thumb: thumb, createdAt: Date.now(), sourceFile: datosCurrentFileName || '', sourceSheetIndex: sheetIdx, sourceSheetName: sheetName });
    count++;
  });
  _V.gallery = _V_galleryDedup(_V.gallery);
  _V.opts.anim = oldAnim;

  if (_V.gallery.length > 0) {
    _V_showGalleryChart(_V.gallery[0]);
  }

  vizRefreshGallery();
  _V_saveGallery();

  var msg = '';
  if (count > 0) msg = '✅ ' + count + ' gráfico(s) generado(s) y guardado(s) en galería';
  else msg = 'No se generaron gráficos';
  if (errs > 0) msg += ' · ' + errs + ' columna(s) con error';
  showToast(msg);
}

function _V_syncAutoIdxUI() {
  var active = _V.vals.x === '__index__';
  var menuCb = document.getElementById('menuAutoIdx');
  if (menuCb) menuCb.checked = active;
  var modalCb = document.getElementById('vizModalAutoIdx');
  if (modalCb) modalCb.checked = active;
}
