// Guard: ninguna página debe violar la CSP. Un cambio en la política, en un
// CDN o en una URL nueva rompe funciones enteras sin error visible.
const { test, expect } = require('@playwright/test');

const ADMIN = { user: 'e2e_admin', pass: 'E2ePass123!' };

for (const area of ['estadistica', 'validaciones']) {
  test(`CSP sin violaciones: ${area}`, async ({ page }) => {
    test.setTimeout(240000);
    // Sin ML Service local el warm-up tarda ~30 s; no es lo que se prueba.
    await page.route('**/api/ml/health', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));

    const viol = [];
    page.on('console', (msg) => {
      const t = msg.text() || '';
      if (/Content Security Policy|Refused to/i.test(t)) viol.push(msg.type() + ': ' + t);
    });
    page.on('requestfailed', (req) => {
      const f = (req.failure() || {}).errorText || '';
      if (/CSP|ERR_BLOCKED_BY_CSP/i.test(f)) viol.push('requestfailed: ' + req.url() + ' — ' + f);
    });

    await page.goto('/indexx.html');
    await page.fill('#auth-user', ADMIN.user);
    await page.fill('#auth-pass', ADMIN.pass);
    await page.click('#auth-btn-login');
    const overlay = page.locator('#area-select-overlay');
    await expect(overlay).toBeVisible({ timeout: 20000 });
    await overlay.locator(`[data-area="${area}"]`).click();
    await expect(overlay).toBeHidden({ timeout: 10000 });

    if (area === 'estadistica') {
      await expect(page.locator('[data-page]:visible').first()).toBeVisible({ timeout: 20000 });
      const pages = await page.locator('[data-page]:visible').evaluateAll((els) =>
        Array.from(new Set(els.map((e) => e.getAttribute('data-page')))));
      const visitadas = [];
      for (const p of pages) {
        await page.locator(`[data-page="${p}"]:visible`).first().click({ timeout: 5000 });
        await page.waitForTimeout(1000);
        visitadas.push(p);
      }
      expect(visitadas.length, visitadas.join(', ')).toBeGreaterThan(5);
    } else {
      // Validaciones es otro shell: los enlaces abren documentos aparte.
      await expect(page.getByText('Resumen general')).toBeVisible({ timeout: 20000 });
      await page.waitForTimeout(1500);
    }

    expect(viol, `[${area}] ` + viol.join('\n')).toEqual([]);
  });
}
