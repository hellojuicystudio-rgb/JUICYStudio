import { slotsView } from '../auth/slotsView.js';

// Passo 1 do porte: substitui renderCodeSlots/enterCodeSlotsMode do legado.
// Mesma marcação (classes e IDs) que a AuthPage já usa; o texto vem do slotsView.
export default function CodeSlots({ code = '', status = 'idle', focusActive = false, onClick }) {
  const view = slotsView(code, status, focusActive);
  const layerClass = [
    'code-slots-row',
    view.layer.success && 'is-otp-success',
    view.layer.error && 'is-otp-error',
  ].filter(Boolean).join(' ');

  return (
    <div id="codeSlotsRow" className={layerClass} onClick={onClick}>
      <div className="slots-gooey-bg" aria-hidden="true">
        {view.slots.map((s) => (
          <span key={s.index} className={`gooey-drop${s.focused ? ' is-focused' : ''}`} style={s.style} />
        ))}
      </div>
      <canvas id="slotsAsciiCanvas" aria-hidden="true" />
      {view.slots.map((s) => (
        <div
          key={s.index}
          className={`code-slot${s.className ? ` ${s.className}` : ''}${s.focused ? ' is-focused' : ''}`}
          data-slot={s.index}
          style={s.style}
        >
          {s.char ? <span className="code-slot-digit">{s.char}</span> : null}
          {s.caret ? <span className="code-slot-caret" /> : null}
        </div>
      ))}
    </div>
  );
}
