import { messageFor } from './messages.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Decide e executa o envio da tela de autenticação. Sem DOM: a API é injetada.
// Lança Error com o código do erro (ex.: 'PASSWORD_TOO_WEAK'), igual ao fluxo legado.
export async function submitAuth({ isCodeSlotsMode, activeOtpInvite, rawInput, password, otpEmail, api }) {
  const raw = (rawInput || '').trim();
  if (!raw) throw Object.assign(new Error('MISSING_ACCESS'), { field: 'email' });
  if (!password) throw Object.assign(new Error('MISSING_PASSWORD'), { field: 'password' });

  const useOtp = Boolean(activeOtpInvite) || /^\d{6}$/.test(raw);
  let result;
  if (useOtp) {
    const code = raw.replace(/\D/g, '');
    if (code.length !== 6) throw new Error('OTP_INVALID_OR_EXPIRED');
    if (password.length < 12) throw new Error('PASSWORD_TOO_WEAK');
    const email = (otpEmail || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Error('INVALID_EMAIL');
    result = await api.registerOtp({ code, email, password });
  } else {
    await api.identify(raw);
    result = await api.login({ identifier: raw, password });
  }

  if (!result?.session?.access_token || !result?.user) throw new Error('SESSION_CREATION_FAILED');
  return { session: result.session, user: result.user };
}

// Onde mostrar o erro, como no fluxo legado.
export function errorTargetFor(err, { activeOtpInvite }) {
  if (err.field) return { field: err.field, message: messageFor(err.message) };
  const targets = [{ field: activeOtpInvite ? 'otpEmail' : 'email', message: messageFor(err.message) }];
  if (activeOtpInvite && err.message === 'PASSWORD_TOO_WEAK') {
    targets.push({ field: 'password', message: messageFor(err.message) });
  }
  return targets;
}
