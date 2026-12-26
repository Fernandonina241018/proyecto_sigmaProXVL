// Ajuste de Distribución (MLE): varias columnas y distribuciones en cuadrícula.
const { test, expect } = require('@playwright/test');
const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

test('Ajuste de Distribución (MLE): multicolumna y multidistribución en cuadrícula', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');
  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });

  const filas = ['X,Y'];
  for (let i = 0; i < 40; i++) {
    filas.push((10 + (i % 5) + (i % 2) * 0.1).toFixed(1) + ',' + (3 + (i % 7) * 0.5).toFixed(1));
  }
  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 15000 });
  await page.setInputFiles('#fileInput', { name: 'e2e_ajuste.csv', mimeType: 'text/csv', buffer: Buffer.from(filas.join('\n')) });
  await expect(page.locator('#datosRecordBadge')).toContainText('40 filas', { timeout: 10000 });
  await page.click('#btnSendToTrabajo');
  await expect(page.locator('#trabajoTable')).toBeVisible({ timeout: 10000 });
  await page.click('.snav-card[data-page="analisis"]');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');

  await page.evaluate(() => { runSingleStat('Ajuste de Distribución (MLE)'); });
  await expect(page.locator('#pcgConfirm')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.cfg-col-chk')).toHaveCount(2);
  await expect(page.locator('#cfg-col-all')).toBeChecked();
  await page.locator('#cfg-col-all').uncheck();
  await expect(page.locator('.cfg-col-chk:checked')).toHaveCount(0);
  await page.locator('#cfg-col-all').check();
  await expect(page.locator('.cfg-col-chk:checked')).toHaveCount(2);
  await expect(page.locator('.cfg-param-multi-distribuciones')).toHaveCount(15);
  await expect(page.locator('.cfg-param-multi-distribuciones[value="normal"]')).toBeChecked();
  await page.locator('.cfg-param-multi-distribuciones[value="gamma"]').check();
  await page.click('#pcgConfirm');

  await expect(page.locator('#rightPaneBody .ar-fit-grid')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('#rightPaneBody .ar-fit-grid .ar-kpi-card')).toHaveCount(4);
  await expect(page.locator('#rightPaneBody .ar-fit-grid svg')).toHaveCount(4);
  await expect(page.locator('#rightPaneBody .ar-fit-grid')).toContainText('X · Normal');
  await expect(page.locator('#rightPaneBody .ar-fit-grid')).toContainText('Y · Gamma');

  // Segunda corrida: una distribución distinta por columna.
  await page.evaluate(() => {
    StateManager.setParamConfig('Ajuste de Distribución (MLE)', null);
    runSingleStat('Ajuste de Distribución (MLE)');
  });
  await expect(page.locator('#pcgConfirm')).toBeVisible({ timeout: 10000 });
  await page.selectOption('#cfg-modoDistribucion', 'por-columna');
  await expect(page.locator('.cfg-col-dist')).toHaveCount(2);
  await page.locator('.cfg-col-dist').nth(0).selectOption('gamma');
  await page.locator('.cfg-col-dist').nth(1).selectOption('weibull');
  await page.click('#pcgConfirm');
  await expect(page.locator('#rightPaneBody .ar-fit-grid .ar-kpi-card')).toHaveCount(2);
  await expect(page.locator('#rightPaneBody .ar-fit-grid')).toContainText('X · Gamma');
  await expect(page.locator('#rightPaneBody .ar-fit-grid')).toContainText('Y · Weibull');
});
