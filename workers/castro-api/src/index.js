// castro-api: único ponto que fala com o banco do Castro BBQ.
// Pedidos públicos: POST /api/quotes (Turnstile + rate limit).
// Administração: exige sessão do dono emitida pelo juicy-auth e registrada em castro_team_members.
import { validateQuote, validateStatus, validateBudget } from './validate.js';
import { readJsonBody, verifyTurnstile } from './security.js';

const PREVIEW_ORIGIN = /^https:\/\/castro-[a-z0-9-]+-jheffy\.vercel\.app$/;

function corsFor(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = origin === env.ALLOWED_ORIGIN || PREVIEW_ORIGIN.test(origin);
  return {
    headers: allowed
      ? {
          'access-control-allow-origin': origin,
          'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
          'access-control-allow-headers': 'content-type, authorization',
          'access-control-max-age': '86400',
          vary: 'Origin',
        }
      : { vary: 'Origin' },
    allowed,
  };
}

const json = (data, status, cors, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...cors.headers, ...extra },
  });

// Chamadas ao Postgres via PostgREST com a service_role (só aqui, nunca no navegador).
async function castro(env, method, path, body, prefer = 'return=representation') {
  const r = await fetch(`${env.CASTRO_SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: env.CASTRO_SERVICE_ROLE_KEY,
      authorization: `Bearer ${env.CASTRO_SERVICE_ROLE_KEY}`,
      'content-type': 'application/json',
      Prefer: prefer,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`castro_${r.status}`);
  return prefer === 'return=minimal' ? null : r.json();
}

async function audit(env, actor, action, entityType, entityId, details = {}) {
  await castro(env, 'POST', 'castro_audit_log', {
    actor_subject: actor, action, entity_type: entityType, entity_id: String(entityId), details,
  }, 'return=minimal');
}

// Confirma o dono: sessão válida no juicy-auth + linha ativa com papel owner em castro_team_members.
async function requireOwner(request, env) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const me = await fetch(`${env.JUICY_AUTH_URL}/api/auth/me`, { headers: { authorization: auth } });
  if (!me.ok) return null;
  const { user } = await me.json();
  const rows = await castro(env, 'GET', `castro_team_members?select=external_subject,role,active&external_subject=eq.${encodeURIComponent(user.id)}&active=eq.true&role=eq.owner`);
  return rows?.length ? user.id : null;
}

function requestCode() {
  const year = new Date().getUTCFullYear();
  const rnd = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `CBQ-${year}-${rnd}`;
}

export default {
  async fetch(request, env) {
    const cors = corsFor(request, env);
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'OPTIONS') return new Response(null, { status: cors.allowed ? 204 : 403, headers: cors.headers });
    if (pathname === '/health' && request.method === 'GET') return json({ service: 'castro-api', status: 'online' }, 200, cors);
    if (!cors.allowed && pathname.startsWith('/api/')) return json({ error: 'Origin not allowed' }, 403, cors);

    try {
      // Pedido público
      if (pathname === '/api/quotes' && request.method === 'POST') {
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        try {
          const { success } = await env.QUOTE_RATE_LIMITER.limit({ key: ip });
          if (!success) return json({ error: 'Muitas solicitações. Aguarde um minuto.' }, 429, cors, { 'retry-after': '60' });
        } catch {
          return json({ error: 'Serviço temporariamente indisponível.' }, 503, cors);
        }
        if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Content-Type inválido' }, 415, cors);

        const parsed = await readJsonBody(request, 8192);
        if (parsed.error === 'PAYLOAD_TOO_LARGE') return json({ error: 'Payload grande demais' }, 413, cors);
        if (parsed.error) return json({ error: 'JSON inválido' }, 400, cors);
        const body = parsed.body;

        if (!(await verifyTurnstile(env, body?.turnstileToken, ip))) return json({ error: 'Verificação de segurança falhou.' }, 403, cors);

        const { row, error } = validateQuote(body);
        if (error) return json({ error }, 400, cors);
        const created = await castro(env, 'POST', 'castro_quote_requests', { ...row, request_code: requestCode(), submitted_payload: {} });
        return json({ success: true, code: created?.[0]?.request_code ?? null }, 201, cors);
      }

      // Administração: todas as rotas exigem dono
      if (pathname.startsWith('/api/admin/')) {
        const actor = await requireOwner(request, env);
        if (!actor) return json({ error: 'Não autorizado' }, 401, cors);

        if (pathname === '/api/admin/quotes' && request.method === 'GET') {
          const rows = await castro(env, 'GET', 'castro_quote_requests?select=*&order=created_at.desc&limit=200');
          return json({ quotes: rows }, 200, cors);
        }

        const m = pathname.match(/^\/api\/admin\/quotes\/([0-9a-f-]{36})\/(status|budget)$/i);
        if (m && request.method === 'PATCH') {
          const [, id, rawAction] = m;
          const action = rawAction.toLowerCase();
          const parsed = await readJsonBody(request, 4096);
          if (parsed.error === 'PAYLOAD_TOO_LARGE') return json({ error: 'Payload grande demais' }, 413, cors);
          if (parsed.error) return json({ error: 'JSON inválido' }, 400, cors);
          const body = parsed.body;

          if (action === 'status') {
            const { status, error } = validateStatus(body);
            if (error) return json({ error }, 400, cors);
            const updated = await castro(env, 'PATCH', `castro_quote_requests?id=eq.${id}`, { status, updated_at: new Date().toISOString() });
            if (!Array.isArray(updated) || updated.length === 0) return json({ error: 'Pedido não encontrado' }, 404, cors);
            await audit(env, actor, 'quote.status', 'quote_request', id, { status });
            return json({ success: true }, 200, cors);
          }
          const { value, observations, error } = validateBudget(body);
          if (error) return json({ error }, 400, cors);
          const updated = await castro(env, 'PATCH', `castro_quote_requests?id=eq.${id}`, { quoted_value: value, observations, updated_at: new Date().toISOString() });
          if (!Array.isArray(updated) || updated.length === 0) return json({ error: 'Pedido não encontrado' }, 404, cors);
          await audit(env, actor, 'quote.budget', 'quote_request', id, { has_value: value !== null });
          return json({ success: true }, 200, cors);
        }
        return json({ error: 'Not found' }, 404, cors);
      }

      return json({ error: 'Not found' }, 404, cors);
    } catch (err) {
      // Sem detalhes internos na resposta; registrar somente código técnico, sem dados do cliente.
      const code = err instanceof Error && /^castro_\d{3}$/.test(err.message) ? err.message : 'unexpected_error';
      console.error(JSON.stringify({ event: 'castro_api_error', code }));
      return json({ error: 'Erro interno. Tente novamente.' }, 500, cors);
    }
  },
};
