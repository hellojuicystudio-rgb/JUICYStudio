import { JUICY_CONFIG } from '../config.js';

// Chamadas autenticadas à função juicy-auth (Edge Function).
export async function authRequest(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(JUICY_CONFIG.authApi + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'AUTH_REQUEST_FAILED'), { status: response.status });
  return data;
}

// Leitura via PostgREST com a chave publicável + token do usuário (RLS controla o acesso).
export async function dbRead(path, token) {
  const response = await fetch(JUICY_CONFIG.supabaseUrl + '/rest/v1/' + path, {
    headers: {
      apikey: JUICY_CONFIG.publishableKey,
      Authorization: 'Bearer ' + token,
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(data?.message || 'DB_READ_FAILED'), { status: response.status });
  return data;
}

// Chamadas públicas de autenticação (sem token): identify, login, register-otp.
export async function juicyAuth(path, body) {
  const response = await fetch(JUICY_CONFIG.authApi + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'AUTH_REQUEST_FAILED'), { status: response.status });
  return data;
}
