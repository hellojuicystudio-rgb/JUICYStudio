// ASCII 2D wave physics: fila por frame + zero reflow (extraído do index.html original).
export function initAsciiWavePhysics() {
  const bgCanvas = document.getElementById('asciiRippleCanvas');
  const bgCtx = bgCanvas.getContext('2d', { alpha: true });
  const btnEl = document.getElementById('submitBtn');
  const btnCanvas = document.getElementById('btnAsciiCanvas');
  const btnCtx = btnCanvas.getContext('2d', { alpha: true });
  const slotsRowEl = document.getElementById('codeSlotsRow');
  const slotsCanvas = document.getElementById('slotsAsciiCanvas');
  const slotsCtx = slotsCanvas.getContext('2d', { alpha: true });
  const slotEls = Array.from(document.querySelectorAll('#codeSlotsRow .code-slot'));
  const CHARSET = " .'`^\",:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const ALL_COLORS = ['#354B60', '#7394AC', '#B8D0DE', '#F0F5F7', '#354B60', '#1B2836', '#101820', '#100C08'];
  const FIXED_DT = 1000 / 60;
  const STIFFNESS = 0.56;
  let cell = 11;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let cols = 0;
  let rows = 0;
  let diagCells = 100;
  let damping = 0.986;
  let uPrev = new Float32Array(0);
  let uCurr = new Float32Array(0);
  let uNext = new Float32Array(0);
  let noiseGrid = new Float32Array(0);
  // Atlas offscreen pré-renderizado
  const atlasCanvas = document.createElement('canvas');
  const atlasCtx = atlasCanvas.getContext('2d');
  let atlasTileSize = 12;
  // Cache dos rects (botão Entrar + 6 CodeSlots) para zero reflow por frame
  let cachedBtnRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  let cachedSlotsRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  let cachedSlotBoxes = [];
  let frameCounter = 0;
  // Camadas ASCII dos inputs (mesmo efeito do botão Entrar)
  const inputLayers = Array.from(document.querySelectorAll('.pill-input-wrap')).map((wrap) => {
    const canvas = wrap.querySelector('.input-ascii-canvas');
    return canvas ? { wrap, canvas, ctx: canvas.getContext('2d', { alpha: true }), rect: null } : null;
  }).filter(Boolean);
  let rafId = null;
  let lastTime = 0;
  let accumulator = 0;
  let isDragging = false;
  let lastDragX = 0;
  let lastDragY = 0;
  const dragQueue = [];
  function isMobileDevice() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
    return coarse || window.innerWidth < 640 || lowCores;
  }
  function refreshBtnRect() {
    const r = btnEl.getBoundingClientRect();
    cachedBtnRect = {
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height
    };
    refreshInputRects();
    if (r.width > 0 && r.height > 0) {
      const targetW = Math.floor(r.width * dpr);
      const targetH = Math.floor(r.height * dpr);
      if (btnCanvas.width !== targetW || btnCanvas.height !== targetH) {
        btnCanvas.width = targetW;
        btnCanvas.height = targetH;
        btnCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    const sr = slotsRowEl.getBoundingClientRect();
    cachedSlotsRect = {
      left: sr.left,
      top: sr.top,
      right: sr.right,
      bottom: sr.bottom,
      width: sr.width,
      height: sr.height
    };
    if (sr.width > 0 && sr.height > 0) {
      const sw = Math.floor(sr.width * dpr);
      const sh = Math.floor(sr.height * dpr);
      if (slotsCanvas.width !== sw || slotsCanvas.height !== sh) {
        slotsCanvas.width = sw;
        slotsCanvas.height = sh;
        slotsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      cachedSlotBoxes = slotEls.map((el) => {
        const b = el.getBoundingClientRect();
        return {
          left: b.left - sr.left,
          top: b.top - sr.top,
          width: b.width,
          height: b.height
        };
      });
    }
  }
  function refreshInputRects() {
    inputLayers.forEach((layer) => {
      const r = layer.wrap.getBoundingClientRect();
      layer.rect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      if (r.width > 0 && r.height > 0) {
        const w = Math.floor(r.width * dpr);
        const h = Math.floor(r.height * dpr);
        if (layer.canvas.width !== w || layer.canvas.height !== h) {
          layer.canvas.width = w;
          layer.canvas.height = h;
          layer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
    });
  }
  function buildGlyphAtlas() {
    atlasTileSize = Math.ceil(cell * dpr);
    atlasCanvas.width = CHARSET.length * atlasTileSize;
    atlasCanvas.height = ALL_COLORS.length * atlasTileSize;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    atlasCtx.font = `${Math.round(8 * dpr)}px 'JetBrains Mono', monospace`;
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';
    for (let row = 0; row < ALL_COLORS.length; row++) {
      atlasCtx.fillStyle = ALL_COLORS[row];
      const cy = row * atlasTileSize + atlasTileSize * 0.5;
      for (let i = 1; i < CHARSET.length; i++) {
        const cx = i * atlasTileSize + atlasTileSize * 0.5;
        atlasCtx.fillText(CHARSET[i], cx, cy);
      }
    }
  }
  function allocateGrid() {
    cols = Math.max(8, Math.ceil(width / cell));
    rows = Math.max(8, Math.ceil(height / cell));
    diagCells = Math.hypot(cols, rows);
    damping = Math.min(0.9935, Math.max(0.978, 1 - 1.38 / diagCells));
    const total = cols * rows;
    uPrev = new Float32Array(total);
    uCurr = new Float32Array(total);
    uNext = new Float32Array(total);
    noiseGrid = new Float32Array(total);
    for (let r = 0; r < rows; r++) {
      const rowOff = r * cols;
      for (let c = 0; c < cols; c++) {
        const n = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
        noiseGrid[rowOff + c] = n - Math.floor(n);
      }
    }
  }
  function resize() {
    const mobile = isMobileDevice();
    cell = mobile ? 13 : 11;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    width = window.innerWidth;
    height = window.innerHeight;
    bgCanvas.width = Math.floor(width * dpr);
    bgCanvas.height = Math.floor(height * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGlyphAtlas();
    allocateGrid();
    refreshBtnRect();
  }
  // Kernel polinomial rápido (sem Math.exp) para zero travadinha no deslize
  function injectSplash(clientX, clientY, amplitude = 2.6, radiusScale = 1.0) {
    const gx = clientX / cell;
    const gy = clientY / cell;
    const radius = Math.max(2.6, Math.min(4.8, diagCells * 0.032)) * radiusScale;
    const r2 = radius * radius;
    const reach = Math.ceil(radius);
    const rStart = Math.max(0, Math.floor(gy - reach));
    const rEnd = Math.min(rows - 1, Math.ceil(gy + reach));
    const cStart = Math.max(0, Math.floor(gx - reach));
    const cEnd = Math.min(cols - 1, Math.ceil(gx + reach));
    for (let r = rStart; r <= rEnd; r++) {
      const dy = r - gy;
      const dy2 = dy * dy;
      const rowOff = r * cols;
      for (let c = cStart; c <= cEnd; c++) {
        const dx = c - gx;
        const dist2 = dx * dx + dy2;
        if (dist2 < r2) {
          const t = 1 - dist2 / r2;
          const pulse = amplitude * t * t;
          const idx = rowOff + c;
          uCurr[idx] += pulse;
          uPrev[idx] -= pulse * 0.25;
        }
      }
    }
  }
  function drainDragQueue() {
    if (dragQueue.length === 0) return;
    const totalPts = dragQueue.length;
    // Limita a densidade por frame para manter 60fps constantes em telas 120Hz+
    const stride = totalPts > 6 ? Math.ceil(totalPts / 6) : 1;
    for (let i = 0; i < totalPts; i += stride) {
      const pt = dragQueue[i];
      injectSplash(pt.x, pt.y, 0.95, 0.82);
    }
    dragQueue.length = 0;
  }
  function ensureAnimating() {
    if (!rafId) {
      lastTime = 0;
      accumulator = 0;
      refreshBtnRect();
      rafId = requestAnimationFrame(renderFrame);
    }
  }
  function stepWavePhysics() {
    let maxAbs = 0;
    for (let r = 0; r < rows; r++) {
      const rUp = r > 0 ? r - 1 : 0;
      const rDown = r < rows - 1 ? r + 1 : rows - 1;
      const rowOff = r * cols;
      const upOff = rUp * cols;
      const downOff = rDown * cols;
      const edgeRow = (r === 0 || r === rows - 1);
      for (let c = 0; c < cols; c++) {
        const cLeft = c > 0 ? c - 1 : 0;
        const cRight = c < cols - 1 ? c + 1 : cols - 1;
        const idx = rowOff + c;
        const center = uCurr[idx];
        const cardinal = uCurr[upOff + c] + uCurr[downOff + c] + uCurr[rowOff + cLeft] + uCurr[rowOff + cRight];
        const diagonal = uCurr[upOff + cLeft] + uCurr[upOff + cRight] + uCurr[downOff + cLeft] + uCurr[downOff + cRight];
        const laplacian = cardinal * 0.2 + diagonal * 0.05 - center;
        const edgeLoss = (edgeRow || c === 0 || c === cols - 1) ? 0.985 : 1.0;
        const val = (2 * center - uPrev[idx] + STIFFNESS * laplacian) * damping * edgeLoss;
        uNext[idx] = val;
        const av = val < 0 ? -val : val;
        if (av > maxAbs) maxAbs = av;
      }
    }
    const tmp = uPrev;
    uPrev = uCurr;
    uCurr = uNext;
    uNext = tmp;
    return maxAbs;
  }
  function renderFrame(now) {
    drainDragQueue();
    if (!lastTime) lastTime = now;
    const delta = Math.min(50, now - lastTime);
    lastTime = now;
    accumulator += delta;
    let maxEnergy = 0;
    let stepped = false;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 2) {
      maxEnergy = stepWavePhysics();
      accumulator -= FIXED_DT;
      stepped = true;
      steps++;
    }
    if (!stepped) {
      for (let i = 0; i < uCurr.length; i++) {
        const av = uCurr[i] < 0 ? -uCurr[i] : uCurr[i];
        if (av > maxEnergy) maxEnergy = av;
      }
    }
    frameCounter++;
    if (frameCounter % 15 === 0) refreshBtnRect();
    // Atualiza o retângulo dos inputs a cada frame: o wrap pode mudar de posição durante as transições
    refreshInputRects();
    bgCtx.clearRect(0, 0, width, height);
    const btnRect = cachedBtnRect;
    const hasBtn = btnRect.width > 0 && btnRect.height > 0;
    if (hasBtn) {
      btnCtx.clearRect(0, 0, btnRect.width, btnRect.height);
    }
    inputLayers.forEach((layer) => {
      if (layer.rect) layer.ctx.clearRect(0, 0, layer.rect.width, layer.rect.height);
    });
    const slotsRect = cachedSlotsRect;
    const hasSlots = slotsRect.width > 0 && slotsRect.height > 0 && document.getElementById('codeSlotsLayer').classList.contains('layer-visible');
    if (hasSlots) {
      slotsCtx.clearRect(0, 0, slotsRect.width, slotsRect.height);
      slotsCtx.save();
      slotsCtx.beginPath();
      for (let i = 0; i < cachedSlotBoxes.length; i++) {
        const sb = cachedSlotBoxes[i];
        if (slotsCtx.roundRect) {
          slotsCtx.roundRect(sb.left, sb.top, sb.width, sb.height, 12);
        } else {
          slotsCtx.rect(sb.left, sb.top, sb.width, sb.height);
        }
      }
      slotsCtx.clip();
    }
    if (maxEnergy < 0.012 && dragQueue.length === 0) {
      uPrev.fill(0);
      uCurr.fill(0);
      uNext.fill(0);
      rafId = null;
      lastTime = 0;
      accumulator = 0;
      return;
    }
    const charMax = CHARSET.length - 1;
    const timePhase = (now * 0.0018) % 1;
    for (let r = 0; r < rows; r++) {
      const drawY = r * cell;
      const centerY = drawY + cell * 0.5;
      const rowOff = r * cols;
      const inBtnY = hasBtn && centerY >= btnRect.top - cell && centerY <= btnRect.bottom + cell;
      const inSlotsY = hasSlots && centerY >= slotsRect.top - cell && centerY <= slotsRect.bottom + cell;
      for (let c = 0; c < cols; c++) {
        const idx = rowOff + c;
        const amp = Math.abs(uCurr[idx]);
        if (amp > 0.045) {
          const intensity = amp > 1.08 ? 1 : amp * 0.92;
          let scrambleSeed = noiseGrid[idx] + timePhase;
          if (scrambleSeed >= 1) scrambleSeed -= 1;
          const charPos = Math.min(
            charMax,
            ((intensity * 0.68 + scrambleSeed * 0.32) * charMax) | 0
          );
          if (charPos === 0) continue;
          const colorIdx = intensity > 0.78 ? 3 : intensity > 0.52 ? 2 : intensity > 0.26 ? 1 : 0;
          const sx = charPos * atlasTileSize;
          const drawX = c * cell;
          bgCtx.globalAlpha = intensity > 0.82 ? 0.95 : intensity * 1.15;
          bgCtx.drawImage(
            atlasCanvas,
            sx,
            colorIdx * atlasTileSize,
            atlasTileSize,
            atlasTileSize,
            drawX,
            drawY,
            cell,
            cell
          );
          if (inBtnY) {
            const centerX = drawX + cell * 0.5;
            if (centerX >= btnRect.left - cell && centerX <= btnRect.right + cell) {
              btnCtx.globalAlpha = intensity > 0.88 ? 0.55 : intensity * 0.62;
              btnCtx.drawImage(
                atlasCanvas,
                sx,
                colorIdx * atlasTileSize,
                atlasTileSize,
                atlasTileSize,
                drawX - btnRect.left,
                drawY - btnRect.top,
                cell,
                cell
              );
            }
          }
          for (let li = 0; li < inputLayers.length; li++) {
            const layer = inputLayers[li];
            const lr = layer.rect;
            if (!lr || lr.width <= 0) continue;
            const centerX = drawX + cell * 0.5;
            if (centerY < lr.top - cell || centerY > lr.bottom + cell) continue;
            if (centerX < lr.left - cell || centerX > lr.right + cell) continue;
            layer.ctx.globalAlpha = intensity > 0.9 ? 0.85 : Math.min(0.85, intensity * 1.1 + 0.2);
            layer.ctx.drawImage(
              atlasCanvas,
              sx,
              (colorIdx + 4) * atlasTileSize,
              atlasTileSize,
              atlasTileSize,
              drawX - lr.left,
              drawY - lr.top,
              cell,
              cell
            );
          }
          if (inSlotsY) {
            const centerX = drawX + cell * 0.5;
            if (centerX >= slotsRect.left - cell && centerX <= slotsRect.right + cell) {
              slotsCtx.globalAlpha = intensity > 0.9 ? 0.44 : intensity * 0.48;
              slotsCtx.drawImage(
                atlasCanvas,
                sx,
                (colorIdx + 4) * atlasTileSize,
                atlasTileSize,
                atlasTileSize,
                drawX - slotsRect.left,
                drawY - slotsRect.top,
                cell,
                cell
              );
            }
          }
        }
      }
    }
    bgCtx.globalAlpha = 1;
    inputLayers.forEach((layer) => { layer.ctx.globalAlpha = 1; });
    if (hasBtn) btnCtx.globalAlpha = 1;
    if (hasSlots) {
      slotsCtx.globalAlpha = 1;
      slotsCtx.restore();
    }
    rafId = requestAnimationFrame(renderFrame);
  }
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, a, form, label')) return;
    isDragging = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    injectSplash(e.clientX, e.clientY, 2.6, 1.0);
    ensureAnimating();
  });
  document.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastDragX;
    const dy = e.clientY - lastDragY;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) return;
    const stepPx = Math.max(10, cell * 1.1);
    const steps = Math.min(4, Math.max(1, Math.floor(dist / stepPx)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      dragQueue.push({ x: lastDragX + dx * t, y: lastDragY + dy * t });
    }
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    ensureAnimating();
  }, { passive: true });
  function stopDrag() {
    isDragging = false;
    dragQueue.length = 0;
  }
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);
  window.addEventListener('blur', stopDrag);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopDrag();
  });
  document.addEventListener('pointerleave', stopDrag);
  window.addEventListener('resize', resize);
  resize();
}
