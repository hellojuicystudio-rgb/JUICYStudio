export function initButtonLiquid() {
  // Liquid Fill no botão principal (acompanha ponto do cursor/toque)
  const submitBtnEl = document.getElementById('submitBtn');
  function updateBtnLiquidOrigin(e) {
    const rect = submitBtnEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    submitBtnEl.style.setProperty('--lx', `${Math.max(0, Math.min(100, x)).toFixed(1)}%`);
    submitBtnEl.style.setProperty('--ly', `${Math.max(0, Math.min(100, y)).toFixed(1)}%`);
  }
  submitBtnEl.addEventListener('pointerenter', (e) => {
    updateBtnLiquidOrigin(e);
    submitBtnEl.classList.add('is-liquid-filled');
  });
  submitBtnEl.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') updateBtnLiquidOrigin(e);
  }, { passive: true });
  submitBtnEl.addEventListener('pointerleave', (e) => {
    updateBtnLiquidOrigin(e);
    submitBtnEl.classList.remove('is-liquid-filled', 'is-liquid-pressed');
  });
  submitBtnEl.addEventListener('pointerdown', (e) => {
    updateBtnLiquidOrigin(e);
    submitBtnEl.classList.add('is-liquid-filled', 'is-liquid-pressed');
  });
  window.addEventListener('pointerup', () => {
    submitBtnEl.classList.remove('is-liquid-pressed');
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      setTimeout(() => submitBtnEl.classList.remove('is-liquid-filled'), 420);
    }
  });
}
