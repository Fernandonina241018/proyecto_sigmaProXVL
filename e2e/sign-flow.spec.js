// LOTE E — E2E flujo crítico: login → bandeja pendientes → abrir → firmar.
// Semilla vía API (backend real, store local efímero).
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const API = 'http://localhost:3000';
const PASS = 'Pass123!';
let E2E_USERS = { pub: 'e2e_pub', rev: 'e2e_rev', sup: 'e2e_sup' };
let sessionName;
let SESSION_ID;

async function api(request, method, path, token, body) {
  const res = await request.fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    data: body,
  });
  return { status: res.status(), json: await res.json().catch(() => ({})) };
}

test.beforeAll(async ({ request }) => {
  const login = await api(request, 'POST', '/api/login', null, {
    username: 'e2e_admin', password: 'E2ePass123!',
  });
  if (login.status !== 200) throw new Error('login admin E2E falló: ' + login.status);
  const adminTok = login.json.token;

  // Usuarios únicos por run: evita estado heredado de data.json local
  const SFX = Date.now().toString(36);
  E2E_USERS = {
    pub: 'e2e_pub_' + SFX, rev: 'e2e_rev_' + SFX, sup: 'e2e_sup_' + SFX,
    other: 'e2e_otr_' + SFX,
  };
  const U = E2E_USERS;
  const mk = async (u) => api(request, 'POST', '/api/users', adminTok, u);
  await mk({ username: U.pub, password: PASS, role: 'analista', signatureCode: 'PUB-' + SFX });
  await mk({ username: U.rev, password: PASS, role: 'analista', signatureCode: 'REV-' + SFX });
  await mk({ username: U.sup, password: PASS, role: 'supervisor', signatureCode: 'SUP-' + SFX });
  await mk({ username: U.other, password: PASS, role: 'analista', signatureCode: 'OTR-' + SFX });

  sessionName = 'RPT-E2E-' + Date.now();
  const blk = (role, label) =>
    `<div data-signature-role="${role}"><div>${label}</div>` +
    ['name', 'title', 'firma', 'date'].map((f) =>
      `<span data-signature-field="${f}" data-signature-role="${role}">—</span>`).join('') +
    `</div>`;
  const html = `<html><body>${blk('prepared', 'Preparado por')}${blk('reviewed', 'Revisado por')}${blk('approved', 'Aprobado por')}</body></html>`;
  const pub = await api(request, 'POST', '/api/sign-sessions', adminTok, {
    name: sessionName, html,
    assignedReviewer: E2E_USERS.rev, assignedApprover: E2E_USERS.sup,
    signatureCode: 'PUB-' + SFX, password: PASS,
  });
  if (!pub.json.ok) throw new Error('publish E2E falló: ' + JSON.stringify(pub.json));
  SESSION_ID = pub.json.session.id;
});

// Polling lite: el detalle con ?lite=1 no debe transportar el HTML, pero sí
// los campos que usa la autorización (created_by / assigned_*).
test('detalle lite: metadatos sin HTML y misma autorización', async ({ request }) => {
  const admin = await api(request, 'POST', '/api/login', null, {
    username: 'e2e_admin', password: 'E2ePass123!',
  });
  expect(admin.status).toBe(200);
  const tok = admin.json.token;

  const lite = await api(request, 'GET', `/api/sign-sessions/${SESSION_ID}?lite=1`, tok);
  expect(lite.status).toBe(200);
  expect(lite.json.ok).toBe(true);
  expect(lite.json.session.html).toBeUndefined();
  expect(typeof lite.json.session.version).toBe('number');
  expect(lite.json.session.created_by).toBeTruthy();
  expect(lite.json.session.assigned_reviewer).toBe(E2E_USERS.rev);
  expect(lite.json.session.assigned_approver).toBe(E2E_USERS.sup);

  // El detalle normal sigue trayendo el documento completo.
  const full = await api(request, 'GET', `/api/sign-sessions/${SESSION_ID}`, tok);
  expect(full.status).toBe(200);
  expect(typeof full.json.session.html).toBe('string');

  // Un analista no involucrado no puede ver ni los metadatos.
  const other = await api(request, 'POST', '/api/login', null, {
    username: E2E_USERS.other, password: PASS,
  });
  expect(other.status).toBe(200);
  const deniedLite = await api(request, 'GET', `/api/sign-sessions/${SESSION_ID}?lite=1`, other.json.token);
  expect(deniedLite.status).toBe(403);
  const deniedFull = await api(request, 'GET', `/api/sign-sessions/${SESSION_ID}`, other.json.token);
  expect(deniedFull.status).toBe(403);
});

