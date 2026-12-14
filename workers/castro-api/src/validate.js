// Validação do pedido público. Mantém o mesmo contrato do formulário do site
// e os mesmos limites das constraints do banco do Castro.

export const STATUS_ADMIN = ['em_analise', 'orcamento', 'aguardando_sinal', 'confirmada', 'concluida', 'cancelada', 'recusada'];

const text = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export function validateQuote(body) {
  if (!body || typeof body !== 'object') return { error: 'Pedido inválido' };
  const name = text(body.name, 160);
  const phone = text(body.phone, 32);
  const digits = phone.replace(/\D/g, '');
  const guests = Number(body.guestCount);
  const eventType = text(body.eventType, 120);
  const neighborhood = text(body.cityNeighborhood, 180);

  if (name.length < 2) return { error: 'Nome inválido' };
  if (!/^[0-9]{8,15}$/.test(digits)) return { error: 'Telefone inválido' };
  if (eventType.length < 2) return { error: 'Tipo de evento inválido' };
  if (!Number.isInteger(guests) || guests < 1 || guests > 5000) return { error: 'Número de convidados inválido' };
  if (neighborhood.length < 2) return { error: 'Bairro ou cidade inválido' };

  const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase().slice(0, 254) : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'E-mail inválido' };

  const estimate = body.estimatedValue == null || body.estimatedValue === '' ? null : Number(body.estimatedValue);
  if (estimate !== null && (!Number.isFinite(estimate) || estimate < 0)) return { error: 'Estimativa inválida' };

  return {
    row: {
      // Mesmos valores que o banco exige para pedido público: status nova, sem orçamento nem observações.
      status: 'nova',
      quoted_value: null,
      observations: null,
      origin: text(body.origin, 80) || 'site-castro-bbq',
      customer_name: name,
      customer_phone: phone,
      customer_phone_digits: digits,
      customer_email: email,
      event_type: eventType,
      guest_count: guests,
      event_date: isDate(body.eventDate) ? body.eventDate : null,
      event_period: text(body.eventPeriod, 40) || null,
      city_neighborhood: neighborhood,
      event_address: text(body.eventAddress, 300) || null,
      menu_package_id: text(body.menuPackageId, 80) || null,
      menu_package_name: text(body.menuPackageName, 160) || null,
      menu_item_ids: Array.isArray(body.menuItemIds) ? body.menuItemIds.slice(0, 200).map((i) => text(i, 80)) : [],
      menu_groups: Array.isArray(body.menuGroups) ? body.menuGroups.slice(0, 50) : [],
      estimated_value: estimate,
    },
  };
}

export function validateBudget(body) {
  const value = body?.quotedValue == null || body.quotedValue === '' ? null : Number(body.quotedValue);
  if (value !== null && (!Number.isFinite(value) || value < 0 || value > 1000000)) return { error: 'Valor inválido' };
  return { value, observations: text(body?.observations, 2000) || null };
}

export function validateStatus(body) {
  return STATUS_ADMIN.includes(body?.status) ? { status: body.status } : { error: 'Status inválido' };
}
