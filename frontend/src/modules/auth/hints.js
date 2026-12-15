import { EMAIL_IDLE_TEXT, OTP_EMAIL_IDLE_TEXT, PASS_CREATE_TEXT, PASS_IDLE_TEXT, PASS_RESUME_TEXT } from './constants.js';
import { emailHintOverlay, emailHintText, emailInput, emailWrap, otpEmailHintOverlay, otpEmailHintText, otpEmailInput, otpEmailWrap, passwordHintOverlay, passwordHintText, passwordInput, passwordWrap } from './dom.js';
import { state } from './state.js';

export function triggerInputAnimation(wrapEl, dotEl) {
  wrapEl.classList.remove('is-typing');
  void wrapEl.offsetWidth;
  wrapEl.classList.add('is-typing');
  if (dotEl) {
    dotEl.classList.remove('pop');
    void dotEl.offsetWidth;
    dotEl.classList.add('pop');
  }
}

export function swapHintText(el, newText, isError) {
  el.classList.remove('hint-active');
  el.classList.add('hint-exit');
  // Troca com efeito de mola (spring) suave
  setTimeout(() => {
    el.textContent = newText;
    el.classList.toggle('is-error-text', !!isError);
    el.classList.remove('hint-exit');
    el.classList.add('hint-enter');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.classList.remove('hint-enter');
        el.classList.add('hint-active');
      });
    });
  }, 170);
}

export function syncHintVisibility() {
  emailHintOverlay.style.opacity = (emailInput.value.length > 0 && !state.emailErrorActive) ? '0' : '1';
  otpEmailHintOverlay.style.opacity = (otpEmailInput.value.length > 0 && !state.otpEmailErrorActive) ? '0' : '1';
  passwordHintOverlay.style.opacity = (passwordInput.value.length > 0 && !state.passErrorActive) ? '0' : '1';
}

export function showInputError(which, messages) {
  const list = Array.isArray(messages) ? messages : [messages];
  const map = {
    email: {
      input: emailInput,
      wrap: emailWrap,
      hint: emailHintText,
      setActive: (v) => { state.emailErrorActive = v; },
      isActive: () => state.emailErrorActive,
      getInt: () => state.emailErrorInterval,
      setInt: (v) => { state.emailErrorInterval = v; }
    },
    otpEmail: {
      input: otpEmailInput,
      wrap: otpEmailWrap,
      hint: otpEmailHintText,
      setActive: (v) => { state.otpEmailErrorActive = v; },
      isActive: () => state.otpEmailErrorActive,
      getInt: () => state.otpEmailErrorInterval,
      setInt: (v) => { state.otpEmailErrorInterval = v; }
    },
    password: {
      input: passwordInput,
      wrap: passwordWrap,
      hint: passwordHintText,
      setActive: (v) => { state.passErrorActive = v; },
      isActive: () => state.passErrorActive,
      getInt: () => state.passErrorInterval,
      setInt: (v) => { state.passErrorInterval = v; }
    }
  };
  const cfg = map[which];
  if (!cfg) return;
  if (cfg.getInt()) clearInterval(cfg.getInt());
  cfg.setActive(true);
  cfg.input.value = '';
  cfg.input.classList.add('has-error');
  cfg.wrap.classList.remove('is-error');
  void cfg.wrap.offsetWidth;
  cfg.wrap.classList.add('is-error');
  let idx = 0;
  let ticks = 0;
  swapHintText(cfg.hint, list[0], true);
  if (list.length > 1) {
    // Gira por um tempo limitado (até ~2 voltas) e para sozinha no último texto
    const MAX_TICKS = list.length * 2;
    cfg.setInt(setInterval(() => {
      if (!cfg.isActive()) return;
      ticks++;
      if (ticks >= MAX_TICKS) {
        clearInterval(cfg.getInt());
        cfg.setInt(null);
        return;
      }
      idx = (idx + 1) % list.length;
      swapHintText(cfg.hint, list[idx], true);
    }, 3200));
  }
  syncHintVisibility();
}

export function clearInputError(which) {
  if (which === 'email' && state.emailErrorActive) {
    if (state.emailErrorInterval) { clearInterval(state.emailErrorInterval); state.emailErrorInterval = null; }
    state.emailErrorActive = false;
    emailInput.classList.remove('has-error');
    emailWrap.classList.remove('is-error');
    swapHintText(emailHintText, EMAIL_IDLE_TEXT, false);
    syncHintVisibility();
  }
  if (which === 'otpEmail' && state.otpEmailErrorActive) {
    if (state.otpEmailErrorInterval) { clearInterval(state.otpEmailErrorInterval); state.otpEmailErrorInterval = null; }
    state.otpEmailErrorActive = false;
    otpEmailInput.classList.remove('has-error');
    otpEmailWrap.classList.remove('is-error');
    swapHintText(otpEmailHintText, OTP_EMAIL_IDLE_TEXT, false);
    syncHintVisibility();
  }
  if (which === 'password' && state.passErrorActive) {
    if (state.passErrorInterval) { clearInterval(state.passErrorInterval); state.passErrorInterval = null; }
    state.passErrorActive = false;
    passwordInput.classList.remove('has-error');
    passwordWrap.classList.remove('is-error');
    swapHintText(passwordHintText, state.activeOtpInvite ? (state.activeOtpInvite.resume ? PASS_RESUME_TEXT : PASS_CREATE_TEXT) : PASS_IDLE_TEXT, false);
    syncHintVisibility();
  }
}
