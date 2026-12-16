// Catálogo de Análisis en dos paneles: 78 pruebas reales, categorías,
// búsqueda global, selección rápida y pie de estado.
const { test, expect } = require('@playwright/test');
const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

test('Análisis: catálogo en dos paneles con estadísticos reales', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');
  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });

  // Dataset de 30 filas: Descriptiva tiene 15 pruebas válidas y Dixon omitido.
  const filas = ['Grupo,Valor'];
  for (let i = 0; i < 30; i++) filas.push((i % 3 === 0 ? 'A' : (i % 3 === 1 ? 'B' : 'C')) + ',' + (10 + i));
  await page.click('.snav-card[data-page="datos"]');
  await expect(page.locator('#panelDatos')).toHaveAttribute('data-datos-init', '1', { timeout: 15000 });
  await page.setInputFiles('#fileInput', { name: 'e2e_menu.csv', mimeType: 'text/csv', buffer: Buffer.from(filas.join('\n')) });
  await expect(page.locator('#datosRecordBadge')).toContainText('30 filas', { timeout: 10000 });
  await page.click('#btnSendToTrabajo');
  await expect(page.locator('#trabajoTable')).toBeVisible({ timeout: 10000 });
  await page.click('.snav-card[data-page="analisis"]');
  await expect(page.locator('#rightPaneTitle')).toHaveText('Análisis Estadístico');

  await page.click('.menu-item[data-submenu="Statistical Analysis"]');
  const menu = page.locator('#statAnalysisDropdown');
  await expect(menu).toBeVisible();

  // Contenido real y navegación por categorías.
  await expect(menu.locator('.stat-cat-nav-btn')).toHaveCount(10);
  await expect(menu.locator('.child-check')).toHaveCount(78);
  await expect(menu.locator('#statPanelTitle')).toHaveText('Descriptiva');
  await expect(menu.locator('.stat-cat-group:not([hidden])')).toHaveCount(1);
  await expect(menu.locator('.stat-cat-group:not([hidden])')).toHaveAttribute('data-seccion', 'descriptiva');
  await expect(menu.locator('#chk-parent-descriptiva')).toHaveCount(1);

  await menu.locator('.stat-cat-nav-btn[data-seccion="hipotesis"]').click();
  await expect(menu.locator('#statPanelTitle')).toHaveText('Hipótesis');
  await expect(menu.locator('.stat-cat-group:not([hidden])')).toHaveAttribute('data-seccion', 'hipotesis');
  await expect(menu.locator('#chk-parent-hipotesis')).toHaveCount(1);

  // Búsqueda global, resaltado y agrupación.
  await page.fill('#statMenuSearch', 'outliers');
  await expect(menu.locator('#statPanelTitle')).toHaveText('Resultados');
  await expect(menu.locator('.stat-cat-row:not([hidden])')).toHaveCount(3);
  await expect(menu.locator('.stat-cat-group:not([hidden])')).toHaveCount(1);
  await expect(menu.locator('.stat-cat-group-title').first()).toBeVisible();
  await expect(menu.locator('.stat-cat-row mark').first()).toHaveText(/outliers/i);

  // Volver a una categoría limpia la búsqueda.
  await menu.locator('.stat-cat-nav-btn[data-seccion="descriptiva"]').click();
  await expect(page.locator('#statMenuSearch')).toHaveValue('');
  await expect(menu.locator('#statPanelTitle')).toHaveText('Descriptiva');

  // Selección individual, rápida y limpieza con estado en el pie.
  const media = menu.locator('.child-check[data-nombre="Media Aritmética"]');
  await media.click();
  await expect(menu.locator('#statMenuStatus')).toContainText('1 seleccionada');
  await expect(menu.locator('#badge-descriptiva')).toHaveText('1/16');
  await expect(menu.locator('#statMenuClear')).toBeVisible();

  await menu.locator('.stat-cat-quick .stat-cat-link').filter({ hasText: 'Seleccionar todo' }).click();
  await expect(menu.locator('#statMenuStatus')).toContainText('15 seleccionadas');
  await expect(menu.locator('#badge-descriptiva')).toHaveText('15/16');
  await expect(page.locator('#utils-toast')).toContainText('Test de Dixon');

  await menu.locator('.stat-cat-quick .stat-cat-link').filter({ hasText: 'Ninguno' }).click();
  await expect(menu.locator('#statMenuStatus')).toHaveText('Ninguna seleccionada');
  await expect(menu.locator('#badge-descriptiva')).toHaveText('0/16');
  await expect(menu.locator('#statMenuClear')).toBeHidden();

  await media.click();
  await menu.locator('#statMenuClear').click();
  await expect(menu.locator('.child-check:checked')).toHaveCount(0);

  // Teclado: / enfoca la búsqueda; Esc limpia y luego cierra el menú.
  await page.keyboard.press('/');
  await expect(page.locator('#statMenuSearch')).toBeFocused();
  await page.keyboard.type('shapiro');
  await expect(menu.locator('#statPanelTitle')).toHaveText('Resultados');
  await page.keyboard.press('Escape');
  await expect(page.locator('#statMenuSearch')).toHaveValue('');
  await expect(menu.locator('#statPanelTitle')).toHaveText('Descriptiva');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
});
