import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// O canvas ASCII não é o foco do teste de fumaça (jsdom não tem canvas).
vi.mock('../src/modules/ascii-waves/index.js', () => ({ initAsciiWavePhysics: vi.fn() }));

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const bodyMarkup = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];

const jsonResponse = (ok, data) => ({ ok, json: async () => data });
const $ = (id) => document.getElementById(id);

async function boot() {
  vi.resetModules();
  document.body.innerHTML = bodyMarkup;
  await import('../src/main.js');
}

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  window.matchMedia = window.matchMedia || (() => ({ matches: false }));
});

describe('Loading + Auth Page (módulos)', () => {
  it('abre o card de auth após a sequência de loading', async () => {
    await boot();
    expect($('brandStage').classList.contains('brand-state-pre') || $('brandStage').classList.contains('brand-state-center')).toBe(true);
    await vi.advanceTimersByTimeAsync(1800);
    expect($('brandStage').classList.contains('brand-state-auth')).toBe(true);
    expect($('authCardWrap').classList.contains('auth-visible')).toBe(true);
  });

  it('faz login, grava a sessão e mostra a boas-vindas', async () => {
    const session = { access_token: 'tok' };
    const user = { name: 'Fulana', email: 'f@x.co' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(true, {}))
      .mockResolvedValueOnce(jsonResponse(true, { session, user }));
    vi.stubGlobal('fetch', fetchMock);
    await boot();
    await vi.advanceTimersByTimeAsync(1800);
    $('emailInput').value = 'f@x.co';
    $('passwordInput').value = 'senha-forte-123';
    $('authForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.advanceTimersByTimeAsync(2500);
    expect(fetchMock.mock.calls.map((c) => c[0].split('/api/')[1])).toEqual(['auth/identify', 'auth/login']);
    expect(JSON.parse(sessionStorage.getItem('juicy_session'))).toEqual(session);
    expect($('welcomeUserName').textContent).toBe('Fulana');
    expect($('welcomeStage').classList.contains('welcome-visible')).toBe(true);
  });

  it('mostra erro inline (sem toast) em credenciais inválidas', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(jsonResponse(true, {}))
      .mockResolvedValueOnce(jsonResponse(false, { error: 'INVALID_CREDENTIALS' })));
    await boot();
    await vi.advanceTimersByTimeAsync(1800);
    $('emailInput').value = 'f@x.co';
    $('passwordInput').value = 'errada';
    $('authForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.advanceTimersByTimeAsync(400);
    expect($('emailHintText').textContent).toBe('Acesso não autorizado');
    expect($('emailWrap').classList.contains('is-error')).toBe(true);
    expect(sessionStorage.getItem('juicy_session')).toBeNull();
  });

  it('valida senha curta no fluxo de cadastro por OTP', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(true, { mode: 'otp_register', team: 'Castro', role: 'membro' })));
    await boot();
    await vi.advanceTimersByTimeAsync(1800);
    $('emailInput').value = '849210';
    $('emailInput').dispatchEvent(new Event('input', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(600);
    expect($('otpEmailExpand').classList.contains('otp-open')).toBe(true);
    $('otpEmailInput').value = 'novo@x.co';
    $('passwordInput').value = 'curta';
    $('authForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.advanceTimersByTimeAsync(400);
    expect($('passwordHintText').textContent).toBe('Senha muito curta');
  });
});
