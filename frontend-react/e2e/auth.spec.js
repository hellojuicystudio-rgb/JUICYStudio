import { test, expect } from '@playwright/test';

// A animação de entrada limpa os campos ao começar; só preenchemos depois que a tela ficou pronta.
async function openLogin(page) {
  await page.goto('/');
  await page.waitForSelector('#authCardWrap.auth-visible', { timeout: 20000 });
}

// Respostas simuladas do juicy-auth e do PostgREST (o sandbox não alcança o Supabase).
async function mockBackend(page, { identify, login, me, projects, members } = {}) {
  await page.route('**/functions/v1/juicy-auth/api/auth/identify', (r) =>
    r.fulfill({ status: identify?.status ?? 200, contentType: 'application/json', body: JSON.stringify(identify?.body ?? {}) }));
  await page.route('**/functions/v1/juicy-auth/api/auth/login', (r) =>
    r.fulfill({ status: login?.status ?? 200, contentType: 'application/json', body: JSON.stringify(login?.body ?? {}) }));
  await page.route('**/functions/v1/juicy-auth/api/auth/me', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(me ?? { user: { project_id: 'p1' } }) }));
  await page.route('**/rest/v1/projects**', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(projects ?? [{ id: 'p1', name: 'Juice Labs', slug: 'juice', active: true, created_at: '2026-12-01' }]) }));
  await page.route('**/rest/v1/profiles**', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(members ?? []) }));
}

test('mostra a tela de login com os campos', async ({ page }) => {
  await mockBackend(page);
  await openLogin(page);
  await expect(page.locator('#emailInput')).toBeVisible();
  await expect(page.locator('#passwordInput')).toBeVisible();
  await expect(page.locator('#submitBtn')).toBeVisible();
});

test('login com senha leva ao dashboard', async ({ page }) => {
  await mockBackend(page, {
    identify: { body: {} },
    login: { body: { session: { access_token: 'TOKEN_E2E' }, user: { name: 'Ana', project_id: 'p1' } } },
  });
  await openLogin(page);
  await page.fill('#emailInput', 'ana');
  await page.fill('#passwordInput', 'senha-com-12-chars');
  await page.click('#submitBtn');
  await expect(page.getByRole('heading', { name: 'Juice Labs' })).toBeVisible({ timeout: 15000 });
});

test('credencial inválida mostra erro no campo de acesso', async ({ page }) => {
  await mockBackend(page, {
    identify: { body: {} },
    login: { status: 401, body: { error: 'INVALID_CREDENTIALS' } },
  });
  await openLogin(page);
  await page.fill('#emailInput', 'ana');
  await page.fill('#passwordInput', 'senha-errada-123');
  await page.click('#submitBtn');
  await expect(page.getByText('Acesso não autorizado')).toBeVisible();
});

test.skip('código de convite de 6 dígitos ativa o modo OTP (desligado: login puro, OTP volta depois)', async ({ page }) => {
  await mockBackend(page, {
    identify: { body: { mode: 'otp_register', team: 'Juice', role: 'membro', resume: false } },
  });
  await openLogin(page);
  await page.fill('#emailInput', '123456');
  await expect(page.getByText('Novo membro da')).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Juice', { exact: true })).toBeVisible();
});
