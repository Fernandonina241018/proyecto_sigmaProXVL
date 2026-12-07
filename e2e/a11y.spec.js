const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test('login: sin violaciones WCAG 2A/AA', async ({ page }) => {
  await page.goto('/indexx.html');
  await expect(page.locator('#auth-user')).toBeVisible({ timeout: 15000 });

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});
