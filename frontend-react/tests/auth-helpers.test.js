import { describe, it, expect } from 'vitest';
import { normalizeText, capitalizeName, extractOtpDigits, isPureDigitPrefix, isIdentifierValid, findUserByIdentifier } from '../src/auth/helpers.js';
import { initialAuthState, authReducer } from '../src/auth/authState.js';

describe('helpers de autenticação', () => {
  it('normaliza texto removendo acentos e caixa', () => {
    expect(normalizeText('  João  ')).toBe('joao');
  });

  it('capitaliza nomes e usa "Visitante" quando vazio', () => {
    expect(capitalizeName('ana')).toBe('Ana');
    expect(capitalizeName('')).toBe('Visitante');
  });

  it('extrai código OTP de 6 dígitos com ou sem prefixo', () => {
    expect(extractOtpDigits('OTP-123456')).toBe('123456');
    expect(extractOtpDigits('OTP 123456')).toBe('123456');
    expect(extractOtpDigits('12345')).toBeNull();
    expect(extractOtpDigits('12a456')).toBeNull();
  });

  it('reconhece prefixo de dígitos puros de 1 a 6', () => {
    expect(isPureDigitPrefix('12')).toBe(true);
    expect(isPureDigitPrefix('1234567')).toBe(false);
    expect(isPureDigitPrefix('1a')).toBe(false);
  });

  it('valida identificador: e-mail exige formato, o resto exige 2 caracteres', () => {
    expect(isIdentifierValid('ana@example.com')).toBe(true);
    expect(isIdentifierValid('ana@')).toBe(false);
    expect(isIdentifierValid('a')).toBe(false);
    expect(isIdentifierValid('ana')).toBe(true);
  });

  it('monta usuário externo a partir do identificador', () => {
    expect(findUserByIdentifier('ana.silva@example.com')).toEqual({
      id: 'EXT', email: 'ana.silva@example.com', name: 'Ana silva', role: 'membro',
    });
    expect(findUserByIdentifier('x')).toBeNull();
  });
});

describe('authReducer', () => {
  it('começa sem modo OTP, sem convite e com identidade padrão', () => {
    expect(initialAuthState.isCodeSlotsMode).toBe(false);
    expect(initialAuthState.activeOtpInvite).toBeNull();
    expect(initialAuthState.currentIdentityKey).toBe('idle');
  });

  it('ativa modo OTP com status', () => {
    const s = authReducer(initialAuthState, { type: 'CODE_SLOTS_MODE', active: true, status: 'success' });
    expect(s.isCodeSlotsMode).toBe(true);
    expect(s.codeSlotsStatus).toBe('success');
    expect(initialAuthState.isCodeSlotsMode).toBe(false);
  });

  it('registra convite e reseta a identidade', () => {
    let s = authReducer(initialAuthState, { type: 'OTP_INVITE', invite: { team: 'Juice', role: 'membro', resume: true } });
    expect(s.activeOtpInvite.resume).toBe(true);
    s = authReducer(s, { type: 'RESET_IDENTITY' });
    expect(s.activeOtpInvite).toBeNull();
    expect(s.currentIdentityKey).toBe('idle');
  });

  it('marca erro e senha tocada sem mutar o estado anterior', () => {
    const next = authReducer(initialAuthState, { type: 'ERROR_FLAG', field: 'emailErrorActive', active: true });
    expect(next.emailErrorActive).toBe(true);
    expect(initialAuthState.emailErrorActive).toBe(false);
    expect(authReducer(next, { type: 'PASSWORD_TOUCHED' }).passwordTouched).toBe(true);
  });
});
