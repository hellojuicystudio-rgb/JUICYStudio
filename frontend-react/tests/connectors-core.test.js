import { describe, it, expect, beforeEach } from 'vitest';
import { connect, disconnect, listConnections, validateFields, resetConnections } from '../src/connectors/store.js';
import { buildSections, visibleModules, roleFromUser, upcomingFor } from '../src/connectors/registry.js';
import { CONNECTORS, getConnector } from '../src/connectors/catalog.js';

const castro = getConnector('castro');
const whats = getConnector('whatsapp');

beforeEach(() => resetConnections());

describe('validação de conexão', () => {
  it('exige campos obrigatórios', () => {
    expect(validateFields(castro, {})).toEqual({
      url: 'Preencha este campo.',
      publicKey: 'Preencha este campo.',
    });
  });
  it('recusa endereço sem https', () => {
    const e = validateFields(castro, { url: 'http://x.supabase.co', publicKey: 'k' });
    expect(e.url).toMatch(/https/);
  });
  it('aceita número com DDD e recusa número curto', () => {
    expect(validateFields(whats, { number: '+55 11 90000-0000' })).toEqual({});
    expect(validateFields(whats, { number: '123' }).number).toMatch(/DDD/);
  });
});

describe('conectar e desconectar', () => {
  it('conecta com valores limpos e lista a conexão', () => {
    const r = connect('castro', { url: ' https://p.supabase.co ', publicKey: ' k ' });
    expect(r.ok).toBe(true);
    expect(listConnections()[0].values).toEqual({ url: 'https://p.supabase.co', publicKey: 'k' });
  });
  it('não conecta com campos inválidos', () => {
    const r = connect('castro', { url: 'x', publicKey: '' });
    expect(r.ok).toBe(false);
    expect(listConnections()).toHaveLength(0);
  });
  it('desconecta', () => {
    connect('whatsapp', { number: '+55 11 90000-0000' });
    disconnect('whatsapp');
    expect(listConnections()).toHaveLength(0);
  });
});

describe('navegação adaptativa por papel', () => {
  it('dono vê todos os módulos do conector conectado', () => {
    const sections = buildSections([{ id: 'castro' }], 'owner');
    expect(sections.map((s) => s.id)).toEqual([
      'overview', 'connections',
      'module:castro:cardapio', 'module:castro:orcamentos', 'module:castro:equipe',
      'team', 'rules', 'user',
    ]);
  });
  it('membro não vê módulos restritos ao dono', () => {
    const sections = buildSections([{ id: 'castro' }], 'member');
    expect(sections.some((s) => s.id === 'module:castro:equipe')).toBe(false);
    expect(sections.some((s) => s.id === 'module:castro:cardapio')).toBe(true);
  });
  it('sem conexão, só as seções fixas', () => {
    expect(buildSections([], 'owner').map((s) => s.id)).toEqual(['overview', 'connections', 'team', 'rules', 'user']);
  });
  it('cliente vê só o que é liberado para ele (WhatsApp)', () => {
    expect(visibleModules(whats, 'client').map((m) => m.id)).toEqual(['mensagens']);
    expect(visibleModules(castro, 'client')).toEqual([]);
  });
  it('papel vem do usuário da sessão', () => {
    expect(roleFromUser({ role: 'developer' })).toBe('owner');
    expect(roleFromUser({ role: 'membro' })).toBe('member');
  });
  it('próximos módulos aparecem só para o dono', () => {
    expect(upcomingFor('owner').length).toBeGreaterThan(0);
    expect(upcomingFor('member')).toEqual([]);
  });
  it('todo conector tem pelo menos um módulo e campos', () => {
    for (const c of CONNECTORS) {
      expect(c.modules.length).toBeGreaterThan(0);
      expect(c.fields.length).toBeGreaterThan(0);
    }
  });
});
