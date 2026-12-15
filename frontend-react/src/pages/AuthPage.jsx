import { useEffect, useRef } from 'react';
import '../legacy/styles/auth.css';
import { submitAuth, errorTargetFor } from '../auth/submitFlow.js';
import { juicyAuth } from '../legacy/lib/api.js';
import { saveSession } from '../legacy/lib/session.js';
import { state } from '../legacy/modules/auth/state.js';

// Módulos legados que leem o DOM (dom.js busca elementos no import).
// Por isso são carregados DEPOIS da montagem, com import() dinâmico.
const loadDomModules = () => Promise.all([
  import('../legacy/modules/ascii-waves/index.js'),
  import('../legacy/modules/auth/events.js'),
  import('../legacy/modules/auth/button-liquid.js'),
  import('../legacy/modules/loading/index.js'),
]);

export default function AuthPage() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    loadDomModules().then(([ascii, events, button, loading]) => {
      ascii.initAsciiWavePhysics();
      events.initAuthEvents();
      button.initButtonLiquid();
      loading.startInitialSequence();
    });
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const { showInputError } = await import('../legacy/modules/auth/hints.js');
    const { runPostLoginSequence } = await import('../legacy/modules/loading/index.js');
    const btn = document.getElementById('submitBtn');
    try {
      btn.disabled = true;
      const { session, user } = await submitAuth({
        isCodeSlotsMode: state.isCodeSlotsMode,
        activeOtpInvite: state.activeOtpInvite,
        rawInput: state.isCodeSlotsMode
          ? document.getElementById('otpHiddenInput').value
          : document.getElementById('emailInput').value,
        password: document.getElementById('passwordInput').value,
        otpEmail: document.getElementById('otpEmailInput').value,
        api: {
          identify: (identifier) => juicyAuth('/api/auth/identify', { identifier }),
          login: (body) => juicyAuth('/api/auth/login', body),
          registerOtp: (body) => juicyAuth('/api/auth/register-otp', body),
        },
      });
      saveSession(session, user);
      runPostLoginSequence({ name: user.name || user.email || 'JUICYStudio' });
    } catch (err) {
      for (const target of [].concat(errorTargetFor(err, { activeOtpInvite: state.activeOtpInvite }))) {
        showInputError(target.field, target.message);
      }
    } finally {
      btn.disabled = false;
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0B0B0D] flex flex-col justify-between antialiased selection:bg-[#BED2C3] selection:text-[#0B0B0D] relative">
      <svg className="fixed w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="inkGooeyFilter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <canvas id="asciiRippleCanvas" className="fixed inset-0 z-0 w-full h-full pointer-events-none" aria-hidden="true" />

      <main className="relative z-10 w-full flex-1 pointer-events-none">
        <div id="brandStage" className="brand-state-pre flex flex-col items-center text-center whitespace-nowrap">
          <h1 id="brandWordmark" aria-label="JUICYStudio" className="is-rolling text-4xl sm:text-5xl font-extrabold tracking-[-0.045em] text-[#E6EAE3] select-none flex items-baseline">
            <span aria-hidden="true">J</span>
            <span aria-hidden="true" className="roll-char" style={{ '--roll-delay': '0s' }}>
              <span className="roll-front">U</span>
              <span className="roll-back">U</span>
            </span>
            <span aria-hidden="true">I</span>
            <span aria-hidden="true">C</span>
            <span aria-hidden="true" className="roll-char" style={{ '--roll-delay': '0.14s' }}>
              <span className="roll-front">Y</span>
              <span className="roll-back">Y</span>
            </span>
            <span aria-hidden="true" className="font-studio-italic flex items-baseline">
              <span className="roll-char" style={{ '--roll-delay': '0.28s' }}>
                <span className="roll-front">S</span>
                <span className="roll-back">S</span>
              </span>
              <span className="text-[#BED2C3]">tudi</span>
              <span className="roll-char" style={{ '--roll-delay': '0.42s' }}>
                <span className="roll-front">o</span>
                <span className="roll-back">o</span>
              </span>
            </span>
          </h1>
        </div>

        <section id="authCardWrap" className="w-full max-w-[330px] px-4 sm:px-0 auth-hidden space-y-5">
          <div className="cinema-item identity-banner text-sm font-normal text-[#8F968F]" style={{ '--stagger': '80ms' }}>
            <span id="identityLine" className="identity-line identity-active">Identifique seu acesso</span>
          </div>

          <form id="authForm" noValidate className="space-y-3" onSubmit={handleSubmit}>
            <div id="identifierMorph" className="identifier-morph cinema-item" style={{ '--stagger': '170ms' }}>
              <div id="emailWrap" className="pill-input-wrap identifier-layer layer-visible">
                <canvas className="input-ascii-canvas" aria-hidden="true" />
                <input id="emailInput" type="text" autoComplete="username" aria-label="Digite seu e-mail, nome, ID ou código" className="pill-input w-full px-5 py-3 text-sm" />
                <div id="emailHintOverlay" className="input-hint-overlay">
                  <span id="emailHintText" className="input-hint-text hint-active">Digite seu e-mail, nome, ID ou código</span>
                </div>
                <span id="emailDot" className="typing-dot" />
              </div>

              <div id="codeSlotsLayer" className="identifier-layer layer-hidden" aria-label="Código OTP de 6 dígitos">
                <div id="codeSlotsRow" className="code-slots-row">
                  <div className="slots-gooey-bg" aria-hidden="true">
                    <span className="gooey-drop" />
                    <span className="gooey-drop" />
                    <span className="gooey-drop" />
                    <span className="gooey-drop" />
                    <span className="gooey-drop" />
                    <span className="gooey-drop" />
                  </div>
                  <canvas id="slotsAsciiCanvas" aria-hidden="true" />
                  <div className="code-slot" data-slot="0" style={{ '--slot-delay': '0ms' }} />
                  <div className="code-slot" data-slot="1" style={{ '--slot-delay': '20ms' }} />
                  <div className="code-slot" data-slot="2" style={{ '--slot-delay': '40ms' }} />
                  <div className="code-slot" data-slot="3" style={{ '--slot-delay': '60ms' }} />
                  <div className="code-slot" data-slot="4" style={{ '--slot-delay': '80ms' }} />
                  <div className="code-slot" data-slot="5" style={{ '--slot-delay': '100ms' }} />
                </div>
                <input id="otpHiddenInput" type="text" inputMode="text" maxLength={6} autoComplete="one-time-code" aria-label="Código OTP" className="absolute inset-0 w-full h-full opacity-0 z-[3] text-[16px] cursor-text" />
              </div>
            </div>

            <div id="otpEmailExpand" className="otp-expand-wrap">
              <div id="otpEmailWrap" className="pill-input-wrap">
                <canvas className="input-ascii-canvas" aria-hidden="true" />
                <input id="otpEmailInput" type="email" autoComplete="email" aria-label="Seu novo e-mail de acesso" className="pill-input w-full px-5 py-3 text-sm" />
                <div id="otpEmailHintOverlay" className="input-hint-overlay">
                  <span id="otpEmailHintText" className="input-hint-text hint-active">Cadastre seu e-mail</span>
                </div>
              </div>
            </div>

            <div id="passwordWrap" className="pill-input-wrap cinema-item" style={{ '--stagger': '260ms' }}>
              <canvas className="input-ascii-canvas" aria-hidden="true" />
              <input id="passwordInput" type="password" minLength={12} autoComplete="current-password" aria-label="Sua senha" className="pill-input w-full pl-5 pr-11 py-3 text-sm" />
              <div id="passwordHintOverlay" className="input-hint-overlay">
                <span id="passwordHintText" className="input-hint-text hint-active">Digite sua senha</span>
              </div>
              <button type="button" id="togglePasswordBtn" aria-label="Mostrar senha" className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B706B] hover:text-[#E6EAE3] cursor-pointer transition">
                <i data-lucide="eye" className="w-4 h-4" />
              </button>
            </div>

            <div className="cinema-item" style={{ '--stagger': '350ms' }}>
              <button id="submitBtn" type="submit" className="pill-btn-primary w-full py-3 px-5 text-sm font-semibold cursor-pointer">
                <span id="btnLiquidFill" className="btn-liquid-fill" aria-hidden="true" />
                <canvas id="btnAsciiCanvas" aria-hidden="true" />
                <span id="submitBtnText" className="relative z-[2]">Entrar</span>
              </button>
            </div>
          </form>
        </section>

        <section id="welcomeStage" className="w-full max-w-sm px-4 flex flex-col items-center text-center space-y-6 welcome-hidden">
          <div className="space-y-2">
            <p className="text-base sm:text-lg font-normal tracking-wide text-[#BED2C3]">Bem-vindo,</p>
            <h2 id="welcomeUserName" className="text-5xl sm:text-6xl font-bold tracking-tight text-[#E6EAE3]">Nome-Removido</h2>
          </div>
        </section>
      </main>

      <div className="h-4 relative z-10 pointer-events-none" />
    </div>
  );
}
