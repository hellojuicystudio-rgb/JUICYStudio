/**
 * Módulo público de links do WhatsApp.
 *
 * Uso na Castro BBQ: gera um link click-to-chat (wa.me) com a mensagem
 * pré-preenchida. Não chama a WhatsApp Cloud API e não usa tokens,
 * API keys ou segredos. O envio só acontece quando a pessoa confirma
 * a mensagem dentro do WhatsApp.
 */

export function normalizeWhatsAppPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

/**
 * Cria um link wa.me para abrir uma conversa com texto pré-preenchido.
 * O telefone deve incluir o código do país (ex.: 55 + DDD + número).
 * Retorna null quando o telefone ou a mensagem são inválidos.
 */
export function createWhatsAppLink(phone, message) {
  const recipient = normalizeWhatsAppPhone(phone);
  const text = String(message ?? '').trim();

  if (!recipient || !text || text.length > 4096) return null;

  return `https://wa.me/${recipient}?text=${encodeURIComponent(text)}`;
}
