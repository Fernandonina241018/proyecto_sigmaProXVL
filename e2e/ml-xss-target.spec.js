// Regresión: el asistente de ML no reinterpreta el nombre de columna target
// como HTML (XSS DOM con columnas de archivos importados).
const { test, expect } = require('@playwright/test');

const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

test('el target del ML no se reinterpreta como HTML', async ({ page }) => {
  test.setTimeout(180000);
  // Sin ML Service local el warm-up tarda ~30 s; aquí no es lo que se prueba.
  await page.route('**/api/ml/health', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));

  await page.goto('/indexx.html');
  await page.fill('#auth-user', ADMIN.user);
  await page.fill('#auth-pass', ADMIN.pass);
  await page.click('#auth-btn-login');

  const overlay = page.locator('#area-select-overlay');
  await expect(overlay).toBeVisible({ timeout: 20000 });
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 10000 });

  await expect(page.locator('.snav-card[data-page="datos"]')).toBeVisible({ timeout: 20000 });
  await page.click('.snav-card[data-page="ml"]');
  await expect(page.locator('#ml-guide')).toBeAttached({ timeout: 30000 });

  await page.evaluate(() => {
    var s = document.getElementById('ml-target-input');
    var o = document.createElement('option');
    o.value = '<img src=x onerror="window.__xss=1">';
    o.textContent = o.value;
    s.appendChild(o);
    s.value = o.value;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.waitForTimeout(500);

  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('#ml-results img').count()).toBe(0);
  await expect(page.locator('#ml-guide')).toContainText('<img src=x onerror=');
});
