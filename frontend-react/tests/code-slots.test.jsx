import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import CodeSlots from '../src/components/CodeSlots.jsx';

afterEach(cleanup);

describe('CodeSlots', () => {
  it('renderiza 6 slots e os dígitos na ordem', () => {
    const { container } = render(<CodeSlots code="12345" />);
    expect(container.querySelectorAll('.code-slot')).toHaveLength(6);
    const digits = [...container.querySelectorAll('.code-slot-digit')].map((d) => d.textContent);
    expect(digits).toEqual(['1', '2', '3', '4', '5']);
  });

  it('ignora não-dígitos e limita a 6', () => {
    const { container } = render(<CodeSlots code="1a2b3c4d5e6f7" />);
    const digits = [...container.querySelectorAll('.code-slot-digit')].map((d) => d.textContent);
    expect(digits).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('mostra o caret no próximo slot quando o campo tem foco', () => {
    const { container } = render(<CodeSlots code="12" focusActive />);
    expect(container.querySelectorAll('.code-slot-caret')).toHaveLength(1);
    expect(container.querySelector('.code-slot[data-slot="2"] .code-slot-caret')).toBeTruthy();
  });

  it('aplica classes de sucesso e erro na camada', () => {
    const { container, rerender } = render(<CodeSlots code="123456" status="success" />);
    expect(container.querySelector('#codeSlotsRow').classList.contains('is-otp-success')).toBe(true);
    rerender(<CodeSlots code="123456" status="error" />);
    expect(container.querySelector('#codeSlotsRow').classList.contains('is-otp-error')).toBe(true);
    expect(container.querySelectorAll('.slot-error')).toHaveLength(6);
  });
});
