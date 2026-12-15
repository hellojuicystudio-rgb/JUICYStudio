import { describe, it, expect, vi } from 'vitest';
import { verifyOtpInvite, otpModeView, inviteBanner, OTP_ERROR_BANNER } from '../src/auth/otpFlow.js';

describe('verifyOtpInvite', () => {
  it('devolve o convite quando o modo é otp_register', async () => {
    const api = { identify: vi.fn(async () => ({ mode: 'otp_register', team: 'Juice', role: 'membro', resume: true })) };
    await expect(verifyOtpInvite('123456', api)).resolves.toEqual({ team: 'Juice', role: 'membro', resume: true });
    expect(api.identify).toHaveBeenCalledWith('123456');
  });

  it('recusa quando o modo não é convite', async () => {
    const api = { identify: async () => ({ mode: 'login' }) };
    await expect(verifyOtpInvite('123456', api)).rejects.toThrow('OTP_INVALID_OR_EXPIRED');
  });
});

describe('otpModeView', () => {
  it('sem convite: modo normal', () => {
    expect(otpModeView(null)).toEqual({ active: false, submitLabel: 'Entrar', passwordHint: 'Digite sua senha' });
  });

  it('convite novo e retomada têm textos diferentes', () => {
    expect(otpModeView({ team: 'J', resume: false }).submitLabel).toBe('Concluir cadastro');
    expect(otpModeView({ team: 'J', resume: true }).submitLabel).toBe('Retomar cadastro');
    expect(otpModeView({ team: 'J', resume: true }).passwordHint).toContain('retomar');
  });
});

describe('inviteBanner', () => {
  it('monta dados, sem HTML, para a equipe vinda do servidor', () => {
    const malicious = { team: '<img src=x onerror=alert(1)>', resume: false };
    const banner = inviteBanner(malicious);
    expect(banner.team).toBe('<img src=x onerror=alert(1)>');
    expect(banner.prefix).toBe('Novo membro da');
    expect(banner).not.toHaveProperty('html');
  });

  it('sem convite não há banner, e o erro tem chave própria', () => {
    expect(inviteBanner(null)).toBeNull();
    expect(OTP_ERROR_BANNER.key).toBe('otp:error');
  });
});
