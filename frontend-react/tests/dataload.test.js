import { describe, it, expect, vi, afterEach } from 'vitest';
import { loadDashboard, createTeamInvite } from '../src/lib/dashboardData.js';

const session = { session: { access_token: 'TOKEN_TESTE' }, user: {} };

afterEach(() => vi.restoreAllMocks());

function mockFetch(routes) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) return { ok: false, status: 404, json: async () => ({ error: 'NOT_MOCKED' }) };
    const r = routes[key];
    return { ok: r.ok ?? true, status: r.status ?? 200, json: async () => r.body };
  });
}

describe('loadDashboard', () => {
  it('carrega projeto e membros com o token do usuário', async () => {
    const spy = mockFetch({
      '/api/auth/me': { body: { user: { id: 'u1', project_id: 'p1', email: 'ana@example.com', role: 'developer' } } },
      '/rest/v1/projects': { body: [{ id: 'p1', name: 'Juice', active: true, created_at: '2026-12-01' }] },
      '/rest/v1/profiles': { body: [{ id: 'u1', display_name: 'Ana', role: 'developer', active: true }] },
    });
    const data = await loadDashboard(session);
    expect(data.project.name).toBe('Juice');
    expect(data.members).toHaveLength(1);
    const authHeaders = spy.mock.calls.map(([, opts]) => opts?.headers?.Authorization);
    expect(authHeaders.every((h) => h === 'Bearer TOKEN_TESTE')).toBe(true);
  });

  it('falha quando o usuário não tem projeto', async () => {
    mockFetch({ '/api/auth/me': { body: { user: { id: 'u1', project_id: null } } } });
    await expect(loadDashboard(session)).rejects.toThrow('Usuário sem projeto vinculado');
  });

  it('falha quando o projeto não é visível (RLS)', async () => {
    mockFetch({
      '/api/auth/me': { body: { user: { id: 'u1', project_id: 'p1' } } },
      '/rest/v1/projects': { body: [] },
      '/rest/v1/profiles': { body: [] },
    });
    await expect(loadDashboard(session)).rejects.toThrow('Projeto não encontrado ou sem acesso');
  });
});

describe('createTeamInvite', () => {
  it('envia role membro e devolve o código', async () => {
    const spy = mockFetch({ '/api/invites/generate': { body: { code: '123456' } } });
    const result = await createTeamInvite(session);
    expect(result.code).toBe('123456');
    expect(JSON.parse(spy.mock.calls[0][1].body)).toEqual({ role: 'membro' });
  });
});
