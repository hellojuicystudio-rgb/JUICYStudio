import { useState } from 'react';
import { juicyAuth } from '../lib/api.js';
import { saveSession } from '../lib/session.js';
import { messageFor } from '../auth/messages.js';

// Login "puro": identificador + senha. Sem OTP, sem convite, sem animações.
// Serve para isolar problemas. O OTP e as animações voltam depois, em outra página.
export default function LoginPuroPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    const id = identifier.trim();
    if (!id) return setError(['Informe seu acesso', 'E-mail, nome ou ID']);
    if (!password) return setError(['Falta sua senha', 'Digite sua senha']);

    setBusy(true);
    try {
      await juicyAuth('/api/auth/identify', { identifier: id });
      const result = await juicyAuth('/api/auth/login', { identifier: id, password });
      if (!result?.session?.access_token || !result?.user) throw new Error('SESSION_CREATION_FAILED');
      saveSession(result.session, result.user);
      window.dispatchEvent(new CustomEvent('juicy:authenticated'));
    } catch (err) {
      setError(messageFor(err.message));
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0B0D] px-4 text-[#E6EAE3]">
      <section id="authCardWrap" className="auth-visible w-full max-w-sm space-y-5">
        <h1 className="text-center text-3xl font-bold tracking-tight">JUICYStudio</h1>
        <form id="authForm" className="space-y-3" onSubmit={onSubmit} noValidate>
          <label className="block">
            <span className="sr-only">E-mail, nome ou ID</span>
            <input
              id="emailInput"
              type="text"
              autoComplete="username"
              placeholder="E-mail, nome ou ID"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm outline-none focus:border-[#BED2C3]"
            />
          </label>
          <label className="block">
            <span className="sr-only">Senha</span>
            <input
              id="passwordInput"
              type="password"
              autoComplete="current-password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm outline-none focus:border-[#BED2C3]"
            />
          </label>
          <button
            id="submitBtn"
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[#BED2C3] py-3 text-sm font-semibold text-[#0B0B0D] disabled:opacity-60"
          >
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        {error && (
          <div role="alert" className="text-center text-sm">
            <p className="text-[#E58A8A]">{error[0]}</p>
            <p className="text-[#8F968F]">{error[1]}</p>
          </div>
        )}
      </section>
    </main>
  );
}
