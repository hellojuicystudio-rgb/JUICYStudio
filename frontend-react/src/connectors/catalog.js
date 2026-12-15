// Catálogo de conectores. Cada conector é só descrição: o painel monta as telas a partir dela.
// Adicionar um projeto novo = adicionar um objeto aqui (sem código de tela).
//
// roles: 'owner' (dono, desenvolvedor), 'member' (equipe), 'client' (cliente final).

export const CONNECTORS = [
  {
    id: 'castro',
    name: 'Castro BBQ',
    kind: 'supabase',
    description: 'Cardápio, orçamentos e equipe do buffet.',
    fields: [
      { key: 'url', label: 'Endereço do projeto', type: 'url', placeholder: 'https://seu-projeto.supabase.co', required: true },
      { key: 'publicKey', label: 'Chave pública (anon)', type: 'text', placeholder: 'eyJhbGciOi…', required: true },
    ],
    modules: [
      { id: 'cardapio', label: 'Cardápio', table: 'products', roles: ['owner', 'member'] },
      { id: 'orcamentos', label: 'Orçamentos', table: 'castro_quote_requests', roles: ['owner', 'member'] },
      { id: 'equipe', label: 'Equipe da Castro', table: 'castro_team_members', roles: ['owner'] },
    ],
  },
  {
    id: 'juice',
    name: 'JUICYStudio',
    kind: 'supabase',
    description: 'Projetos e membros da equipe.',
    fields: [
      { key: 'url', label: 'Endereço do projeto', type: 'url', placeholder: 'https://seu-projeto.supabase.co', required: true },
      { key: 'publicKey', label: 'Chave pública (anon)', type: 'text', placeholder: 'eyJhbGciOi…', required: true },
    ],
    modules: [
      { id: 'projetos', label: 'Projetos', table: 'projects', roles: ['owner', 'member'] },
      { id: 'membros', label: 'Membros', table: 'profiles', roles: ['owner'] },
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    kind: 'simulado',
    description: 'Envio de mensagens. Modo de teste: nada sai de verdade.',
    preconfigured: true,
    fields: [
      { key: 'number', label: 'Seu número do WhatsApp', type: 'tel', placeholder: '+55 11 90000-0000', required: true },
    ],
    modules: [
      { id: 'mensagens', label: 'Mensagens', roles: ['owner', 'member', 'client'] },
    ],
  },
];

// Módulos que ainda não estão liberados. Aparecem como "Em breve" para o dono.
export const UPCOMING_MODULES = [
  { id: 'clientes', label: 'Clientes', note: 'Lista de clientes com histórico' },
  { id: 'agenda', label: 'Agenda', note: 'Eventos e reservas' },
  { id: 'relatorios', label: 'Relatórios', note: 'Números do período' },
];

export function getConnector(id) {
  return CONNECTORS.find((c) => c.id === id) ?? null;
}
