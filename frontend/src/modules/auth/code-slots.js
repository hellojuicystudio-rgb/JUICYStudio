import { codeSlotsLayer, emailWrap, otpHiddenInput, slotDivs } from './dom.js';
import { state } from './state.js';

export function renderCodeSlots(codeStr, status = 'idle', focusActive = false) {
  state.codeSlotsStatus = status;
  codeSlotsLayer.classList.toggle('is-otp-success', status === 'success');
  codeSlotsLayer.classList.toggle('is-otp-error', status === 'error');
  const digits = (codeStr || '').replace(/\D/g, '').slice(0, 6);
  const activeIdx = Math.min(digits.length, 5);
  const gooeyDrops = document.querySelectorAll('#codeSlotsRow .gooey-drop');
  slotDivs.forEach((slotEl, i) => {
    const dropEl = gooeyDrops[i];
    const coalesceX = `${(2.5 - i) * 10}px`;
    let tx = '0px';
    let sc = '1';
    slotEl.classList.toggle('slot-success', status === 'success');
    slotEl.classList.toggle('slot-error', status === 'error');
    slotEl.classList.remove('is-focused');
    if (dropEl) dropEl.classList.remove('is-focused');
    if (focusActive && status !== 'success') {
      if (i === activeIdx) {
        sc = '1.07';
        slotEl.classList.add('is-focused');
        if (dropEl) dropEl.classList.add('is-focused');
      } else {
        tx = i < activeIdx ? '-4px' : '4px';
      }
    }
    slotEl.style.setProperty('--coalesce-x', coalesceX);
    slotEl.style.setProperty('--tx', tx);
    slotEl.style.setProperty('--sc', sc);
    if (dropEl) {
      dropEl.style.setProperty('--coalesce-x', coalesceX);
      dropEl.style.setProperty('--tx', tx);
      dropEl.style.setProperty('--sc', sc);
    }
    const ch = digits[i];
    if (ch) {
      if (!slotEl.dataset.char || slotEl.dataset.char !== ch) {
        slotEl.dataset.char = ch;
        slotEl.innerHTML = `<span class="code-slot-digit">${ch}</span>`;
      }
    } else {
      delete slotEl.dataset.char;
      if (focusActive && i === digits.length) {
        slotEl.innerHTML = `<span class="code-slot-caret"></span>`;
      } else {
        slotEl.innerHTML = '';
      }
    }
  });
}

export function enterCodeSlotsMode(initialCode, status = 'idle') {
  const wasSlots = state.isCodeSlotsMode;
  state.isCodeSlotsMode = true;
  emailWrap.classList.remove('layer-visible');
  emailWrap.classList.add('layer-hidden');
  if (!wasSlots) {
    codeSlotsLayer.classList.add('liquid-coalesce');
  }
  codeSlotsLayer.classList.remove('layer-hidden');
  codeSlotsLayer.classList.add('layer-visible');
  otpHiddenInput.value = initialCode;
  renderCodeSlots(initialCode, status, document.activeElement === otpHiddenInput);
  if (!wasSlots) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        codeSlotsLayer.classList.remove('liquid-coalesce');
      });
    });
  }
  window.dispatchEvent(new Event('resize'));
}

export function exitCodeSlotsMode() {
  if (!state.isCodeSlotsMode) return;
  state.isCodeSlotsMode = false;
  state.codeSlotsStatus = 'idle';
  codeSlotsLayer.classList.remove('layer-visible');
  codeSlotsLayer.classList.add('layer-hidden');
  emailWrap.classList.remove('layer-hidden');
  emailWrap.classList.add('layer-visible');
  otpHiddenInput.value = '';
  renderCodeSlots('', 'idle', false);
}

// Prévia visual com 3+ dígitos: as gotas começam a se separar, sem validar no servidor
export function previewOtpSlots(digits) {
  if (!state.isCodeSlotsMode) {
    enterCodeSlotsMode(digits, 'idle');
    return;
  }
  renderCodeSlots(digits, 'idle', true);
}
