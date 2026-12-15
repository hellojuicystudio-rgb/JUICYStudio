import { useState } from 'react';
import DashboardPage from './pages/DashboardPage.jsx';
import { clearSession, readSession } from './lib/session.js';

// Etapa 1: dashboard. A tela de autenticação (OTP, rotação de identidade) entra na etapa 2.
export default function App() {
  const [session, setSession] = useState(() => readSession());
  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0D] text-[#8F968F]">
        <p>Entre para continuar.</p>
      </main>
    );
  }
  const project = session.user?.project ?? null;
  return (
    <main className="min-h-screen bg-[#0B0B0D]">
      <DashboardPage
        project={project}
        members={[]}
        onLogout={() => {
          clearSession();
          setSession(null);
        }}
      />
    </main>
  );
}
