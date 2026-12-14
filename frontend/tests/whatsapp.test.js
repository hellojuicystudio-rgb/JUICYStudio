import { describe, expect, it } from 'vitest';
import { createWhatsAppLink, normalizeWhatsAppPhone } from '../src/modules/whatsapp/index.js';

describe('módulo de links do WhatsApp', () => {
  it('normaliza telefone para dígitos no formato internacional', () => {
    expect(normalizeWhatsAppPhone('+55 (11) 99999-0000')).toBe('5511999990000');
    expect(normalizeWhatsAppPhone('123')).toBeNull();
  });

  it('gera link wa.me com mensagem codificada', () => {
    const link = createWhatsAppLink('+55 (11) 99999-0000', 'Olá! Quero um orçamento.');
    expect(link).toBe(
      'https://wa.me/5511999990000?text=Ol%C3%A1!%20Quero%20um%20or%C3%A7amento.'
    );
  });

  it('não gera link sem telefone ou mensagem válida', () => {
    expect(createWhatsAppLink('', 'Olá')).toBeNull();
    expect(createWhatsAppLink('5511999990000', '   ')).toBeNull();
    expect(createWhatsAppLink('5511999990000', 'x'.repeat(4097))).toBeNull();
  });
});
