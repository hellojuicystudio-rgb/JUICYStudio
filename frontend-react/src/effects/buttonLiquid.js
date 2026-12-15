// Efeito líquido do botão principal. Recebe o elemento via ref e devolve a limpeza.
export function initButtonLiquid(btn) {
  if (!btn) return () => {};
  const setOrigin = (e) => {
    const rect = btn.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    btn.style.setProperty('--lx', `${Math.max(0, Math.min(100, x)).toFixed(1)}%`);
    btn.style.setProperty('--ly', `${Math.max(0, Math.min(100, y)).toFixed(1)}%`);
  };
  const onEnter = (e) => { setOrigin(e); btn.classList.add('is-liquid-filled'); };
  const onMove = (e) => { if (e.pointerType === 'mouse') setOrigin(e); };
  const onLeave = (e) => { setOrigin(e); btn.classList.remove('is-liquid-filled', 'is-liquid-pressed'); };
  const onDown = (e) => { setOrigin(e); btn.classList.add('is-liquid-filled', 'is-liquid-pressed'); };
  let relTimer = null;
  const onUp = () => {
    btn.classList.remove('is-liquid-pressed');
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      relTimer = setTimeout(() => btn.classList.remove('is-liquid-filled'), 420);
    }
  };
  btn.addEventListener('pointerenter', onEnter);
  btn.addEventListener('pointermove', onMove, { passive: true });
  btn.addEventListener('pointerleave', onLeave);
  btn.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  return () => {
    btn.removeEventListener('pointerenter', onEnter);
    btn.removeEventListener('pointermove', onMove);
    btn.removeEventListener('pointerleave', onLeave);
    btn.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    if (relTimer) clearTimeout(relTimer);
  };
}
