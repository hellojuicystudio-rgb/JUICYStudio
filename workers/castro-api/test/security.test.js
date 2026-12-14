import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJsonBody, verifyTurnstile } from '../src/security.js';

const env = {
  ALLOWED_ORIGIN: 'https://castro-bbq.vercel.app',
  TURNSTILE_SECRET_KEY: 'SECRET_FAKE_TESTE',
};

function response(data, ok = true) {
  return { ok, json: async () => data };
}

test('Turnstile aceita desafio válido emitido para o hostname de produção', async () => {
  const result = await verifyTurnstile(env, 'token-falso', '203.0.113.10', async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(options.method, 'POST');
    assert.equal(options.body.get('secret'), env.TURNSTILE_SECRET_KEY);
    assert.equal(options.body.get('response'), 'token-falso');
    return response({ success: true, hostname: 'castro-bbq.vercel.app' });
  });
  assert.equal(result, true);
});

test('Turnstile rejeita hostname diferente do site permitido', async () => {
  const result = await verifyTurnstile(env, 'token-falso', '', async () =>
    response({ success: true, hostname: 'site-malicioso.example' }));
  assert.equal(result, false);
});

test('Turnstile aceita hostname de preview dentro do padrão permitido', async () => {
  const result = await verifyTurnstile(env, 'token-falso', '', async () =>
    response({ success: true, hostname: 'castro-preview-123-jheffy.vercel.app' }));
  assert.equal(result, true);
});

test('Turnstile falha fechado sem token, secret, hostname ou resposta HTTP válida', async () => {
  assert.equal(await verifyTurnstile(env, '', '', async () => { throw new Error('unexpected'); }), false);
  assert.equal(await verifyTurnstile({ ...env, TURNSTILE_SECRET_KEY: '' }, 'token', '', async () => response({ success: true })), false);
  assert.equal(await verifyTurnstile(env, 'token', '', async () => response({ success: true })), false);
  assert.equal(await verifyTurnstile(env, 'token', '', async () => response({}, false)), false);
});

test('leitor de JSON aceita payload dentro do limite', async () => {
  const request = new Request('https://worker.example/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Teste' }),
  });
  assert.deepEqual(await readJsonBody(request, 128), { body: { name: 'Teste' } });
});

test('leitor de JSON rejeita corpo maior que o limite mesmo sem Content-Length', async () => {
  const request = new Request('https://worker.example/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'x'.repeat(100) }),
  });
  assert.deepEqual(await readJsonBody(request, 32), { error: 'PAYLOAD_TOO_LARGE' });
});

test('leitor de JSON rejeita JSON inválido e Content-Length acima do limite', async () => {
  const invalid = new Request('https://worker.example/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  const tooLarge = new Request('https://worker.example/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'content-length': '9000' },
    body: '{}',
  });
  assert.deepEqual(await readJsonBody(invalid), { error: 'INVALID_JSON' });
  assert.deepEqual(await readJsonBody(tooLarge), { error: 'PAYLOAD_TOO_LARGE' });
});
