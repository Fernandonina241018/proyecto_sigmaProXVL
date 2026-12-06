// E2E — Núcleo Rust/WASM aislado.
// Verifica la carga real por HTTP, que no se descarga hasta el primer uso y
// que el cálculo devuelve datos finitos. La paridad numérica vive en
// tests/stats-wasm.test.js (vitest).
const { test, expect } = require('@playwright/test');

test('WASM aislado: carga diferida y bootstrap en navegador', async ({ page }) => {
  const pedidosWasm = [];
  page.on('request', (req) => {
    if (req.url().includes('stats_core.wasm')) pedidosWasm.push(req.url());
  });

  await page.goto('/indexx.html');
  await page.waitForFunction(() => typeof window.StatsWasm !== 'undefined', null, { timeout: 15000 });

  // Está disponible, pero dormido: nadie lo invocó todavía.
  expect(pedidosWasm).toHaveLength(0);

  const res = await page.evaluate(async () => {
    const values = Array.from({ length: 100 }, (_, i) => 10 + (i % 7));
    const out = await window.StatsWasm.bootstrapMean(values, { B: 100, seed: 12345 });
    return {
      length: out.length,
      finitos: Array.from(out).every(Number.isFinite),
      primero: out[0],
    };
  });

  expect(res.length).toBe(100);
  expect(res.finitos).toBe(true);
  expect(res.primero).toBeGreaterThan(10);
  expect(res.primero).toBeLessThan(17);
  expect(pedidosWasm).toHaveLength(1);
});
