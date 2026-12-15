import { useEffect, useReducer, useRef, useState } from 'react';
import { createIcons, Eye } from 'lucide';
import '../styles/auth.css';
import { juicyAuth } from '../lib/api.js';
import { saveSession } from '../lib/session.js';
import { submitAuth, errorTargetFor } from '../auth/submitFlow.js';
import { verifyOtpInvite } from '../auth/otpFlow.js';
import { extractOtpDigits, findUserByIdentifier, isIdentifierValid, isPureDigitPrefix } from '../auth/helpers.js';
import { emptyHints, showError, clearError, tick, hintText, CYCLE_MS } from '../auth/hintsState.js';
import { identityView, inviteView, OTP_ERROR_VIEW } from '../auth/identityView.js';
import { PASS_CREATE_TEXT, PASS_IDLE_TEXT, PASS_RESUME_TEXT } from '../auth/texts.js';
import IdentityBanner from '../components/IdentityBanner.jsx';
import CodeSlots from '../components/CodeSlots.jsx';
import { initAsciiWavePhysics } from '../effects/asciiWaves.js';
import { initButtonLiquid } from '../effects/buttonLiquid.js';

const EMAIL_IDLE_TEXT = 'Digite seu e-mail, nome, ID ou código';
const OTP_EMAIL_IDLE_TEXT = 'Cadastre seu e-mail';
const INVALID_ACCESS = ['Acesso inválido', 'Verifique e-mail, nome ou ID'];
const MISSING_PASSWORD = ['Falta sua senha', 'Digite sua senha'];
const INVALID_OTP_EMAIL = ['E-mail inválido', 'Verifique o @ do novo acesso'];

function hintsReducer(state, action) {
  switch (action.type) {
    case 'show': return showError(state, action.field, action.messages);
    case 'clear': return clearError(state, action.field);
    case 'tick': return tick(state, action.field);
    default: return state;
  }
}

// Texto de erro/ocioso de um campo. Gira as mensagens enquanto houver mais de uma.
function FieldHint({ id, field, error, idle, hints, dispatch }) {
  useEffect(() => {
    if (!error || error.messages.length < 2) return undefined;
    const t = setInterval(() => dispatch({ type: 'tick', field }), CYCLE_MS);
    return () => clearInterval(t);
  }, [error?.messages, field, dispatch]);
  const { text, isError } = hintText(hints, field, idle);
  return (
    <span id={id} className={`input-hint-text hint-active${isError ? ' is-error-text' : ''}`}>{text}</span>
  );
}

// Pulsa a classe de digitação (mesmo efeito do triggerInputAnimation legado).
function bump(wrapEl, dotEl) {
  if (!wrapEl) return;
  wrapEl.classList.remove('is-typing');
  void wrapEl.offsetWidth;
  wrapEl.classList.add('is-typing');
  if (dotEl) {
    dotEl.classList.remove('pop');
    void dotEl.offsetWidth;
    dotEl.classList.add('pop');
  }
}

