import { describe, it, expect, vi } from 'vitest';
import { submitAuth, errorTargetFor } from '../src/auth/submitFlow.js';
import { messageFor } from '../src/auth/messages.js';

const goodSession = { session: { access_token: 'T' }, user: { name: 'Ana', email: 'ana@example.com' } };
const makeApi = (over = {}) => ({
  identify: vi.fn(async () => ({})),
  login: vi.fn(async () => goodSession),
  registerOtp: vi.fn(async () => goodSession),
  ...over,
});

describe('submitAuth: login', () => {
  it('identifica e depois faz login com identificador e senha', async () => {
    const api = makeApi();
    const r = await submitAuth({ isCodeSlotsMode: false, activeOtpInvite: null, rawInput: ' ana ', password: 'senha-com-12-chars', otpEmail: '', api });
    expect(api.identify).toHaveBeenCalledWith('ana');
    expect(api.login).toHaveBeenCalledWith({ identifier: 'ana', password: 'senha-com-12-chars' });
    expect(r.user.name).toBe('Ana');
  });

  it('exige identificador e senha antes de chamar a API', async () => {
    const api = makeApi();
    await expect(submitAuth({ rawInput: '  ', password: 'x', api })).rejects.toMatchObject({ message: 'MISSING_ACCESS', field: 'email' });
    await expect(submitAuth({ rawInput: 'ana', password: '', api })).rejects.toMatchObject({ message: 'MISSING_PASSWORD', field: 'password' });
    expect(api.identify).not.toHaveBeenCalled();
  });

  it('falha quando a sessão não vem completa', async () => {
    const api = makeApi({ login: vi.fn(async () => ({ session: {}, user: {} })) });
    await expect(submitAuth({ rawInput: 'ana', password: 'senha-com-12-chars', api })).rejects.toThrow('SESSION_CREATION_FAILED');
  });
});

describe('submitAuth: convite OTP', () => {
  const base = { isCodeSlotsMode: true, activeOtpInvite: { team: 'Juice' }, password: 'senha-com-12-chars', otpEmail: '  ana@example.com  ' };

  it('registra com código, e-mail normalizado e senha', async () => {
    const api = makeApi();
    await submitAuth({ ...base, rawInput: '123456', api });
    expect(api.registerOtp).toHaveBeenCalledWith({ code: '123456', email: 'ana@example.com', password: 'senha-com-12-chars' });
    expect(api.login).not.toHaveBeenCalled();
  });

  it('recusa senha curta e e-mail inválido antes da API', async () => {
    const api = makeApi();
    await expect(submitAuth({ ...base, rawInput: '123456', password: 'curta', api })).rejects.toThrow('PASSWORD_TOO_WEAK');
    await expect(submitAuth({ ...base, rawInput: '123456', otpEmail: 'nao-e-email', api })).rejects.toThrow('INVALID_EMAIL');
    expect(api.registerOtp).not.toHaveBeenCalled();
  });
});

describe('mensagens de erro', () => {
  it('usa mensagem genérica para código desconhecido', () => {
    expect(messageFor('QUALQUER_COISA')).toEqual(['Não foi possível entrar', 'Tente novamente em instantes']);
  });

  it('mostra erro de senha também no campo de senha quando há convite', () => {
    const targets = errorTargetFor(new Error('PASSWORD_TOO_WEAK'), { activeOtpInvite: { team: 'Juice' } });
    expect(targets.map((t) => t.field)).toEqual(['otpEmail', 'password']);
  });

  it('erro de identificador vai só para o campo de e-mail', () => {
    const targets = errorTargetFor(new Error('IDENTIFIER_NOT_FOUND'), { activeOtpInvite: null });
    expect(targets).toEqual([{ field: 'email', message: messageFor('IDENTIFIER_NOT_FOUND') }]);
  });
});
