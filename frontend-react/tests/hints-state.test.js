import { describe, it, expect } from 'vitest';
import { emptyHints, showError, clearError, tick, hintText, overlayOpacity } from '../src/auth/hintsState.js';

describe('hintsState', () => {
  it('mostra o primeiro texto do erro e marca como erro', () => {
    const s = showError(emptyHints(), 'email', ['Acesso inválido', 'Verifique e-mail']);
    expect(hintText(s, 'email', 'Digite')).toEqual({ text: 'Acesso inválido', isError: true });
  });

  it('gira as mensagens e para no último após 2 voltas', () => {
    let s = showError(emptyHints(), 'password', ['A', 'B']);
    const seen = [];
    for (let i = 0; i < 6; i++) { s = tick(s, 'password'); seen.push(hintText(s, 'password', '').text); }
    // Igual ao legado: 4 ticks (2 voltas), e para no texto em que parou.
    expect(seen).toEqual(['B', 'A', 'B', 'B', 'B', 'B']);
  });

  it('erro de mensagem única não gira', () => {
    const s = showError(emptyHints(), 'email', ['Só uma']);
    expect(tick(s, 'email')).toBe(s);
  });

  it('limpar volta ao texto ocioso', () => {
    const s = clearError(showError(emptyHints(), 'otpEmail', ['X']), 'otpEmail');
    expect(hintText(s, 'otpEmail', 'Cadastre seu e-mail')).toEqual({ text: 'Cadastre seu e-mail', isError: false });
  });

  it('campo desconhecido é ignorado', () => {
    const s = emptyHints();
    expect(showError(s, 'nope', ['x'])).toBe(s);
  });

  it('overlay some só com texto e sem erro', () => {
    expect(overlayOpacity(emptyHints(), 'email', 'ana')).toBe('0');
    expect(overlayOpacity(showError(emptyHints(), 'email', ['e']), 'email', 'ana')).toBe('1');
    expect(overlayOpacity(emptyHints(), 'email', '')).toBe('1');
  });
});
