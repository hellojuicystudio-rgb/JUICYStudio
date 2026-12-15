import { useState } from 'react';

// Navegação do painel.
// Desktop (md+): barra lateral fixa.
// Mobile: cabeçalho flutuante com cantos arredondados (como o do chat) e um menu
// que abre a barra lateral por cima do conteúdo.
export const SECTIONS = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'user', label: 'Usuário' },
  { id: 'team', label: 'Equipe' },
  { id: 'rules', label: 'Regras' },
  { id: 'connectors', label: 'Conectores' },
];

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="14" y2="17" />
    </svg>
  );
}

function NavList({ active, onPick }) {
  return (
    <nav aria-label="Seções do painel" className="flex flex-col gap-1">
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-current={active === s.id ? 'page' : undefined}
          onClick={() => onPick(s.id)}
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
  );
}


export default function DashboardNav({ active, onChange, projectName, onLogout }) {
  const [open, setOpen] = useState(false);
  const pick = (id) => { onChange(id); setOpen(false); };

  return (
    <>
      {/* Desktop: barra lateral fixa */}
      <aside className="hidden md:flex md:w-56 md:min-h-screen md:flex-col md:gap-6 md:border-r md:border-[#29292F] md:bg-[#0E0E11] md:p-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-[#858B86]">Projeto</p>
          <p className="truncate text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
        </div>
        <NavList active={active} onPick={onChange} />
        <button type="button" onClick={onLogout} className="mt-auto rounded-lg px-3 py-2 text-left text-sm text-[#858B86] hover:text-[#E58A8A]">
          Sair
        </button>
      </aside>

      {/* Mobile: cabeçalho flutuante arredondado */}
      <header className="fixed inset-x-3 top-3 z-40 flex items-center justify-between gap-2 rounded-2xl border border-[#29292F] bg-[#111114]/85 px-2 py-2 backdrop-blur-md md:hidden">
        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="flex size-10 items-center justify-center rounded-xl text-[#E6EAE3] hover:bg-[#1d1d20]"
        >
          <MenuIcon />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
        <button
          type="button"
          aria-label="Sair do painel"
          onClick={onLogout}
          className="rounded-xl px-3 py-2 text-xs text-[#858B86] hover:text-[#E58A8A]"
        >
          Sair
        </button>
      </header>

      {/* Mobile: menu deslizante por cima do conteúdo */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Fechar menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60" />
          <aside className="absolute inset-y-3 left-3 flex w-64 flex-col gap-6 rounded-2xl border border-[#29292F] bg-[#0E0E11] p-5 shadow-2xl">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-[#858B86]">Projeto</p>
              <p className="truncate text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
            </div>
            <NavList active={active} onPick={pick} />
          </aside>
        </div>
      )}
    </>
  );
}
