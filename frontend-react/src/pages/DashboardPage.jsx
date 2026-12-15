import { useEffect, useMemo, useState } from 'react';
import BentoGrid from '../components/BentoGrid.jsx';
import ConnectionsPage from '../components/ConnectionsPage.jsx';
import DashboardNav from '../components/DashboardNav.jsx';
import ModuleView from '../components/ModuleView.jsx';
import { listConnections, subscribe } from '../connectors/store.js';
import { buildSections, roleFromUser, upcomingFor } from '../connectors/registry.js';

// Painel adaptativo: as seções saem das conexões ativas e do papel de quem entra.
export default function DashboardPage({ project, user = null, members = [], onLogout, onCreateInvite }) {
  const [section, setSection] = useState('overview');
  const [connections, setConnections] = useState(listConnections());
  const [invite, setInvite] = useState(null);
  const [inviteError, setInviteError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => subscribe(setConnections), []);

  const role = roleFromUser(user);
  const sections = useMemo(() => buildSections(connections, role), [connections, role]);
  const current = sections.find((s) => s.id === section) ?? sections[0];
  const soon = upcomingFor(role);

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
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#0B0B0D] text-[#E6EAE3] md:static md:min-h-screen md:flex-row">
      <style>{`@keyframes juicySection{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>
      <DashboardNav sections={sections} active={current.id} onChange={setSection} projectName={project?.name ?? 'Projeto'} onLogout={onLogout} />

      <section className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col gap-8 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mt-20 rounded-t-[28px] border-t border-[#29292F] bg-[#111113] px-5 pb-10 pt-6 md:mt-0 md:rounded-none md:border-0 md:bg-transparent md:p-10">
        <div key={current.id} style={{ animation: 'juicySection 240ms cubic-bezier(.2,.8,.2,1)' }} className="flex flex-col gap-8">
          {current.id === 'overview' && (
            <>
              <header className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">{project?.name ?? 'Projeto'}</h1>
                <p className="text-sm text-[#8F968F]">Visão geral</p>
              </header>
              <BentoGrid project={project} members={members} />
            </>
          )}

          {current.id === 'connections' && (
            <ConnectionsPage connections={connections} role={role} />
          )}

          {current.connectorId && (
            <>
              <header className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-[#858B86]">{current.group}</p>
                <h1 className="text-2xl font-semibold tracking-tight">{current.label}</h1>
              </header>
              <ModuleView connectorId={current.connectorId} moduleId={current.moduleId} />
            </>
          )}

          {current.id === 'user' && (
            <>
              <header className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">Conta</h1>
                <p className="text-sm text-[#8F968F]">Seus dados de acesso</p>
              </header>
              <dl className="grid gap-4 rounded-xl border border-[#29292F] bg-[#111114] p-6 text-sm sm:grid-cols-2">
                <div><dt className="text-[#858B86]">Nome</dt><dd>{user?.name ?? user?.display_name ?? '—'}</dd></div>
                <div><dt className="text-[#858B86]">E-mail</dt><dd>{user?.email ?? '—'}</dd></div>
                <div><dt className="text-[#858B86]">Papel</dt><dd>{user?.role ?? '—'}</dd></div>
                <div><dt className="text-[#858B86]">Projeto</dt><dd>{project?.name ?? '—'}</dd></div>
              </dl>
              <p className="text-xs text-[#5E665F]">Alterar nome e senha ainda não está disponível nesta versão de teste.</p>
            </>
          )}

          {current.id === 'team' && (
            <>
              <header className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <h1 className="text-2xl font-semibold tracking-tight">Equipe</h1>
                  <p className="text-sm text-[#8F968F]">Membros do projeto {project?.name}</p>
                </div>
                <button type="button" onClick={handleInvite} disabled={busy || !onCreateInvite} className="rounded-full border border-[#29292F] px-4 py-2 text-sm hover:border-[#BED2C3] disabled:opacity-50">
                  {busy ? 'Gerando…' : 'Gerar convite'}
                </button>
              </header>
              {invite && (
                <div className="rounded-xl border border-[#BED2C3]/40 bg-[#111113] px-4 py-3 text-sm">
                  <p className="text-[#8F968F]">Código de convite (expira em 60 segundos)</p>
                  <p className="font-mono text-2xl tracking-[0.3em]">{invite}</p>
                </div>
              )}
              {inviteError && <p role="alert" className="text-sm text-[#E58A8A]">{inviteError}</p>}
              {members.length ? (
                <ul className="flex flex-col gap-2">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between rounded-xl border border-[#29292F] bg-[#111113] px-4 py-3 text-sm">
                      <span>{m.display_name}</span>
                      <span className="text-[#8F968F]">{m.role}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#8F968F]">Nenhum membro cadastrado.</p>
              )}
            </>
          )}

          {current.id === 'rules' && (
            <>
              <header className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">Regras</h1>
                <p className="text-sm text-[#8F968F]">Regras que o sistema aplica hoje</p>
              </header>
              <ul className="divide-y divide-[#29292F] rounded-xl border border-[#29292F] bg-[#111113] text-sm">
                <li className="flex justify-between gap-4 px-5 py-4"><span>Senha mínima</span><span className="text-[#8F968F]">12 caracteres</span></li>
                <li className="flex justify-between gap-4 px-5 py-4"><span>Convite de equipe</span><span className="text-[#8F968F]">Código de 6 dígitos, válido por 60 segundos</span></li>
                <li className="flex justify-between gap-4 px-5 py-4"><span>Acesso</span><span className="text-[#8F968F]">E-mail, nome ou ID do usuário</span></li>
              </ul>
            </>
          )}

          {soon.length > 0 && current.id === 'overview' && (
            <p className="text-xs text-[#5E665F]">Em breve: {soon.map((m) => m.label).join(', ')}.</p>
          )}
        </div>
      </section>
    </div>
  );
}
