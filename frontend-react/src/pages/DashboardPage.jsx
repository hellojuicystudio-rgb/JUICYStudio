import { useState } from 'react';
import BentoGrid from '../components/BentoGrid.jsx';
import ConnectorsPanel from '../components/ConnectorsPanel.jsx';

// Visão geral do projeto. Recebe dados prontos e ações por props (testável).
// Não exibe credenciais: chaves de API ficam fora do front.
export default function DashboardPage({ project, members = [], onLogout, onCreateInvite }) {
  const [invite, setInvite] = useState(null);
  const [inviteError, setInviteError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleInvite() {
    setBusy(true);
    setInviteError('');
    try {
      const result = await onCreateInvite();
      setInvite(result.code ?? null);
      setTimeout(() => setInvite(null), 60000);
    } catch (error) {
      setInviteError(error.message || 'Não foi possível gerar o convite.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-6 md:p-10 text-[#E6EAE3]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{project?.name ?? 'Projeto'}</h1>
          <p className="text-sm text-[#8F968F]">Visão geral</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInvite}
            disabled={busy || !onCreateInvite}
            className="button-invert rounded-full border border-white/15 px-4 py-2 text-sm disabled:opacity-50"
          >
            {busy ? 'Gerando…' : 'Gerar convite'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="button-invert rounded-full border border-white/15 px-4 py-2 text-sm"
          >
            Sair
          </button>
        </div>
      </header>

      <ConnectorsPanel />

      {invite && (
        <div className="field-blur rounded-xl px-4 py-3 text-sm">
          <p className="text-[#8F968F]">Código de convite (expira em 60 segundos)</p>
          <p className="font-mono text-2xl tracking-[0.3em]">{invite}</p>
        </div>
      )}
      {inviteError && <p role="alert" className="text-sm text-red-300">{inviteError}</p>}

      <BentoGrid project={project} members={members} />

      <div className="flex flex-col gap-3">
        <h2 className="font-medium">Equipe</h2>
        {members.length ? (
          <ul className="flex flex-col gap-2">
            {members.map((m) => (
              <li key={m.id} className="field-blur flex items-center justify-between rounded-xl px-4 py-3 text-sm">
                <span>{m.display_name}</span>
                <span className="text-[#8F968F]">{m.role}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#8F968F]">Nenhum membro cadastrado.</p>
        )}
      </div>
    </section>
  );
}
