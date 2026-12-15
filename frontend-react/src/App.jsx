import { useEffect, useState } from 'react';
import LoginPuroPage from './pages/LoginPuroPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import { clearSession, readSession } from './lib/session.js';
import { createTeamInvite, loadDashboard } from './lib/dashboardData.js';

export default function App() {
  const [session, setSession] = useState(() => readSession());
  const [state, setState] = useState({ status: 'idle', data: null, error: '' });

  useEffect(() => {
    const onAuthenticated = () => setSession(readSession());
    window.addEventListener('juicy:authenticated', onAuthenticated);
    return () => window.removeEventListener('juicy:authenticated', onAuthenticated);
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setState({ status: 'loading', data: null, error: '' });
    loadDashboard(session)
      .then((data) => !cancelled && setState({ status: 'ready', data, error: '' }))
      .catch((error) => !cancelled && setState({ status: 'error', data: null, error: error.message }));
    return () => { cancelled = true; };
  }, [session]);

  if (!session) return <LoginPuroPage />;

  if (state.status === 'error') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0B0B0D] text-[#8F968F]">
        <p role="alert">Não foi possível carregar o painel: {state.error}</p>
        <button type="button" className="rounded-full border border-white/15 px-4 py-2 text-sm"
          onClick={() => { clearSession(); setSession(null); }}>
          Sair
        </button>
      </main>
    );
  }

  if (state.status !== 'ready') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0D] text-[#8F968F]">
        <p>Carregando…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B0D]">
      <DashboardPage
        project={state.data.project}
        user={state.data.user}
        members={state.data.members}
        onCreateInvite={() => createTeamInvite(session)}
        onLogout={() => { clearSession(); setSession(null); }}
      />
    </main>
  );
}
