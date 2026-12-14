import { exitCodeSlotsMode } from './code-slots.js';
import { DEFAULT_IDENTITY_KEY } from './constants.js';
import { emailInput, identityLine, otpHiddenInput, passwordInput } from './dom.js';
import { extractOtpDigits, findUserByIdentifier, isIdentifierValid } from './helpers.js';
import { showInputError } from './hints.js';
import { setOtpRegistrationMode, verifyOtpCodeAndAnimate } from './otp.js';
import { state } from './state.js';

export function rotateIdentityBanner(key, htmlContent) {
  if (state.currentIdentityKey === key) return;
  state.currentIdentityKey = key;
  identityLine.classList.remove('identity-active');
  identityLine.classList.add('identity-exit');
  setTimeout(() => {
    identityLine.innerHTML = htmlContent;
    identityLine.classList.remove('identity-exit');
    identityLine.classList.add('identity-enter');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        identityLine.classList.remove('identity-enter');
        identityLine.classList.add('identity-active');
      });
    });
  }, 200);
}

export function identifyUserOnJump() {
  const raw = state.isCodeSlotsMode ? otpHiddenInput.value.trim() : emailInput.value.trim();
  if (!raw) {
    exitCodeSlotsMode();
    setOtpRegistrationMode(null);
    rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
    return;
  }
  const otpCode = extractOtpDigits(raw);
  if (otpCode) {
    verifyOtpCodeAndAnimate(otpCode);
    return;
  }
  exitCodeSlotsMode();
  setOtpRegistrationMode(null);
  if (!isIdentifierValid(raw)) {
    rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
    showInputError('email', ['Acesso inválido', 'Verifique e-mail, nome ou ID']);
    return;
  }
  const user = findUserByIdentifier(raw);
  if (user) {
    const key = `${user.role}:${user.name}`;
    rotateIdentityBanner(
      key,
      `<span>Entrar como</span><span class="font-medium text-[#BED2C3]">${user.role}</span><span class="text-[#6B706B]">·</span><span class="text-[#E6EAE3]">${user.name}</span>`
    );
  }
}

export function validatePasswordAuto() {
  if (!state.passwordTouched) return true;
  const pass = passwordInput.value;
  if (!pass) {
    showInputError('password', ['Falta sua senha', 'Digite sua senha']);
    return false;
  }
  return true;
}
