import { createIcons, Eye } from 'lucide';
import { exitCodeSlotsMode } from '../auth/code-slots.js';
import { DEFAULT_IDENTITY_KEY } from '../auth/constants.js';
import { authCardWrap, brandStage, brandWordmark, emailInput, otpEmailInput, passwordInput, welcomeStage, welcomeUserName } from '../auth/dom.js';
import { clearInputError, syncHintVisibility } from '../auth/hints.js';
import { rotateIdentityBanner } from '../auth/identity.js';
import { setOtpRegistrationMode } from '../auth/otp.js';
import { state } from '../auth/state.js';

export function clearAllTimers() {
  state.activeTimers.forEach((t) => clearTimeout(t));
  state.activeTimers = [];
}

export function setBrandState(stateClass) {
  brandStage.classList.remove('brand-state-pre', 'brand-state-center', 'brand-state-auth', 'brand-state-exit');
  brandStage.classList.add(stateClass);
}

export function triggerRollingText() {
  brandWordmark.classList.remove('is-rolling');
  void brandWordmark.offsetWidth;
  brandWordmark.classList.add('is-rolling');
}

export function startInitialSequence() {
  clearAllTimers();
  clearInputError('email');
  clearInputError('otpEmail');
  clearInputError('password');
  emailInput.value = '';
  otpEmailInput.value = '';
  passwordInput.value = '';
  state.passwordTouched = false;
  exitCodeSlotsMode();
  setOtpRegistrationMode(null);
  rotateIdentityBanner(DEFAULT_IDENTITY_KEY, 'Identifique seu acesso');
  welcomeStage.classList.remove('welcome-visible');
  welcomeStage.classList.add('welcome-hidden');
  authCardWrap.classList.remove('auth-visible', 'auth-exiting');
  authCardWrap.classList.add('auth-hidden');
  setBrandState('brand-state-pre');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      setBrandState('brand-state-center');
      triggerRollingText();
    });
  });
  state.activeTimers.push(setTimeout(() => {
    enterAuthStage();
  }, 1750));
}

export function enterAuthStage() {
  clearAllTimers();
  welcomeStage.classList.remove('welcome-visible');
  welcomeStage.classList.add('welcome-hidden');
  setBrandState('brand-state-auth');
  authCardWrap.classList.remove('auth-exiting', 'auth-hidden');
  authCardWrap.classList.add('auth-visible');
  syncHintVisibility();
  createIcons({ icons: { Eye } });
}

export function runPostLoginSequence(user) {
  clearAllTimers();
  authCardWrap.classList.remove('auth-visible');
  authCardWrap.classList.add('auth-exiting');
  state.activeTimers.push(setTimeout(() => {
    brandStage.classList.remove('is-otp-mode');
    setOtpRegistrationMode(null);
    exitCodeSlotsMode();
    setBrandState('brand-state-center');
    triggerRollingText();
  }, 540));
  state.activeTimers.push(setTimeout(() => setBrandState('brand-state-exit'), 1850));
  state.activeTimers.push(setTimeout(() => {
    welcomeUserName.textContent = user.name || 'JUICYStudio';
    welcomeStage.classList.remove('welcome-hidden');
    welcomeStage.classList.add('welcome-visible');
  }, 2400));
  state.activeTimers.push(setTimeout(() => window.dispatchEvent(new CustomEvent('juicy:authenticated')), 3300));
}
