import { useState } from 'react';

// Navegação do painel.
// Desktop (md+): barra lateral fixa.
// Mobile: botões redondos flutuantes no topo (menu, título, busca, notificações)
// e um menu que desliza da esquerda, com cantos arredondados à direita.

const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0',
  team: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0m0 0a6 6 0 0 1 8 0',
  rules: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
  plug: 'M9 2v5m6-5v5M7 7h10v4a5 5 0 0 1-10 0zm5 9v6',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3m-5-4l-4-4 4-4m-4 4h11',
  menu: 'M4 7h16M4 12h16M4 17h10',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4',
  close: 'M6 6l12 12M18 6L6 18',
};

function Icon({ name, className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export const SECTIONS = [
  { id: 'overview', label: 'Visão geral', icon: 'home', group: 'Projeto' },
  { id: 'user', label: 'Usuário', icon: 'user', group: 'Projeto' },
  { id: 'team', label: 'Equipe', icon: 'team', group: 'Projeto' },
  { id: 'rules', label: 'Regras', icon: 'rules', group: 'Projeto' },
  { id: 'connectors', label: 'Conectores', icon: 'plug', group: 'Mais' },
];

function NavList({ active, onPick, variant }) {
  const groups = [...new Set(SECTIONS.map((s) => s.group))];
  return (
    <nav aria-label="Seções do painel" className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-xs text-[#6B706B]">{group}</p>
          {SECTIONS.filter((s) => s.group === group).map((s) => {
            const on = active === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onPick(s.id)}
                className={`flex items-center gap-4 rounded-xl px-3 text-left transition ${
                  variant === 'drawer' ? 'py-3 text-base' : 'py-2 text-sm'
                } ${on ? 'bg-[#1f1f23] font-medium text-[#E6EAE3]' : 'text-[#B5BBB5] hover:bg-[#17171b]'}`}
              >
                <Icon name={s.icon} className={variant === 'drawer' ? 'size-5' : 'size-4'} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

const roundBtn = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1d1d20]/90 text-[#E6EAE3] shadow-lg backdrop-blur';

export default function DashboardNav({ active, onChange, projectName, onLogout }) {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pick = (id) => { onChange(id); setOpen(false); };

  const term = query.trim().toLowerCase();
  const results = term ? SECTIONS.filter((s) => s.label.toLowerCase().includes(term)) : [];

  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
  }

  function pickResult(id) {
    closeSearch();
    onChange(id);
  }

  return (
    <>
      {/* Desktop: barra lateral fixa */}
      <aside className="hidden md:flex md:w-56 md:min-h-screen md:flex-col md:gap-6 md:border-r md:border-[#29292F] md:bg-[#0E0E11] md:p-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-[#858B86]">Projeto</p>
          <p className="truncate text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
        </div>
        <NavList active={active} onPick={onChange} variant="side" />
        <button type="button" onClick={onLogout} className="mt-auto rounded-lg px-3 py-2 text-left text-sm text-[#858B86] hover:text-[#E58A8A]">
          Sair
        </button>
      </aside>

      {/* Mobile: cabeçalho flutuante */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-20 items-center gap-2 bg-[#0B0B0D] px-4 pt-3 md:hidden">
        <button type="button" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)} className={roundBtn}>
          <Icon name="menu" />
        </button>

        {searchOpen ? (
          <>
            <input
              type="search"
              autoFocus
              aria-label="Buscar seção"
              placeholder="Buscar seção…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeSearch();
                if (e.key === 'Enter' && results[0]) pickResult(results[0].id);
              }}
              className="h-11 min-w-0 flex-1 rounded-full border border-[#29292F] bg-[#1d1d20]/90 px-4 text-sm text-[#E6EAE3] outline-none placeholder:text-[#6B706B] focus:border-[#BED2C3]"
            />
            <button type="button" aria-label="Fechar busca" onClick={closeSearch} className={roundBtn}>
              <Icon name="close" />
            </button>
          </>
        ) : (
          <>
            <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-[#E6EAE3]">{projectName}</p>
            <button type="button" aria-label="Buscar" aria-expanded={searchOpen} onClick={() => setSearchOpen(true)} className={roundBtn}>
              <Icon name="search" />
            </button>
            <button type="button" aria-label="Notificações" aria-expanded={notifOpen} onClick={() => setNotifOpen((v) => !v)} className={roundBtn}>
              <Icon name="bell" />
            </button>
          </>
        )}
      </header>

      {searchOpen && term && (
        <ul role="listbox" aria-label="Resultados da busca" className="fixed inset-x-4 top-20 z-40 flex flex-col gap-1 rounded-2xl border border-[#29292F] bg-[#111113] p-2 shadow-xl md:hidden">
          {results.length ? results.map((s) => (
            <li key={s.id}>
              <button type="button" role="option" aria-selected="false" onClick={() => pickResult(s.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-[#E6EAE3] hover:bg-[#1f1f23]">
                <Icon name={s.icon} className="size-4" />
                <span>{s.label}</span>
              </button>
            </li>
          )) : (
            <li className="px-3 py-3 text-sm text-[#8F968F]">Nenhuma seção encontrada.</li>
          )}
        </ul>
      )}

      {notifOpen && (
        <div role="status" className="fixed inset-x-4 top-20 z-40 rounded-2xl border border-[#29292F] bg-[#111113] px-4 py-3 text-sm text-[#B5BBB5] shadow-xl md:hidden">
          Nenhuma notificação por enquanto.
        </div>
      )}

      {/* Mobile: menu que desliza da esquerda */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <style>{`@keyframes juicyDrawerIn{from{transform:translateX(-100%)}to{transform:translateX(0)}}@keyframes juicyFadeIn{from{opacity:0}to{opacity:1}}`}</style>
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60"
            style={{ animation: 'juicyFadeIn 200ms ease-out' }}
          />
          <aside
            className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col rounded-r-3xl bg-[#111113] px-5 pb-6 pt-8 shadow-2xl"
            style={{ animation: 'juicyDrawerIn 260ms cubic-bezier(.2,.8,.2,1)' }}
          >
            <p className="px-3 pb-6 font-serif text-2xl text-[#E6EAE3]">JUICYStudio</p>
            <div className="flex-1 overflow-y-auto">
              <NavList active={active} onPick={pick} variant="drawer" />
            </div>
            <div className="flex items-center justify-between pt-4">
              <button type="button" aria-label="Configurações do usuário" onClick={() => pick('user')} className="flex size-12 items-center justify-center rounded-full bg-[#1d1d20] text-[#E6EAE3]">
                <Icon name="user" />
              </button>
              <button type="button" aria-label="Sair" onClick={onLogout} className="flex size-12 items-center justify-center rounded-full bg-[#BED2C3] text-[#0B0B0D]">
                <Icon name="logout" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
