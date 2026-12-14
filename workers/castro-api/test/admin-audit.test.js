import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const quoteId = '11111111-1111-4111-8111-111111111111';
const origin = 'https://castro-bbq.vercel.app';
const env = {
  ALLOWED_ORIGIN: origin,
  JUICY_AUTH_URL: 'https://juicy-auth.example',
  CASTRO_SUPABASE_URL: 'https://castro-core.example',
  CASTRO_SERVICE_ROLE_KEY: 'service-role-test-only',
};

async function runAdminPatch(path, body, rpcResult = true) {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null });
    if (url === 'https://juicy-auth.example/api/auth/me') {
      return new Response(JSON.stringify({ user: { id: 'owner-subject-1' } }), { status: 200 });
    }
    if (url.includes('/rest/v1/castro_team_members?')) {
      return new Response(JSON.stringify([{ external_subject: 'owner-subject-1', role: 'owner', active: true }]), { status: 200 });
    }
    if (url.endsWith('/rest/v1/rpc/admin_update_quote_and_audit')) {
      return new Response(JSON.stringify(rpcResult), { status: 200 });
    }
    throw new Error('Unexpected fetch: ' + url);
  };

  try {
    const request = new Request('https://worker.example' + path, {
      method: 'PATCH',
      headers: {
        origin,
        authorization: 'Bearer test-session',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const response = await worker.fetch(request, env);
    return { response, calls };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('status PATCH normaliza STATUS e delega update + audit a uma única RPC', async () => {
  const { response, calls } = await runAdminPatch(
    `/api/admin/quotes/${quoteId}/STATUS`,
    { status: 'confirmada' },
  );
  assert.equal(response.status, 200);
  const rpcCalls = calls.filter((call) => call.url.endsWith('/rpc/admin_update_quote_and_audit'));
  assert.equal(rpcCalls.length, 1);
  assert.deepEqual(rpcCalls[0].body, {
    p_quote_id: quoteId,
    p_actor_subject: 'owner-subject-1',
    p_action: 'status',
    p_status: 'confirmada',
    p_quoted_value: null,
    p_observations: null,
  });
  assert.equal(calls.some((call) => call.url.includes('/castro_audit_log')), false);
  assert.equal(calls.some((call) => call.url.includes('/castro_quote_requests?id=')), false);
});

test('budget PATCH também usa uma única RPC e preserva o detalhe de auditoria', async () => {
  const { response, calls } = await runAdminPatch(
    `/api/admin/quotes/${quoteId}/budget`,
    { quotedValue: 1250, observations: 'Sinal de 30%' },
  );
  assert.equal(response.status, 200);
  const rpc = calls.find((call) => call.url.endsWith('/rpc/admin_update_quote_and_audit'));
  assert.deepEqual(rpc.body, {
    p_quote_id: quoteId,
    p_actor_subject: 'owner-subject-1',
    p_action: 'budget',
    p_status: null,
    p_quoted_value: 1250,
    p_observations: 'Sinal de 30%',
  });
});

test('RPC sem pedido correspondente resulta em 404 sem sucesso falso', async () => {
  const { response } = await runAdminPatch(
    `/api/admin/quotes/${quoteId}/status`,
    { status: 'confirmada' },
    false,
  );
  assert.equal(response.status, 404);
});
