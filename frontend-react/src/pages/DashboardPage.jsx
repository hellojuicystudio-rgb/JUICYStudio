import { useState } from 'react';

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

      {invite && (
        <div className="field-blur rounded-xl px-4 py-3 text-sm">
          <p className="text-[#8F968F]">Código de convite (expira em 60 segundos)</p>
          <p className="font-mono text-2xl tracking-[0.3em]">{invite}</p>
        </div>
      )}
      {inviteError && <p role="alert" className="text-sm text-red-300">{inviteError}</p>}

      <div className="grid gap-3 md:grid-cols-3">
        <div className="field-blur rounded-xl px-4 py-3">
          <p className="text-xs text-[#8F968F]">Status</p>
          <p className="text-lg font-medium">{project?.active ? 'Ativo' : 'Pausado'}</p>
        </div>
        <div className="field-blur rounded-xl px-4 py-3">
          <p className="text-xs text-[#8F968F]">Membros</p>
          <p className="text-lg font-medium">{members.length}</p>
        </div>
        <div className="field-blur rounded-xl px-4 py-3">
          <p className="text-xs text-[#8F968F]">Criado em</p>
          <p className="text-lg font-medium">
            {project?.created_at ? new Date(project.created_at).toLocaleDateString('pt-BR') : '—'}
          </p>
        </div>
      </div>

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
