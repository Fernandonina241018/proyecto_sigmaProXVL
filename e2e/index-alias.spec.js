import { test, expect } from '@playwright/test';

// El shell canónico es index.html. indexx.html queda como alias para
// bookmarks y PWA instaladas: debe conservar query y hash.
test('indexx.html redirige a index.html conservando query y hash', async ({ page }) => {
  await page.goto('/indexx.html?login=v2#/banco');
  await page.waitForURL(/\/index\.html\?login=v2#\/banco$/);
  expect(page.url()).toContain('/index.html?login=v2#/banco');
});
