const { test, expect } = require('@playwright/test');
const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

function csv() {
  const filas = ['Grupo,Valor'];
  for (let i = 0; i < 30; i++) filas.push((i % 3 === 0 ? 'A' : (i % 3 === 1 ? 'B' : 'C')) + ',' + (10 + i));
  return filas.join('\n');
}

test('Análisis: acciones fijas al hacer scroll (ejecutar y cerrar resultado)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');
  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });

  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 15000 });
  await page.setInputFiles('#fileInput', { name: 'e2e_sticky.csv', mimeType: 'text/csv', buffer: Buffer.from(csv()) });
  await expect(page.locator('#datosRecordBadge')).toContainText('30 filas', { timeout: 10000 });
  await page.click('#btnSendToTrabajo');
  await expect(page.locator('#trabajoTable')).toBeVisible({ timeout: 10000 });

  await page.click('.snav-card[data-page="analisis"]');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');

  const nombres = ['Media Aritmética', 'Mediana', 'Desviación Estándar', 'Percentiles', 'Asimetría (Skewness)',
    'Curtosis (Kurtosis)', 'Error Estándar', 'Intervalos de Confianza', 'Test de Grubbs (outliers)',
    'Test de Dixon (outliers)', 'Intervalo de tolerancia (95/99 %)', 'Valor de aceptación USP <905>'];
  await page.evaluate((ns) => {
    ns.forEach((n) => {
      const c = Array.from(document.querySelectorAll('.child-check')).find((e) => e.dataset.nombre === n);
      if (c && !c.checked) c.click();
    });
  }, nombres);

  const bar = page.locator('#rightPaneBody .anl-sticky-bar').first();
  await expect(bar).toBeVisible({ timeout: 10000 });
  const medir = (sel) => page.locator(sel).first().evaluate((el) => {
    const pane = document.getElementById('rightPaneBody');
    const r = el.getBoundingClientRect(), pr = pane.getBoundingClientRect();
    return {
      top: Math.round(r.top - pr.top), pos: getComputedStyle(el).position,
      scrollable: pane.scrollHeight > pane.clientHeight + 50, scrollTop: pane.scrollTop
    };
  });

  await page.evaluate(() => { document.getElementById('rightPaneBody').scrollTop = 500; });
  await page.waitForTimeout(150);
  const cards = await medir('#rightPaneBody .anl-sticky-bar');
  expect(cards.pos).toBe('sticky');
  expect(cards.scrollable).toBe(true);
  expect(Math.abs(cards.top)).toBeLessThanOrEqual(2);

  // El botón se puede pulsar con el scroll abajo.
  await page.locator('.sc-run-all').click();
  await expect(page.locator('#rightPaneBody .anl-result-head')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => { document.getElementById('rightPaneBody').scrollTop = 500; });
  await page.waitForTimeout(150);
  const res = await medir('#rightPaneBody .anl-result-head');
  expect(res.pos).toBe('sticky');
  expect(res.scrollable).toBe(true);
  expect(Math.abs(res.top)).toBeLessThanOrEqual(2);

  // Cerrar resultado estando abajo del scroll.
  await page.locator('#rightPaneBody .anl-result-head .anl-btn').click();
  await expect(page.locator('#rightPaneBody .anl-result-head')).toHaveCount(0);
});
