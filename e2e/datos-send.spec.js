// E2E — Regresión: "Gestión de datos" → "Hoja de Trabajo".
//
// Bug reportado: tras cargar un archivo, el botón "📋 Trabajo" no hacía nada
// (los listeners del panel derecho se perdieron al migrar el panel izquierdo
// a data-act). Este test recorre el flujo real y comprueba que el dataset
// llega a la hoja de trabajo y se puede editar.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

function csvTreintaFilas() {
  const filas = ['Grupo,Valor'];
  for (let i = 0; i < 30; i++) {
    filas.push((i % 3 === 0 ? 'A' : (i % 3 === 1 ? 'B' : 'C')) + ',' + (10 + i));
  }
  return filas.join('\n');
}

async function loginAdmin(page) {
  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');
  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 15000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#panelDatos')).toBeVisible({ timeout: 15000 });
  // initDatosPage() corre 60 ms después de renderizar el panel; sin esta
  // espera, setInputFiles puede disparar change antes de que exista listener.
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 10000 });
}

test('cargar CSV y enviarlo a Hoja de Trabajo con el botón Trabajo', async ({ page }) => {
  const fatales = [];
  page.on('pageerror', (e) => fatales.push('pageerror: ' + e.message));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const t = msg.text() || '';
    if (/api\/ml|Failed to load resource|net::ERR|401|403|404|504/.test(t)) return;
    fatales.push('console: ' + t);
  });

  await loginAdmin(page);

  const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11y.violations).toEqual([]);

  // P1-L2: el menú de tests se puede buscar.
  await page.click('.menu-item[data-submenu="Statistical Analysis"]');
  await expect(page.locator('#statAnalysisDropdown')).toBeVisible();
  const menuMetrics = await page.locator('#statAnalysisDropdown').evaluate((el) => ({
    opacity: getComputedStyle(el).opacity,
    overflow: el.scrollHeight - el.clientHeight,
  }));
  expect(menuMetrics.opacity).toBe('1');
  expect(menuMetrics.overflow).toBeLessThanOrEqual(2);
  await page.fill('#statMenuSearch', 'shapiro');
  await expect(page.locator('[data-stat-item]').filter({ hasText: 'Shapiro' })).toBeVisible();
  await expect(page.locator('[data-stat-item]').filter({ hasText: 'Media Aritmética' })).toBeHidden();
  await page.fill('#statMenuSearch', 'bootstrap');
  await expect(page.locator('[data-stat-item]').filter({ hasText: 'Bootstrap' })).toBeVisible();
  await page.mouse.click(900, 200);
  await expect(page.locator('#statAnalysisDropdown')).toBeHidden();

  await page.setInputFiles('#fileInput', {
    name: 'e2e_datos.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csvTreintaFilas()),
  });
  await expect(page.locator('#datosRecordBadge')).toContainText('30 filas', { timeout: 10000 });

  await expect(page).toHaveScreenshot('datos-con-csv.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.02,
  });

  await page.click('#btnSendToTrabajo');

  await expect(page.locator('#navCurrentPage')).toContainText('Hoja de Trabajo', { timeout: 10000 });
  await expect(page.locator('#trabajoTable')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#trabajoTable thead')).toContainText('Grupo');
  await expect(page.locator('body')).toContainText('30 filas');

  // P0 a11y: reutiliza este login para no agotar el rate limit (20/15 min).
  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 10000 });
  await expect(page.locator('main#panesContainer')).toHaveCount(1);
  await expect(page.locator('nav[aria-label="Módulos"]')).toHaveCount(1);
  await expect(page.locator('#tabNew')).toHaveCount(0);
  await expect(page.locator('.snav-card[data-page="datos"]')).toHaveAttribute('aria-current', 'page');

  await page.locator('.skip-link').focus();
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#rightPaneTitle')).toBeFocused();
  await expect(page.locator('#rightPaneTitle')).toHaveText('Gestión de Datos');

  const trabajoTab = page.locator('[data-page-tab="trabajo"]');
  await trabajoTab.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Hoja de Trabajo');
  await expect(trabajoTab).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Delete');
  await expect(page.locator('[data-page-tab="trabajo"]')).toHaveCount(0);
  await expect(page.locator('#rightPaneTitle')).toHaveText('Gestión de Datos');
  await expect(page.locator('[data-page-tab="datos"]')).toBeFocused();

  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 10000 });
  await page.locator('[data-act="pegar"]').click();
  const dialog = page.locator('.modal-box[role="dialog"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-act="pegar"]')).toBeFocused();

  // P1 estadística: EDA actualiza el resumen y no inventa una decisión.
  await page.click('.snav-card[data-page="analisis"]');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');
  await page.evaluate(() => { if (typeof runEDA === 'function') runEDA(); });
  await expect(page.locator('.eda-header')).toBeVisible({ timeout: 25000 });
  await expect(page.locator('#utils-toast')).toHaveCount(0, { timeout: 8000 });
  const a11yAnalisis = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11yAnalisis.violations).toEqual([]);
  await expect(page.locator('#analisisLastTest')).toHaveText('Análisis Exploratorio (EDA)');
  await expect(page.locator('#analisisLastDecision')).toHaveText('—');
  await expect(page.locator('.anl-result-summary .anl-sum-decision')).toHaveText('—');

  const edaReport = await page.evaluate(async () => {
    if (typeof ReporteManager === 'undefined' && window.__sigmaLoadGroup) {
      await window.__sigmaLoadGroup('reportes');
    }
    const r = StateManager.getUltimosResultados();
    const meta = { organizacion: 'E2E', nombreDataset: 'viz' };
    return {
      tipo: r && r.tipo,
      columnas: r && r.columnasAnalizadas ? r.columnasAnalizadas.length : 0,
      html: await ReporteManager.generarHTML(r, meta, 'hash-e2e'),
      txt: ReporteManager.generarTXT(r, meta, 'hash-e2e'),
      csv: ReporteManager.generarCSV(r, meta, 'hash-e2e')
    };
  });
  expect(edaReport.tipo).toBe('EDA');
  expect(edaReport.columnas).toBeGreaterThan(0);
  expect(edaReport.html).toContain('Análisis Exploratorio');
  expect(edaReport.txt).toContain('ANÁLISIS EXPLORATORIO');
  expect(edaReport.csv).toContain('Resumen');

  // El formulario de Reportes acepta el resultado EDA (sin “sin datos”).
  await page.click('.snav-card[data-page="reportes"]');
  await expect(page.locator('#reportes-editor-container .rep-layout')).toBeVisible({ timeout: 25000 });
  const a11yReportes = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11yReportes.violations).toEqual([]);
  await expect(page.locator('.rep-no-data-msg')).toHaveCount(0);

  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 10000 });

  // P1-D: el shell no debe desbordar horizontalmente en móvil.
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  // P1-F: interacción móvil real con el bottom nav (el sidebar no se usa en móvil).
  await page.click('#btnNext');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Hoja de Trabajo');
  await page.click('#btnPrev');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Gestión de Datos');

  // P1-L3: Análisis también responde a 390px.
  await page.click('#btnNext');
  await page.click('#btnNext');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  // Pestañas de página: orden del menú y la activa siempre a la vista en 390px.
  const tabsMovil = await page.evaluate(() => {
    const bar = document.getElementById('tabbar');
    const act = bar.querySelector('.tab.active');
    const a = act.getBoundingClientRect();
    const b = bar.getBoundingClientRect();
    return {
      order: Array.from(bar.querySelectorAll('.tab[data-page-tab]')).map((t) => t.dataset.pageTab),
      visible: a.left >= b.left - 1 && a.right <= b.right + 1,
      scrolled: bar.scrollLeft > 0,
    };
  });
  expect(tabsMovil.order).toEqual(['datos', 'trabajo', 'analisis', 'reportes']);
  expect(tabsMovil.visible).toBe(true);
  expect(tabsMovil.scrolled).toBe(true);

  // Hojas: al cambiar a la última, su pestaña también queda a la vista.
  await page.evaluate(() => {
    trabajoSheets.push({ name: 'Hoja2', headers: ['A'], rows: [['']] });
    trabajoSheets.push({ name: 'Hoja3', headers: ['A'], rows: [['']] });
    switchToSheet(trabajoSheets.length - 1);
  });
  await expect(page.locator('#rightPaneTitle')).toHaveText('Hoja de Trabajo');
  await expect.poll(async () => page.evaluate(() => {
    const el = document.getElementById('sheetTabsScroll');
    const act = el && el.querySelector('.sheet-tab.active');
    if (!act) return null;
    const a = act.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return { name: act.textContent.replace('×', '').trim(), visible: a.left >= b.left - 1 && a.right <= b.right + 1 };
  })).toEqual({ name: 'Hoja3', visible: true });
  // Vuelve a la hoja del dataset para el análisis comparativo JS/WASM.
  await page.evaluate(() => {
    const idx = trabajoSheets.findIndex((s) => s.name === 'e2e_datos');
    switchToSheet(idx >= 0 ? idx : 0);
    loadPage('analisis');
  });

  // Comparación JS vs Rust/WASM (Bootstrap/media), reutilizando este login
  // para no cruzar el rate limit de /api/login.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => {
    StateManager.setHypothesisConfig('Bootstrap', {
      numericCol: 'Valor',
      estadistico: 'media',
      iteraciones: 200,
      nivelConfianza: 0.95,
      semilla: 12345,
    });
    runSingleStat('Bootstrap');
  });
  const comparacion = page.locator('#wasmCompareBootstrap');
  await expect(comparacion).toBeVisible({ timeout: 15000 });
  await expect(comparacion).toContainText('JS actual');
  await expect(comparacion).toContainText('Rust/WASM');
  await expect(comparacion.locator('.ar-kpi-badge')).toContainText('Resultados idénticos', { timeout: 20000 });
  await expect(comparacion).toContainText('Δmáx = 0');
  await expect(page.locator('.anl-result-body')).toContainText('Distribución Bootstrap');

  // Estimador no implementado en Rust: se avisa, no se inventa comparación.
  await page.evaluate(() => {
    StateManager.setHypothesisConfig('Bootstrap', {
      numericCol: 'Valor',
      estadistico: 'mediana',
      iteraciones: 100,
      nivelConfianza: 0.95,
      semilla: 12345,
    });
    runSingleStat('Bootstrap');
  });
  await expect(page.locator('#wasmCompareBootstrap')).toContainText('no implementa', { timeout: 10000 });
  await expect(page.locator('#wasmCompareBootstrap')).not.toContainText('Resultados idénticos');

  // Borrar el dataset desde Recientes: debe desaparecer de Datos, Trabajo y
  // Análisis, pero los artefactos de Reportes/Firmas ya hechos se conservan.
  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 10000 });
  await page.evaluate(() => {
    localStorage.setItem('__firma_current_html', '<p>firma-e2e</p>');
    localStorage.setItem('__report_form_state', '{"rep-org":"E2E"}');
    if (typeof _V !== 'undefined') {
      var sheetName = trabajoSheets[trabajoActiveSheetIndex] ? trabajoSheets[trabajoActiveSheetIndex].name : '';
      _V.gallery = [
        { id: 'e2e-chart', title: 'E2E', type: 'barras', sourceFile: datosCurrentFileName, sourceSheetName: sheetName },
        { id: 'otro-chart', title: 'Otro', type: 'barras', sourceFile: 'otro.csv', sourceSheetName: 'otro' },
        { id: 'orphan-chart', title: 'Huérfano', type: 'barras' },
      ];
      _V._selectedForReport = ['e2e-chart', 'otro-chart'];
    }
  });
  await expect(page.locator('[data-quitar="e2e_datos.csv"]')).toBeVisible({ timeout: 10000 });
  await page.click('[data-quitar="e2e_datos.csv"]');

  await expect(page.locator('#datosRecordBadge')).toHaveText('Sin datos', { timeout: 10000 });
  await expect(page.locator('[data-quitar="e2e_datos.csv"]')).toHaveCount(0);
  const postBorrado = await page.evaluate(() => ({
    sheets: trabajoSheets.map((s) => s.name),
    current: datosCurrentFileName,
    data: datosCurrentData,
    analysis: {
      content: analisisResultContent,
      last: analisisLastResult,
      origin: analisisResultOrigin,
      ultimos: StateManager.getUltimosResultados(),
    },
    gallery: typeof _V !== 'undefined' ? _V.gallery.map((g) => g.id) : [],
    selected: typeof _V !== 'undefined' ? _V._selectedForReport : null,
    firma: localStorage.getItem('__firma_current_html'),
    report: localStorage.getItem('__report_form_state'),
  }));
  expect(postBorrado.sheets).not.toContain('e2e_datos');
  expect(postBorrado.sheets).toContain('Hoja1');
  expect(postBorrado.current).toBe('');
  expect(postBorrado.data).toBeNull();
  expect(postBorrado.analysis.content).toBeNull();
  expect(postBorrado.analysis.last).toBeNull();
  expect(postBorrado.analysis.origin).toBeNull();
  expect(postBorrado.analysis.ultimos).toBeNull();
  expect(postBorrado.gallery).toEqual(['otro-chart']);
  expect(postBorrado.selected).toEqual(['otro-chart']);
  expect(postBorrado.firma).toBe('<p>firma-e2e</p>');
  expect(postBorrado.report).toBe('{"rep-org":"E2E"}');

  // Mismo comportamiento al borrar una hoja directamente desde Trabajo.
  const postDeleteSheet = await page.evaluate(() => {
    trabajoSheets = [
      { name: 'Hoja1', headers: ['A'], rows: [['1']] },
      { name: 'HojaBorrar', headers: ['A'], rows: [['2']] },
    ];
    trabajoActiveSheetIndex = 0;
    _V.gallery = [
      { id: 'sheet-chart', sourceFile: 'x.csv', sourceSheetName: 'HojaBorrar' },
      { id: 'keep-chart', sourceFile: 'x.csv', sourceSheetName: 'Hoja1' },
    ];
    _V._selectedForReport = ['sheet-chart', 'keep-chart'];
    window.confirm = () => true;
    deleteSheet(1, null);
    return {
      sheets: trabajoSheets.map((s) => s.name),
      gallery: _V.gallery.map((g) => g.id),
      selected: _V._selectedForReport,
    };
  });
  expect(postDeleteSheet.sheets).toEqual(['Hoja1']);
  expect(postDeleteSheet.gallery).toEqual(['keep-chart']);
  expect(postDeleteSheet.selected).toEqual(['keep-chart']);

  // Limpiar dataset: elimina sus gráficos, no los archiva.
  const postLimpiarDataset = await page.evaluate(() => {
    trabajoSheets = [{ name: 'HojaLimpiar', headers: ['A'], rows: [['1']] }];
    trabajoActiveSheetIndex = 0;
    datosCurrentData = { headers: ['A'], rows: [['1']] };
    datosCurrentFileName = 'limpiar.csv';
    _V.gallery = [
      { id: 'limpiar-chart', sourceFile: 'limpiar.csv', sourceSheetName: 'HojaLimpiar' },
      { id: 'otro-chart-2', sourceFile: 'otro2.csv', sourceSheetName: 'Otra' },
    ];
    _V._selectedForReport = ['limpiar-chart', 'otro-chart-2'];
    limpiarDataset(true);
    return {
      sheets: trabajoSheets.map((s) => s.name),
      gallery: _V.gallery.map((g) => g.id),
      selected: _V._selectedForReport,
    };
  });
  expect(postLimpiarDataset.sheets).toEqual(['Hoja1']);
  expect(postLimpiarDataset.gallery).toEqual(['otro-chart-2']);
  expect(postLimpiarDataset.selected).toEqual(['otro-chart-2']);

  // Vaciar una hoja: elimina sus gráficos, no los deja vacíos/archivados.
  const postClearSheet = await page.evaluate(() => {
    trabajoSheets = [{ name: 'HojaClear', headers: ['A'], rows: [['1']], locked: false }];
    trabajoActiveSheetIndex = 0;
    datosCurrentFileName = 'clear.csv';
    _V.gallery = [
      { id: 'clear-chart', sourceFile: 'clear.csv', sourceSheetName: 'HojaClear' },
      { id: 'keep-chart-2', sourceFile: 'otro.csv', sourceSheetName: 'Otra' },
    ];
    _V._selectedForReport = ['clear-chart', 'keep-chart-2'];
    window.confirm = () => true;
    clearCurrentSheet();
    return {
      sheets: trabajoSheets.map((s) => s.name),
      rows: trabajoSheets[0].rows,
      gallery: _V.gallery.map((g) => g.id),
      selected: _V._selectedForReport,
    };
  });
  expect(postClearSheet.sheets).toEqual(['HojaClear']);
  expect(postClearSheet.rows.every((r) => r.every((c) => c === ''))).toBe(true);
  expect(postClearSheet.gallery).toEqual(['keep-chart-2']);
  expect(postClearSheet.selected).toEqual(['keep-chart-2']);

  // Fase 2: panel de despliegue (reutiliza este login, sin sumar otro).
  await page.click('.snav-card[data-page="despliegue"]');
  await expect(page.locator('#depCors')).toBeVisible({ timeout: 10000 });
  expect(await page.locator('.dep-help').count()).toBeGreaterThanOrEqual(8);
  await expect(page.locator('#depApply')).toBeDisabled();
  await page.click('#depValidate');
  await expect(page.locator('#depChecks .dep-check.ok').first()).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#depApply')).toBeEnabled();
  await page.fill('#depCors', 'http://localhost:5510\nhttp://localhost:9999');
  await expect(page.locator('#depApply')).toBeDisabled();
  await expect(page.locator('#depStatus')).toContainText('sin validar');
  await expect(page.locator('#depMigrate')).toBeVisible();
  await expect(page.locator('#depMigrateHelp')).toContainText('nueva y vacía');
  await page.fill('#depMigrateUrl', 'https://no-es-postgres');
  page.once('dialog', (d) => d.accept());
  await page.click('#depMigrate');
  await expect(page.locator('#depMigrateStatus')).toContainText('Migración fallida', { timeout: 10000 });
  const a11yDespliegue = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11yDespliegue.violations).toEqual([]);

  expect(fatales).toEqual([]);
});
