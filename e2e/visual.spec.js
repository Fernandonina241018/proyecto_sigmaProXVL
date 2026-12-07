const { test, expect } = require('@playwright/test');

test('login: regresión visual', async ({ page }) => {
  await page.goto('/indexx.html');
  await expect(page.locator('#auth-user')).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({
    content: '.pi-change,#av2-version-text,#av2-project-version,#av2-version-chip,#av2-remembered{visibility:hidden!important}',
  });

  await expect(page).toHaveScreenshot('login.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.02,
  });
});
