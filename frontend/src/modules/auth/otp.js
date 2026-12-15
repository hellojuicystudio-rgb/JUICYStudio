import { juicyAuth } from '../../lib/api.js';
import { enterCodeSlotsMode } from './code-slots.js';
import { PASS_CREATE_TEXT, PASS_IDLE_TEXT, PASS_RESUME_TEXT } from './constants.js';
import { brandStage, otpEmailExpand, otpEmailInput, passwordHintText, passwordInput, submitBtnText } from './dom.js';
import { clearInputError, swapHintText } from './hints.js';
import { rotateIdentityBanner } from './identity.js';
import { state } from './state.js';

export function setOtpRegistrationMode(invite) {
  const wasActive = !!state.activeOtpInvite;
  state.activeOtpInvite = invite || null;
  if (state.activeOtpInvite) {
    otpEmailExpand.classList.add('otp-open');
    const passWrap = document.getElementById('passwordWrap');
    passWrap.classList.remove('is-liquid-split');
    void passWrap.offsetWidth;
    passWrap.classList.add('is-liquid-split');
    brandStage.classList.add('is-otp-mode');
    submitBtnText.textContent = invite?.resume ? 'Retomar cadastro' : 'Concluir cadastro';
    if (!state.passErrorActive && passwordInput.value.length === 0) {
      swapHintText(passwordHintText, invite?.resume ? PASS_RESUME_TEXT : PASS_CREATE_TEXT, false);
    }
  } else if (wasActive) {
    otpEmailExpand.classList.remove('otp-open');
    brandStage.classList.remove('is-otp-mode');
    submitBtnText.textContent = 'Entrar';
    otpEmailInput.value = '';
    clearInputError('otpEmail');
    if (!state.passErrorActive && passwordInput.value.length === 0) {
      swapHintText(passwordHintText, PASS_IDLE_TEXT, false);
    }
  }
}

export async function verifyOtpCodeAndAnimate(code) {
  try {
    const d = await juicyAuth('/api/auth/identify', { identifier: code });
    if (d.mode !== 'otp_register') throw Error('OTP_INVALID_OR_EXPIRED');
    setOtpRegistrationMode({ team: d.team, role: d.role, resume: Boolean(d.resume) });
    enterCodeSlotsMode(code, 'success');
    rotateIdentityBanner(
      'otp:' + d.team + (d.resume ? ':resume' : ':new'),
      '<span>' + (d.resume ? 'Retomar cadastro da' : 'Novo membro da') + '</span><span class="font-medium text-[#BED2C3]">' + d.team + '</span>'
    );
    return true;
  } catch {
    setOtpRegistrationMode(null);
    enterCodeSlotsMode(code, 'error');
    rotateIdentityBanner('otp:error', '<span class="text-[#E58A8A]">Código inválido ou expirado</span>');
    return false;
  }
}
