import { describe, it, expect } from 'vitest';
import { slotsView, SLOT_COUNT } from '../src/auth/slotsView.js';

describe('slotsView', () => {
  it('tem sempre 6 slots e preenche só com dígitos', () => {
    const v = slotsView('12a34');
    expect(v.slots).toHaveLength(SLOT_COUNT);
    expect(v.slots.map((s) => s.char)).toEqual(['1', '2', '3', '4', null, null]);
  });

  it('limita a 6 dígitos', () => {
    expect(slotsView('12345678').slots.map((s) => s.char).join('')).toBe('123456');
  });

  it('mostra o caret no próximo slot quando o campo está em foco', () => {
    const v = slotsView('123', 'idle', true);
    expect(v.slots[3].caret).toBe(true);
    expect(v.slots[3].focused).toBe(true);
    expect(v.slots[0].caret).toBe(false);
  });

  it('sucesso remove o foco e marca a camada', () => {
    const v = slotsView('123456', 'success', true);
    expect(v.layer.success).toBe(true);
    expect(v.slots.every((s) => !s.focused)).toBe(true);
    expect(v.slots[0].className).toContain('slot-success');
  });

  it('erro marca os slots com slot-error', () => {
    const v = slotsView('123456', 'error');
    expect(v.layer.error).toBe(true);
    expect(v.slots[5].className).toContain('slot-error');
  });

  it('desloca os slots vizinhos quando há foco', () => {
    const v = slotsView('12', 'idle', true);
    expect(v.slots[0].style['--tx']).toBe('-4px');
    expect(v.slots[4].style['--tx']).toBe('4px');
    expect(v.slots[2].style['--sc']).toBe('1.07');
  });
});
