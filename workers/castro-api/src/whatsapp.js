// Envio de mensagens pela WhatsApp Cloud API (Graph API).
// O token NUNCA fica no código: vem de env.WHATSAPP_TOKEN (wrangler secret put WHATSAPP_TOKEN).
// O ID do número (phone_number_id) vem de env.WHATSAPP_PHONE_NUMBER_ID.
// Atenção: tokens temporários expiram em 24h. Para produção, usar token permanente de System User.

const GRAPH_VERSION = "v21.0";

export function normalizeRecipient(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  // E.164 sem o "+": 8 a 15 dígitos
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export async function sendWhatsAppText(env, to, body, fetchImpl = fetch) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, status: 503, error: "WHATSAPP_NOT_CONFIGURED" };
  }
  const recipient = normalizeRecipient(to);
  if (!recipient) return { ok: false, status: 400, error: "INVALID_RECIPIENT" };
  const text = String(body ?? "").trim();
  if (!text || text.length > 4096) return { ok: false, status: 400, error: "INVALID_BODY" };

  const response = await fetchImpl(
    `https://graph.facebook.com/${GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: { body: text },
      }),
    },
  );
  if (!response.ok) {
    // Não devolve o corpo da Graph API (pode conter detalhes internos)
    return { ok: false, status: 502, error: "WHATSAPP_SEND_FAILED" };
  }
  const data = await response.json().catch(() => ({}));
  return { ok: true, status: 200, messageId: data?.messages?.[0]?.id ?? null };
}
