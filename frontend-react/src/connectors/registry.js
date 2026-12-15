// Monta a navegação e as permissões a partir das conexões ativas.
import { CONNECTORS, UPCOMING_MODULES } from './catalog.js';

export function roleFromUser(user) {
  return user?.role === 'developer' ? 'owner' : 'member';
}

// Módulos de um conector visíveis para um papel.
export function visibleModules(connector, role) {
  return connector.modules.filter((m) => m.roles.includes(role));
}

// Seções do painel: fixas (visão geral, conexões, equipe, regras, conta) + módulos conectados.
export function buildSections(connections, role) {
  const base = [
    { id: 'overview', label: 'Visão geral', icon: 'home', group: 'Projeto' },
    { id: 'connections', label: 'Conexões', icon: 'plug', group: 'Projeto' },
  ];
  const modules = [];
  for (const conn of connections) {
    const connector = CONNECTORS.find((c) => c.id === conn.id);
    if (!connector) continue;
    for (const m of visibleModules(connector, role)) {
      modules.push({
        id: `module:${connector.id}:${m.id}`,
        label: m.label,
        icon: 'box',
        group: connector.name,
        connectorId: connector.id,
        moduleId: m.id,
      });
    }
  }
  const tail = [
    { id: 'team', label: 'Equipe', icon: 'team', group: 'Projeto' },
    { id: 'rules', label: 'Regras', icon: 'rules', group: 'Projeto' },
    { id: 'user', label: 'Conta', icon: 'user', group: 'Projeto' },
  ];
  return [...base, ...modules, ...tail];
}

// Próximos módulos: visíveis só para o dono, sem navegação.
export function upcomingFor(role) {
  return role === 'owner' ? UPCOMING_MODULES : [];
}
