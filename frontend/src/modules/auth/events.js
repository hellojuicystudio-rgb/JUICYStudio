import { exitCodeSlotsMode, previewOtpSlots, renderCodeSlots } from './code-slots.js';
import { DEFAULT_IDENTITY_KEY } from './constants.js';
import { codeSlotsRow, emailDot, emailInput, emailWrap, otpEmailInput, otpEmailWrap, otpHiddenInput, passwordInput, passwordWrap } from './dom.js';
import { extractOtpDigits, isPureDigitPrefix } from './helpers.js';
import { clearInputError, showInputError, syncHintVisibility, triggerInputAnimation } from './hints.js';
import { identifyUserOnJump, rotateIdentityBanner, validatePasswordAuto } from './identity.js';
import { setOtpRegistrationMode, verifyOtpCodeAndAnimate } from './otp.js';
import { state } from './state.js';

export function initAuthEvents() {
  emailInput.addEventListener('focus', () => clearInputError('email'));
  emailInput.addEventListener('input', () => {
    clearInputError('email');
    syncHintVisibility();
    triggerInputAnimation(emailWrap, emailDot);
    const val = emailInput.value.trim();
    if (!val) {
      setOtpRegistrationMode(null);
      rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
    } else {
      // Prévia: a partir de 4 dígitos a pílula começa a se dividir em gotas (sem chamar o servidor)
      const digitsOnly = val.replace(/\D/g, '');
      if (isPureDigitPrefix(val) && digitsOnly.length >= 4) {
        previewOtpSlots(digitsOnly);
      } else if (state.isCodeSlotsMode) {
        exitCodeSlotsMode();
        setOtpRegistrationMode(null);
      }
      // 6 dígitos: a verificação acontece uma única vez, no fluxo do campo OTP abaixo
      if (extractOtpDigits(val)) {
        otpHiddenInput.value = digitsOnly.slice(0, 6);
        otpHiddenInput.dispatchEvent(new Event('input'));
      }
    }
  });
  emailInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      identifyUserOnJump();
      if (state.activeOtpInvite && !otpEmailInput.value) {
        otpEmailInput.focus();
      } else if (!passwordInput.value) {
        passwordInput.focus();
      }
    }
  });
  emailInput.addEventListener('blur', () => {
    if (!state.isCodeSlotsMode) identifyUserOnJump();
  });
  otpEmailInput.addEventListener('focus', () => clearInputError('otpEmail'));
  otpEmailInput.addEventListener('input', () => {
    clearInputError('otpEmail');
    syncHintVisibility();
    triggerInputAnimation(otpEmailWrap, null);
  });
  otpEmailInput.addEventListener('blur', () => {
    if (!state.activeOtpInvite) return;
    const val = otpEmailInput.value.trim();
    if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      showInputError('otpEmail', ['E-mail inválido', 'Verifique o @ do novo acesso']);
    }
  });
  passwordInput.addEventListener('focus', () => {
    state.passwordTouched = true;
    clearInputError('password');
    identifyUserOnJump();
  });
  passwordInput.addEventListener('input', () => {
    state.passwordTouched = true;
    clearInputError('password');
    syncHintVisibility();
    triggerInputAnimation(passwordWrap, null);
  });
  passwordInput.addEventListener('blur', () => {
    validatePasswordAuto();
  });
  codeSlotsRow.addEventListener('click', () => {
    otpHiddenInput.focus();
  });
  otpHiddenInput.addEventListener('focus', () => {
    renderCodeSlots(otpHiddenInput.value, state.codeSlotsStatus === 'success' ? 'success' : 'idle', true);
  });
  otpHiddenInput.addEventListener('blur', () => {
    renderCodeSlots(otpHiddenInput.value, state.codeSlotsStatus, false);
  });
  otpHiddenInput.addEventListener('input', () => {
    // Mantém letras digitadas (teclado normal); só dígitos puros seguem no modo código
    const raw = otpHiddenInput.value.slice(0, 32);
    otpHiddenInput.value = raw;
    emailInput.value = raw;
    if (!isPureDigitPrefix(raw)) {
      exitCodeSlotsMode();
      setOtpRegistrationMode(null);
      rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
      emailInput.focus();
      return;
    }
    const digits = raw;
    if (digits.length === 0) {
      exitCodeSlotsMode();
      setOtpRegistrationMode(null);
      rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
      emailInput.focus();
      return;
    }
    if (digits.length < 6) {
      setOtpRegistrationMode(null);
      rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
      renderCodeSlots(digits, 'idle', true);
      return;
    }
    if (digits.length === 6) {
      if (state.otpCheckInFlight === digits) return;
      state.otpCheckInFlight = digits;
      verifyOtpCodeAndAnimate(digits).then((ok) => {
        state.otpCheckInFlight = null;
        if (ok) setTimeout(() => otpEmailInput.focus(), 420);
      });
    }
  });
  document.getElementById('togglePasswordBtn').addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
  });
}
