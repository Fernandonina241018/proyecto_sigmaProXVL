// Regresión: la CSP (base-uri) bloqueaba el <base href="about:srcdoc"> de la
// vista previa de firma; al pulsar el índice, el iframe navegaba a
// indexx.html#secNN en vez de desplazarse al acápite.
const { test, expect } = require('@playwright/test');

test('el índice de la vista previa hace scroll sin navegar a la app', async ({ page }) => {
  test.setTimeout(60000);
  const violaciones = [];
  page.on('console', (msg) => {
    const t = msg.text() || '';
    if (/content security policy|violates the following/i.test(t)) violaciones.push(t);
  });

  await page.goto('/indexx.html');
  await expect(page.locator('#auth-user')).toBeVisible({ timeout: 15000 });

  const res = await page.evaluate(async () => {
    const html = '<html><head><title>r</title></head><body>'
      + '<a id="lnk" href="#sec02">ir</a>'
      + '<div id="sec02" style="margin-top:2000px">seccion</div></body></html>';
    const ifr = document.createElement('iframe');
    ifr.id = 'tocIfr';
    ifr.setAttribute('sandbox', 'allow-same-origin');
    ifr.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99999';
    ifr.srcdoc = window._firmaPreviewSrcdoc(html);
    document.body.appendChild(ifr);
    await new Promise((r) => setTimeout(r, 500));
    window._firmaBindPreviewToc(ifr);
    ifr.contentDocument.getElementById('lnk').click();
    await new Promise((r) => setTimeout(r, 600));
    return { href: ifr.contentWindow.location.href, y: ifr.contentWindow.scrollY };
  });

  expect(res.href).toBe('about:srcdoc');
  expect(res.y).toBeGreaterThan(100);
  expect(violaciones).toEqual([]);
});
