// Requisitos de dataset por estadístico: si no se cumplen (p. ej. Dixon exige
// 3–10 observaciones) el test no se carga ni se ejecuta.
const { test, expect } = require('@playwright/test');
const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

function csv(n) {
  const filas = ['Grupo,Valor'];
  for (let i = 0; i < n; i++) filas.push((i % 3 === 0 ? 'A' : (i % 3 === 1 ? 'B' : 'C')) + ',' + (10 + i));
  return filas.join('\n');
}

async function cargarCsv(page, n) {
  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 15000 });
  await page.setInputFiles('#fileInput', { name: 'e2e_req_' + n + '.csv', mimeType: 'text/csv', buffer: Buffer.from(csv(n)) });
  await expect(page.locator('#datosRecordBadge')).toContainText(n + ' filas', { timeout: 10000 });
  await page.click('#btnSendToTrabajo');
  await expect(page.locator('#trabajoTable')).toBeVisible({ timeout: 10000 });
  await page.click('.snav-card[data-page="analisis"]');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');
}

test('Análisis: un estadístico que no cumple los requisitos del dataset no se carga (Dixon)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');
  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });

  const DIXON = '.child-check[data-nombre="Test de Dixon (outliers)"]';
  const MEDIA = '.child-check[data-nombre="Media Aritmética"]';

  // Dataset de 30 filas: Dixon (3–10) no aplica.
  await cargarCsv(page, 30);
  await page.evaluate((sel) => { document.querySelector(sel).click(); }, DIXON);
  await expect(page.locator('#utils-toast')).toContainText('máximo 10');
  expect(await page.evaluate((sel) => document.querySelector(sel).checked, DIXON)).toBe(false);
  await expect(page.locator('#rightPaneBody')).not.toContainText('Test de Dixon');

  // Una selección válida sí carga la tarjeta.
  await page.evaluate((sel) => { document.querySelector(sel).click(); }, MEDIA);
  await expect(page.locator('.stat-cards-grid')).toContainText('Media Aritmética');

  // Selección obsoleta forzada + Ejecutar seleccionados: se omite, avisa y
  // el resultado no incluye Dixon.
  await page.evaluate((sel) => { document.querySelector(sel).checked = true; }, DIXON);
  await page.locator('.sc-run-all').click();
  await expect(page.locator('#utils-toast')).toContainText('No se cargó');
  await expect(page.locator('#utils-toast')).toContainText('Test de Dixon');
  await expect(page.locator('#rightPaneBody .anl-result-head')).toBeVisible({ timeout: 20000 });
  const texto = await page.locator('#rightPaneBody').innerText();
  expect(texto).toContain('Media Aritmética');
  expect(texto).not.toContain('Test de Dixon');
  expect(await page.evaluate((sel) => document.querySelector(sel).checked, DIXON)).toBe(false);

  // Marcar el grupo completo (padre Descriptiva): selecciona todo menos Dixon.
  await page.evaluate(() => { document.getElementById('chk-parent-descriptiva').click(); });
  await expect(page.locator('#utils-toast')).toContainText('Test de Dixon');
  const estados = await page.evaluate((selDixon) => ({
    dixon: document.querySelector(selDixon).checked,
    media: document.querySelector('.child-check[data-nombre="Media Aritmética"]').checked,
    moda: document.querySelector('.child-check[data-nombre="Moda"]').checked,
  }), DIXON);
  expect(estados).toEqual({ dixon: false, media: true, moda: true });

  // Segundo clic sobre el grupo ya cargado: quita la selección en vez de
  // volver a marcarla (el padre quedó partial por Dixon omitido).
  await page.evaluate(() => { document.getElementById('chk-parent-descriptiva').click(); });
  const trasDeseleccionar = await page.evaluate(() => ({
    parent: document.getElementById('chk-parent-descriptiva').checked,
    partial: document.getElementById('chk-parent-descriptiva').classList.contains('partial'),
    checked: document.querySelectorAll('.child-check[data-seccion="descriptiva"]:checked').length,
    cards: document.querySelectorAll('.stat-card').length,
  }));
  expect(trasDeseleccionar).toEqual({ parent: false, partial: false, checked: 0, cards: 0 });

  // Dataset de 8 filas: Dixon ahora sí aplica y se carga.
  await cargarCsv(page, 8);
  await page.evaluate((sel) => { document.querySelector(sel).click(); }, DIXON);
  expect(await page.evaluate((sel) => document.querySelector(sel).checked, DIXON)).toBe(true);
  await expect(page.locator('#rightPaneBody')).toContainText('Test de Dixon');
});
