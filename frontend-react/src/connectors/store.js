// Conexões ativas. Ficam só na memória da aba por enquanto.
// Quando o servidor de conexões existir, esta é a única parte que muda:
// a chave de serviço nunca entra aqui, e a chave pública é guardada no servidor.
import { getConnector } from './catalog.js';

const connections = new Map();
const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) fn(listConnections());
}

export function listConnections() {
  return [...connections.values()];
}

export function validateFields(connector, values) {
  const errors = {};
  for (const field of connector.fields) {
    const raw = String(values[field.key] ?? '').trim();
    if (field.required && !raw) {
      errors[field.key] = 'Preencha este campo.';
      continue;
    }
    if (field.type === 'url' && raw && !/^https:\/\/[^\s/]+/.test(raw)) {
      errors[field.key] = 'Use um endereço que comece com https://';
    }
    if (field.type === 'tel' && raw && !/^\+?[\d\s()-]{10,20}$/.test(raw)) {
      errors[field.key] = 'Informe um número com DDD.';
    }
  }
  return errors;
}

export function connect(connectorId, values) {
  const connector = getConnector(connectorId);
  if (!connector) throw new Error('CONECTOR_DESCONHECIDO');
  const errors = validateFields(connector, values);
  if (Object.keys(errors).length) return { ok: false, errors };
  const clean = {};
  for (const field of connector.fields) clean[field.key] = String(values[field.key]).trim();
  connections.set(connectorId, { id: connectorId, values: clean, connectedAt: new Date().toISOString() });
  emit();
  return { ok: true };
}

export function disconnect(connectorId) {
  connections.delete(connectorId);
  emit();
}

// Só para testes: limpa o estado entre casos.
export function resetConnections() {
  connections.clear();
  emit();
}
