import { authRequest, dbRead } from './api.js';

// Carrega projeto e membros do usuário logado. Não expõe credenciais.
export async function loadDashboard(session) {
  const token = session.session.access_token;
  const me = await authRequest('/api/auth/me', { token });
  const user = me.user || session.user;
  if (!user?.project_id) throw new Error('Usuário sem projeto vinculado');

  const id = encodeURIComponent(user.project_id);
  const [projects, members] = await Promise.all([
    dbRead(`projects?select=id,name,slug,active,created_at&id=eq.${id}&limit=1`, token),
    dbRead(`profiles?select=id,display_name,email,role,active&project_id=eq.${id}&order=created_at.asc`, token),
  ]);
  if (!projects[0]) throw new Error('Projeto não encontrado ou sem acesso');

  return { user, project: projects[0], members };
}

// Gera convite de 6 dígitos (válido por 60s). É um código de uso único, não uma chave de API.
export function createTeamInvite(session, role = 'membro') {
  return authRequest('/api/invites/generate', {
    method: 'POST',
    body: { role },
    token: session.session.access_token,
  });
}
