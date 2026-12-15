import { juicyAuth } from '../../lib/api.js';
import { saveSession } from '../../lib/session.js';
import { AUTH_ERROR_MESSAGES } from './constants.js';
import { emailInput, otpEmailInput, otpHiddenInput, passwordInput } from './dom.js';
import { showInputError } from './hints.js';
import { state } from './state.js';
import { runPostLoginSequence } from '../loading/index.js';

export function initAuthSubmit() {
  document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = (state.isCodeSlotsMode ? otpHiddenInput.value : emailInput.value).trim();
    const pass = passwordInput.value;
    const btn = document.getElementById('submitBtn');
    if (!raw) {
      showInputError('email', ['Falta seu acesso', 'Digite e-mail, nome, ID ou código']);
      return;
    }
    if (!pass) {
      showInputError('password', ['Falta sua senha', 'Digite sua senha']);
      return;
    }
    btn.disabled = true;
    try {
      let result;
      if (state.activeOtpInvite || /^\d{6}$/.test(raw)) {
        const code = raw.replace(/\D/g, '');
        if (code.length !== 6) throw Error('OTP_INVALID_OR_EXPIRED');
        if (pass.length < 12) throw Error('PASSWORD_TOO_WEAK');
        const email = otpEmailInput.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('INVALID_EMAIL');
        result = await juicyAuth('/api/auth/register-otp', { code, email, password: pass });
      } else {
        await juicyAuth('/api/auth/identify', { identifier: raw });
        result = await juicyAuth('/api/auth/login', { identifier: raw, password: pass });
      }
      if (!result.session?.access_token || !result.user) throw Error('SESSION_CREATION_FAILED');
      saveSession(result.session, result.user);
      runPostLoginSequence({ name: result.user.name || result.user.email || 'JUICYStudio' });
    } catch (err) {
      const m = AUTH_ERROR_MESSAGES[err.message] || ['Não foi possível entrar', 'Tente novamente em instantes'];
      showInputError(state.activeOtpInvite ? 'otpEmail' : 'email', m);
      if (state.activeOtpInvite && err.message === 'PASSWORD_TOO_WEAK') showInputError('password', m);
    } finally {
      btn.disabled = false;
    }
  });
}