async function loginAs(page, username, password) {
  const pw = password || PASS;
  await page.goto('/indexx.html');
  await page.fill('#auth-user', username);
  await page.fill('#auth-pass', pw);
  await page.click('#auth-btn-login');
  // Cambio forzado en primer login: reemplaza password Y signatureCode
  const forced = await maybeForcePassword(page, pw);
  const creds = forced || { password: pw, sigCode: null };
  await pickArea(page);
  await expect(page.locator('.snav-card[data-page="datos"]')).toBeVisible({ timeout: 15000 });
  return creds;
}

// Puerta de área post-login (sessionStorage fresco por contexto → siempre sale).
async function pickArea(page) {
  const overlay = page.locator('#area-select-overlay');
  try {
    await expect(overlay).toBeVisible({ timeout: 10000 });
  } catch {
    return; // sin overlay: el área ya estaba elegida
  }
  await overlay.locator('[data-area="estadistica"]').click();
  await expect(overlay).toBeHidden({ timeout: 5000 });
}

async function maybeForcePassword(page, pw) {
  const forceModal = page.locator('#force-pwd-modal');
  try {
    await expect(forceModal).toBeVisible({ timeout: 12000 });
  } catch {
    return null; // sin modal
  }
  await page.fill('#force-pwd-new', 'New' + pw);
  await page.fill('#force-pwd-confirm', 'New' + pw);
  const fsig = 'FSG-' + Date.now().toString(36);
  await page.fill('#force-pwd-sig', fsig);
  await page.click('#force-pwd-submit');
  await expect(forceModal).toBeHidden({ timeout: 15000 });
  return { password: 'New' + pw, sigCode: fsig };
}

async function clickNav(page, name, creds) {
  for (let i = 0; i < 3; i++) {
    // Si el modal forzado apareció tarde, resolverlo primero (con la
    // password ORIGINAL: el modal solo sale si nunca se cambió)
    const late = await maybeForcePassword(page, PASS);
    if (late) creds = late;
    try {
      await page.click(`.snav-card[data-page="${name}"]`, { timeout: 8000 });
      return creds;
    } catch (e) {
      if (i === 2) throw e;
    }
  }
  return creds;
}

test('revisor ve pendiente, abre y firma; sale de sus pendientes', async ({ page }) => {
  let creds = await loginAs(page, E2E_USERS.rev);
  creds = await clickNav(page, 'firmarReporte', creds);

  // P1-G: todo el flujo de firma a 390px (no solo el layout).
  await page.setViewportSize({ width: 390, height: 844 });

  // La bandeja ahora se abre en un modal (reemplaza la pastilla de tabs).
  const openBtn = page.locator('#firmaOpenBandejaBtn');
  await expect(openBtn).toBeVisible({ timeout: 15000 });
  const a11yFirma = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11yFirma.violations).toEqual([]);
  await openBtn.click();
  const bandeja = page.locator('#firmaModalList');
  await expect(bandeja).toBeVisible({ timeout: 15000 });
  const a11yBandeja = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(a11yBandeja.violations).toEqual([]);

  const item = bandeja.locator('.fbandeja-record', { hasText: sessionName });
  await expect(item).toBeVisible({ timeout: 15000 });
  await item.click();

  const editor = page.locator('#firmaSignatureEditor');
  await expect(editor.getByText('Revisado', { exact: false }).first()).toBeVisible({ timeout: 15000 });

  await page.fill('#firmaCodeInput-reviewed', creds.sigCode);
  await editor.getByRole('button', { name: /Firmar/ }).click();

  const modal = page.locator('.modal-overlay').last();
  await modal.locator('input[type="password"]').fill(creds.password);
  await modal.getByRole('button', { name: /Verificar/ }).click();

  // Modal post-firma con resumen y dismiss
  const done = page.locator('.modal-overlay', { hasText: 'Revisión registrada' });
  await expect(done).toBeVisible({ timeout: 15000 });
  await done.getByRole('button', { name: /Entendido/ }).click();

  // Ya no aparece en sus pendientes: reabrir la bandeja y comprobar ausencia.
  await openBtn.click();
  await expect(page.locator('#firmaModalList')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#firmaModalList .fbandeja-record', { hasText: sessionName })).toHaveCount(0, { timeout: 15000 });

  // P1-E: la bandeja de firmas no desborda a 390px.
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator('.fbandeja-modal').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});