export default function AuthPage() {
  const [values, setValues] = useState({ email: '', otpEmail: '', password: '' });
  const [otpCode, setOtpCode] = useState('');
  const [codeMode, setCodeMode] = useState({ active: false, status: 'idle', focus: false });
  const [invite, setInvite] = useState(null);
  const [banner, setBanner] = useState(identityView(null));
  const [hints, dispatchHints] = useReducer(hintsReducer, undefined, emptyHints);
  const [phase, setPhase] = useState('intro'); // intro | auth | post
  const [brand, setBrand] = useState('brand-state-pre');
  const [rollKey, setRollKey] = useState(0);
  const [post, setPost] = useState(null);
  const [welcome, setWelcome] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const emailRef = useRef(null);
  const emailWrapRef = useRef(null);
  const emailDotRef = useRef(null);
  const otpEmailRef = useRef(null);
  const otpEmailWrapRef = useRef(null);
  const passwordRef = useRef(null);
  const passwordWrapRef = useRef(null);
  const otpHiddenRef = useRef(null);
  const submitRef = useRef(null);
  const passwordTouched = useRef(false);
  const inFlight = useRef(null);

  // Entrada: efeitos de fundo, sequência de marca e troca para o cartão de acesso.
  useEffect(() => {
    initAsciiWavePhysics();
    createIcons({ icons: { Eye } });
    const cleanupLiquid = initButtonLiquid(submitRef.current);
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => {
      setBrand('brand-state-center');
      setRollKey((k) => k + 1);
    }));
    const t = setTimeout(() => {
      setPhase('auth');
      setBrand('brand-state-auth');
    }, 1750);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      cleanupLiquid();
    };
  }, []);

  // Pós-login: sequência de saída, mensagem de boas-vindas e aviso ao App.
  useEffect(() => {
    if (!post) return undefined;
    const timers = [
      setTimeout(() => {
        setInvite(null);
        setCodeMode({ active: false, status: 'idle', focus: false });
        setBrand('brand-state-center');
        setRollKey((k) => k + 1);
      }, 540),
      setTimeout(() => setBrand('brand-state-exit'), 1850),
      setTimeout(() => setWelcome(post.user.name || 'JUICYStudio'), 2400),
      setTimeout(() => window.dispatchEvent(new CustomEvent('juicy:authenticated')), 3300),
    ];
    return () => timers.forEach(clearTimeout);
  }, [post]);

  function setIdle() { setBanner(identityView(null)); }
  function exitCode() { setCodeMode({ active: false, status: 'idle', focus: false }); }

  async function verifyOtp(code) {
    if (inFlight.current === code) return;
    inFlight.current = code;
    try {
      const inv = await verifyOtpInvite(code, { identify: (c) => juicyAuth('/api/auth/identify', { identifier: c }) });
      setInvite(inv);
      setCodeMode({ active: true, status: 'success', focus: false });
      setBanner(inviteView(inv));
      setTimeout(() => otpEmailRef.current?.focus(), 420);
    } catch {
      setInvite(null);
      setCodeMode({ active: true, status: 'error', focus: false });
      setBanner(OTP_ERROR_VIEW);
    } finally {
      inFlight.current = null;
    }
  }

  // Decide o que o campo principal significa ao sair dele ou dar Enter.
  function identifyJump() {
    const raw = (codeMode.active ? otpCode : values.email).trim();
    if (!raw) { exitCode(); setInvite(null); setIdle(); return; }
    const otp = extractOtpDigits(raw);
    if (otp) { verifyOtp(otp); return; }
    exitCode();
    setInvite(null);
    if (!isIdentifierValid(raw)) {
      setIdle();
      dispatchHints({ type: 'show', field: 'email', messages: INVALID_ACCESS });
      return;
    }
    setBanner(identityView(findUserByIdentifier(raw)));
  }

  function onEmailChange(e) {
    const val = e.target.value;
    setValues((v) => ({ ...v, email: val }));
    dispatchHints({ type: 'clear', field: 'email' });
    bump(emailWrapRef.current, emailDotRef.current);
    const trimmed = val.trim();
    if (!trimmed) { setInvite(null); exitCode(); setIdle(); return; }
    const digits = trimmed.replace(/\D/g, '');
    if (isPureDigitPrefix(trimmed) && digits.length >= 4) {
      // Prévia com 4 ou mais dígitos: os slots se preparam, sem chamar o servidor.
      setOtpCode(digits);
      setCodeMode((c) => ({ active: true, status: 'idle', focus: c.focus }));
    } else if (codeMode.active) {
      exitCode();
      setInvite(null);
    }
    const otp = extractOtpDigits(trimmed);
    if (otp) { setOtpCode(otp); verifyOtp(otp); }
  }

  function onEmailKeyDown(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    identifyJump();
    const hasInvite = Boolean(invite);
    if (hasInvite && !values.otpEmail) otpEmailRef.current?.focus();
    else if (!values.password) passwordRef.current?.focus();
  }

  function onOtpHiddenChange(e) {
    const raw = e.target.value.slice(0, 32);
    setOtpCode(raw);
    setValues((v) => ({ ...v, email: raw }));
    if (!isPureDigitPrefix(raw) || raw.length === 0) {
      exitCode(); setInvite(null); setIdle();
      emailRef.current?.focus();
      return;
    }
    if (raw.length < 6) {
      setInvite(null); setIdle();
      setCodeMode({ active: true, status: 'idle', focus: true });
      return;
    }
    verifyOtp(raw);
  }

  function onPasswordBlur() {
    if (passwordTouched.current && !values.password) {
      dispatchHints({ type: 'show', field: 'password', messages: MISSING_PASSWORD });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { session, user } = await submitAuth({
        isCodeSlotsMode: codeMode.active,
        activeOtpInvite: invite,
        rawInput: codeMode.active ? otpCode : values.email,
        password: values.password,
        otpEmail: values.otpEmail,
        api: {
          identify: (identifier) => juicyAuth('/api/auth/identify', { identifier }),
          login: (body) => juicyAuth('/api/auth/login', body),
          registerOtp: (body) => juicyAuth('/api/auth/register-otp', body),
        },
      });
      saveSession(session, user);
      setPost({ user });
    } catch (err) {
      for (const target of [].concat(errorTargetFor(err, { activeOtpInvite: invite }))) {
        setValues((v) => ({ ...v, [target.field === 'otpEmail' ? 'otpEmail' : target.field]: '' }));
        dispatchHints({ type: 'show', field: target.field, messages: target.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const passwordHint = invite
    ? (invite.resume ? PASS_RESUME_TEXT : PASS_CREATE_TEXT)
    : PASS_IDLE_TEXT;
  const submitLabel = invite ? (invite.resume ? 'Retomar cadastro' : 'Concluir cadastro') : 'Entrar';
  const authClass = phase === 'auth' ? 'auth-visible' : phase === 'post' ? 'auth-exiting' : 'auth-hidden';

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
        <div id="brandStage" className={`${brand} flex flex-col items-center text-center whitespace-nowrap${invite ? ' is-otp-mode' : ''}`}>
          <h1 key={rollKey} id="brandWordmark" aria-label="JUICYStudio" className="is-rolling text-4xl sm:text-5xl font-extrabold tracking-[-0.045em] text-[#E6EAE3] select-none flex items-baseline">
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

        <section id="authCardWrap" className={`w-full max-w-[330px] px-4 sm:px-0 ${authClass} space-y-5`}>
          <div className="cinema-item identity-banner text-sm font-normal text-[#8F968F]" style={{ '--stagger': '80ms' }}>
            <IdentityBanner view={banner} />
          </div>

          <form id="authForm" noValidate className="space-y-3" onSubmit={handleSubmit}>
            <div id="identifierMorph" className="identifier-morph cinema-item" style={{ '--stagger': '170ms' }}>
              <div id="emailWrap" ref={emailWrapRef} className={`pill-input-wrap identifier-layer ${codeMode.active ? 'layer-hidden' : 'layer-visible'}${hints.email ? ' is-error' : ''}`}>
                <canvas className="input-ascii-canvas" aria-hidden="true" />
                <input
                  id="emailInput"
                  ref={emailRef}
                  type="text"
                  autoComplete="username"
                  aria-label="Digite seu e-mail, nome, ID ou código"
                  className={`pill-input w-full px-5 py-3 text-sm${hints.email ? ' has-error' : ''}`}
                  value={values.email}
                  onChange={onEmailChange}
                  onFocus={() => dispatchHints({ type: 'clear', field: 'email' })}
                  onKeyDown={onEmailKeyDown}
                  onBlur={() => { if (!codeMode.active) identifyJump(); }}
                />
                <div id="emailHintOverlay" className="input-hint-overlay" style={{ opacity: values.email && !hints.email ? '0' : '1' }}>
                  <FieldHint id="emailHintText" field="email" error={hints.email} idle={EMAIL_IDLE_TEXT} hints={hints} dispatch={dispatchHints} />
                </div>
                <span id="emailDot" ref={emailDotRef} className="typing-dot" />
              </div>

              <div id="codeSlotsLayer" className={`identifier-layer ${codeMode.active ? 'layer-visible' : 'layer-hidden'}`} aria-label="Código OTP de 6 dígitos">
                <CodeSlots
                  code={otpCode}
                  status={codeMode.status}
                  focusActive={codeMode.focus}
                  onClick={() => otpHiddenRef.current?.focus()}
                />
                <input
                  id="otpHiddenInput"
                  ref={otpHiddenRef}
                  type="text"
                  inputMode="text"
                  maxLength={6}
                  autoComplete="one-time-code"
                  aria-label="Código OTP"
                  value={otpCode}
                  onChange={onOtpHiddenChange}
                  onFocus={() => setCodeMode((c) => ({ ...c, focus: true }))}
                  onBlur={() => setCodeMode((c) => ({ ...c, focus: false }))}
                  className="absolute inset-0 w-full h-full opacity-0 z-[3] text-[16px] cursor-text"
                />
              </div>
            </div>

            <div id="otpEmailExpand" className={`otp-expand-wrap${invite ? ' otp-open' : ''}`}>
              <div id="otpEmailWrap" ref={otpEmailWrapRef} className={`pill-input-wrap${hints.otpEmail ? ' is-error' : ''}`}>
                <canvas className="input-ascii-canvas" aria-hidden="true" />
                <input
                  id="otpEmailInput"
                  ref={otpEmailRef}
                  type="email"
                  autoComplete="email"
                  aria-label="Seu novo e-mail de acesso"
                  className={`pill-input w-full px-5 py-3 text-sm${hints.otpEmail ? ' has-error' : ''}`}
                  value={values.otpEmail}
                  onChange={(e) => {
                    const v = e.target.value;
                    setValues((s) => ({ ...s, otpEmail: v }));
                    dispatchHints({ type: 'clear', field: 'otpEmail' });
                    bump(otpEmailWrapRef.current, null);
                  }}
                  onFocus={() => dispatchHints({ type: 'clear', field: 'otpEmail' })}
                  onBlur={() => {
                    if (!invite) return;
                    const val = values.otpEmail.trim();
                    if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                      dispatchHints({ type: 'show', field: 'otpEmail', messages: INVALID_OTP_EMAIL });
                    }
                  }}
                />
                <div id="otpEmailHintOverlay" className="input-hint-overlay" style={{ opacity: values.otpEmail && !hints.otpEmail ? '0' : '1' }}>
                  <FieldHint id="otpEmailHintText" field="otpEmail" error={hints.otpEmail} idle={OTP_EMAIL_IDLE_TEXT} hints={hints} dispatch={dispatchHints} />
                </div>
              </div>
            </div>

            <div id="passwordWrap" ref={passwordWrapRef} className={`pill-input-wrap cinema-item${invite ? ' is-liquid-split' : ''}${hints.password ? ' is-error' : ''}`} style={{ '--stagger': '260ms' }}>
              <canvas className="input-ascii-canvas" aria-hidden="true" />
              <input
                id="passwordInput"
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                minLength={12}
                autoComplete="current-password"
                aria-label="Sua senha"
                className={`pill-input w-full pl-5 pr-11 py-3 text-sm${hints.password ? ' has-error' : ''}`}
                value={values.password}
                onChange={(e) => {
                  passwordTouched.current = true;
                  setValues((v) => ({ ...v, password: e.target.value }));
                  dispatchHints({ type: 'clear', field: 'password' });
                  bump(passwordWrapRef.current, null);
                }}
                onFocus={() => {
                  passwordTouched.current = true;
                  dispatchHints({ type: 'clear', field: 'password' });
                  if (!codeMode.active) identifyJump();
                }}
                onBlur={onPasswordBlur}
              />
              <div id="passwordHintOverlay" className="input-hint-overlay" style={{ opacity: values.password && !hints.password ? '0' : '1' }}>
                <FieldHint id="passwordHintText" field="password" error={hints.password} idle={passwordHint} hints={hints} dispatch={dispatchHints} />
              </div>
              <button
                type="button"
                id="togglePasswordBtn"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B706B] hover:text-[#E6EAE3] cursor-pointer transition"
              >
                <i data-lucide="eye" className="w-4 h-4" />
              </button>
            </div>

            <div className="cinema-item" style={{ '--stagger': '350ms' }}>
              <button ref={submitRef} id="submitBtn" type="submit" disabled={submitting} className="pill-btn-primary w-full py-3 px-5 text-sm font-semibold cursor-pointer">
                <span id="btnLiquidFill" className="btn-liquid-fill" aria-hidden="true" />
                <canvas id="btnAsciiCanvas" aria-hidden="true" />
                <span id="submitBtnText" className="relative z-[2]">{submitLabel}</span>
              </button>
            </div>
          </form>
        </section>

        <section id="welcomeStage" className={`w-full max-w-sm px-4 flex flex-col items-center text-center space-y-6 ${welcome ? 'welcome-visible' : 'welcome-hidden'}`}>
          <div className="space-y-2">
            <p className="text-base sm:text-lg font-normal tracking-wide text-[#BED2C3]">Bem-vindo,</p>
            <h2 id="welcomeUserName" className="text-5xl sm:text-6xl font-bold tracking-tight text-[#E6EAE3]">{welcome || 'Nome-Removido'}</h2>
          </div>
        </section>
      </main>

      <div className="h-4 relative z-10 pointer-events-none" />
    </div>
  );
}
