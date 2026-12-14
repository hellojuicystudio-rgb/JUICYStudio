// Validação do pedido público. Mantém o mesmo contrato do formulário do site
// e os mesmos limites das constraints do banco do Castro.

export const STATUS_ADMIN = ['em_analise', 'orcamento', 'aguardando_sinal', 'confirmada', 'concluida', 'cancelada', 'recusada'];

const text = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export function validateQuote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Pedido inválido' };
  const name = text(body.name, 160);
  const phone = text(body.phone, 32);
  const digits = phone.replace(/\D/g, '');
  if (typeof body.guestCount !== 'number' && typeof body.guestCount !== 'string') return { error: 'Número de convidados inválido' };
  if (typeof body.guestCount === 'string' && body.guestCount.trim() === '') return { error: 'Número de convidados inválido' };
  const guests = Number(body.guestCount);
  const eventType = text(body.eventType, 120);
  const neighborhood = text(body.cityNeighborhood, 180);
  const eventDate = typeof body.eventDate === 'string' ? body.eventDate.trim() : '';

  if (name.length < 2) return { error: 'Nome inválido' };
  if (!/^[0-9]{8,15}$/.test(digits)) return { error: 'Telefone inválido' };
  if (eventType.length < 2) return { error: 'Tipo de evento inválido' };
  if (!Number.isInteger(guests) || guests < 1 || guests > 5000) return { error: 'Número de convidados inválido' };
  if (neighborhood.length < 2) return { error: 'Bairro ou cidade inválido' };
  if (body.eventDate != null && typeof body.eventDate !== 'string') return { error: 'Data do evento inválida' };
  if (eventDate && !isDate(eventDate)) return { error: 'Data do evento inválida' };

  if (body.email != null && typeof body.email !== 'string') return { error: 'E-mail inválido' };
  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (rawEmail.length > 254) return { error: 'E-mail inválido' };
  const email = rawEmail || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'E-mail inválido' };

  if (body.estimatedValue != null && body.estimatedValue !== '' && typeof body.estimatedValue !== 'number' && typeof body.estimatedValue !== 'string') return { error: 'Estimativa inválida' };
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
      event_date: eventDate || null,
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
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Orçamento inválido' };
  if (body.quotedValue != null && body.quotedValue !== '' && typeof body.quotedValue !== 'number' && typeof body.quotedValue !== 'string') return { error: 'Valor inválido' };
  if (body.observations != null && typeof body.observations !== 'string') return { error: 'Observações inválidas' };
  const value = body.quotedValue == null || body.quotedValue === '' ? null : Number(body.quotedValue);
  if (value !== null && (!Number.isFinite(value) || value < 0 || value > 1000000)) return { error: 'Valor inválido' };
  return { value, observations: text(body?.observations, 2000) || null };
}

export function validateStatus(body) {
  return STATUS_ADMIN.includes(body?.status) ? { status: body.status } : { error: 'Status inválido' };
}
