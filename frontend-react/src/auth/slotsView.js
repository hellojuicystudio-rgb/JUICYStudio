// Estado visual dos 6 slots de código, sem DOM (equivalente à lógica de renderCodeSlots legada).
// Cada slot devolve o caractere, classes e variáveis CSS. O React aplica isso na renderização.
export const SLOT_COUNT = 6;

export function slotsView(codeStr, status = 'idle', focusActive = false) {
  const digits = (codeStr || '').replace(/\D/g, '').slice(0, SLOT_COUNT);
  const activeIdx = Math.min(digits.length, SLOT_COUNT - 1);
  const slots = [];
  for (let i = 0; i < SLOT_COUNT; i += 1) {
    const focused = focusActive && status !== 'success' && i === activeIdx;
    let tx = '0px';
    let sc = '1';
    if (focusActive && status !== 'success') {
      if (i === activeIdx) sc = '1.07';
      else tx = i < activeIdx ? '-4px' : '4px';
    }
    const coalesceX = `${(2.5 - i) * 10}px`;
    const char = digits[i] ?? null;
    slots.push({
      index: i,
      char,
      caret: !char && focusActive && i === digits.length,
      focused,
      className: ['slot-success', status === 'success' && 'slot-success', status === 'error' && 'slot-error']
        .filter(Boolean).join(' '),
      style: { '--coalesce-x': coalesceX, '--tx': tx, '--sc': sc },
    });
  }
  return {
    layer: { success: status === 'success', error: status === 'error' },
    slots,
  };
}
