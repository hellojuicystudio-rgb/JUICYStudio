const PRODUCTION_ORIGIN = "https://castro-bbq.vercel.app";
const PREVIEW_ORIGIN = /^https:\/\/castro-[a-z0-9-]+-jheffy\.vercel\.app$/;
const allowedOrigin = (origin) => origin === PRODUCTION_ORIGIN || PREVIEW_ORIGIN.test(origin);
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...extra } });
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_HOSTNAME = "castro-bbq.vercel.app";

// Valida o token do Turnstile no servidor. Falha fechada: sem segredo ou sem resposta, a requisição é recusada.
async function verifyTurnstile(token, clientIp, env) {
  if (typeof token !== "string" || token.length < 1 || token.length > 2048) return { ok: false, status: 400, error: "Verificação anti-bot obrigatória" };
  if (!env.TURNSTILE_SECRET) { console.error("Turnstile secret missing"); return { ok: false, status: 503, error: "Serviço temporariamente indisponível." }; }
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (clientIp !== "unknown") form.append("remoteip", clientIp);
  let result;
  try {
    const r = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form });
    result = await r.json();
  } catch {
    console.error("Turnstile siteverify unavailable");
    return { ok: false, status: 503, error: "Serviço temporariamente indisponível." };
  }
  if (!result || result.success !== true) return { ok: false, status: 403, error: "Verificação anti-bot falhou. Recarregue a página e tente novamente." };
  const host = typeof result.hostname === "string" ? result.hostname : "";
  const extra = (env.TURNSTILE_EXTRA_HOSTNAMES || "").split(",").map((h) => h.trim()).filter(Boolean);
  if (host !== TURNSTILE_HOSTNAME && !extra.includes(host)) return { ok: false, status: 403, error: "Verificação anti-bot falhou. Recarregue a página e tente novamente." };
  return { ok: true };
}

export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = allowedOrigin(origin);
  const cors = allowed ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", "vary": "Origin" } : { "vary": "Origin" };
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: allowed ? 204 : 403, headers: cors });
  if (url.pathname === "/health" && request.method === "GET") return json({ service: "Castro BBQ Notifications", status: "online", emailConfigured: Boolean(env.FROM_EMAIL) });
  if (url.pathname !== "/api/quote-received") return json({ error: "Not found" }, 404, cors);
  if (!allowed) return json({ error: "Origin not allowed" }, 403, cors);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
  // Limite aproximado por IP: reduz abuso automatizado, mas não substitui Turnstile.
  const clientIp = request.headers.get("cf-connecting-ip") || "unknown";
  try {
   const { success } = await env.QUOTE_RATE_LIMITER.limit({ key: clientIp });
   if (!success) return json({ error: "Muitas solicitações. Aguarde um minuto e tente novamente." }, 429, { ...cors, "retry-after": "60" });
  } catch (error) {
   console.error("Quote rate limiter unavailable");
   return json({ error: "Serviço temporariamente indisponível." }, 503, cors);
  }
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ error: "Content-Type must be application/json" }, 415, cors);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ error: "Payload too large" }, 413, cors);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, cors); }
  const customerName = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const customerEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (customerName.length < 2 || customerName.length > 100) return json({ error: "Nome inválido" }, 400, cors);
  if (customerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) return json({ error: "E-mail inválido" }, 400, cors);
  const turnstile = await verifyTurnstile(body?.turnstileToken, clientIp, env);
  if (!turnstile.ok) return json({ error: turnstile.error }, turnstile.status, cors);
  if (!env.FROM_EMAIL) return json({ error: "Email sending is not configured yet", code: "SENDER_NOT_CONFIGURED", message: "O remetente de e-mail ainda não foi configurado." }, 503, cors);
  try {
   const result = await env.EMAIL.send({ from: { email: env.FROM_EMAIL, name: "Castro BBQ" }, to: customerEmail, subject: "Recebemos sua solicitação de orçamento | Castro BBQ", text: "Olá, " + customerName + "!\n\nRecebemos sua solicitação de orçamento e agradecemos pelo interesse no Castro BBQ.\n\nNossa equipe está analisando as informações enviadas e em breve entrará em contato para dar continuidade ao atendimento.\n\nEsta mensagem confirma apenas o recebimento da solicitação; não representa a aprovação do orçamento nem a confirmação da contratação.\n\nAtenciosamente,\nEquipe Castro BBQ" });
   return json({ success: true, message: "Solicitação recebida. E-mail de confirmação enviado.", messageId: result.messageId }, 200, cors);
  } catch (error) {
   console.error("Email send failed", error instanceof Error ? error.message : "unknown error");
   return json({ error: "Não foi possível enviar a confirmação agora. Tente novamente mais tarde." }, 502, cors);
  }
 }
};