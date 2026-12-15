// Passo 3 do porte: estado das mensagens de erro por campo, sem DOM e sem timers.
// Equivalente a showInputError/clearInputError/syncHintVisibility do legado.
// O componente chama `tick` a cada 3200 ms enquanto houver erro com mais de uma mensagem.
export const FIELDS = ['email', 'otpEmail', 'password'];
export const CYCLE_MS = 3200;
export const SWAP_MS = 170;

export function emptyHints() {
  return Object.fromEntries(FIELDS.map((f) => [f, null]));
}

// Mostra erro: limpa o campo e começa do primeiro texto.
export function showError(state, field, messages) {
  if (!FIELDS.includes(field)) return state;
  const list = Array.isArray(messages) ? messages : [messages];
  return { ...state, [field]: { messages: list, index: 0, ticks: 0 } };
}

export function clearError(state, field) {
  if (!state[field]) return state;
  return { ...state, [field]: null };
}

// Gira entre as mensagens por até 2 voltas e para no último texto (como o legado).
export function tick(state, field) {
  const err = state[field];
  if (!err || err.messages.length < 2) return state;
  const maxTicks = err.messages.length * 2;
  if (err.ticks >= maxTicks) return state;
  if (err.ticks + 1 >= maxTicks) {
    return { ...state, [field]: { ...err, ticks: maxTicks, index: err.index } };
  }
  return {
    ...state,
    [field]: { ...err, ticks: err.ticks + 1, index: (err.index + 1) % err.messages.length },
  };
}

// Texto exibido: o erro atual, ou o texto ocioso do campo.
export function hintText(state, field, idleText) {
  const err = state[field];
  return err ? { text: err.messages[err.index], isError: true } : { text: idleText, isError: false };
}

// Overlay some quando o campo tem texto e não há erro (regra do syncHintVisibility).
export function overlayOpacity(state, field, value) {
  return value && value.length > 0 && !state[field] ? '0' : '1';
}
