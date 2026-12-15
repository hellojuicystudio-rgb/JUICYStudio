// Barra lateral com as seções do painel. Mesma estrutura do bloco de referência,
// com a paleta do projeto (fundo escuro, destaque #BED2C3).
export const SECTIONS = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'user', label: 'Usuário' },
  { id: 'team', label: 'Equipe' },
  { id: 'rules', label: 'Regras' },
  { id: 'connectors', label: 'Conectores' },
];

export default function DashboardNav({ active, onChange, projectName, onLogout }) {
  return (
    <aside className="flex w-full flex-col gap-6 border-b border-[#29292F] bg-[#0E0E11] p-4 md:w-56 md:border-b-0 md:border-r md:min-h-screen md:p-5">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wider text-[#858B86]">Projeto</p>
        <p className="truncate text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
      </div>
      <nav aria-label="Seções do painel" className="flex flex-wrap gap-1 md:flex-col">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-current={active === s.id ? 'page' : undefined}
            onClick={() => onChange(s.id)}
            className={`rounded-lg px-3 py-2 text-left text-sm transition ${
              active === s.id
                ? 'bg-[#1d1d20] font-medium text-[#E6EAE3]'
                : 'text-[#858B86] hover:bg-[#17171b] hover:text-[#E6EAE3]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>
      <button
        type="button"
        onClick={onLogout}
        className="mt-auto rounded-lg px-3 py-2 text-left text-sm text-[#858B86] hover:text-[#E58A8A]"
      >
        Sair
      </button>
    </aside>
  );
}
