// Visão geral do projeto. Recebe dados prontos (sem chamadas diretas), para ser testável.
// Não exibe nenhuma credencial: chaves de API ficam fora do front.
export default function DashboardPage({ project, members, onLogout }) {
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-6 md:p-10 text-[#E6EAE3]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{project?.name ?? 'Projeto'}</h1>
          <p className="text-sm text-[#8F968F]">Visão geral</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="button-invert rounded-full border border-white/15 px-4 py-2 text-sm"
        >
          Sair
        </button>
      </header>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="field-blur rounded-xl px-4 py-3">
          <p className="text-xs text-[#8F968F]">Status</p>
          <p className="text-lg font-medium">{project?.active ? 'Ativo' : 'Pausado'}</p>
        </div>
        <div className="field-blur rounded-xl px-4 py-3">
          <p className="text-xs text-[#8F968F]">Membros</p>
          <p className="text-lg font-medium">{members?.length ?? 0}</p>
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
        {members?.length ? (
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
