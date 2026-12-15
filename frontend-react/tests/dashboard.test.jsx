import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import DashboardPage from '../src/pages/DashboardPage.jsx';

const project = { name: 'Juice Labs', active: true, created_at: '2026-12-01T00:00:00Z' };
const members = [{ id: '1', display_name: 'Ana', role: 'developer' }];

afterEach(cleanup);

describe('DashboardPage', () => {
  it('mostra projeto e status na visão geral', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Juice Labs' })).toBeTruthy();
    expect(screen.getByText('Ativo')).toBeTruthy();
  });

  it('seção Equipe lista membros e papéis', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Equipe' }));
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('developer')).toBeTruthy();
  });

  it('seção Usuário mostra os dados da sessão', () => {
    render(<DashboardPage project={project} user={{ name: 'Ana', email: 'ana@x.com', role: 'developer' }} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Usuário' }));
    expect(screen.getByText('ana@x.com')).toBeTruthy();
  });

  it('seção Regras mostra só as regras que o sistema aplica', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Regras' }));
    expect(screen.getByText('12 caracteres')).toBeTruthy();
    expect(screen.getByText(/60 segundos/)).toBeTruthy();
  });

  it('não renderiza nenhuma credencial de API', () => {
    const { container } = render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    const text = container.textContent;
    expect(text).not.toMatch(/sk_live|secret|project_key|PROJECT KEY|\.env/i);
  });

  it('mostra estado vazio sem membros e dispara logout', () => {
    const onLogout = vi.fn();
    render(<DashboardPage project={project} members={[]} onLogout={onLogout} />);
    fireEvent.click(screen.getByRole('button', { name: 'Equipe' }));
    expect(screen.getByText('Nenhum membro cadastrado.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(onLogout).toHaveBeenCalledOnce();
  });
});

describe('DashboardPage mobile', () => {
  it('abre e fecha o menu pelo botão do cabeçalho', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Fechar menu' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Configurações do usuário' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(screen.queryByRole('button', { name: 'Fechar menu' })).toBeNull();
  });

  it('escolher uma seção no menu mobile fecha o menu e troca a seção', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const btns = screen.getAllByRole('button', { name: 'Regras' }); fireEvent.click(btns[btns.length - 1]);
    expect(screen.queryByRole('button', { name: 'Fechar menu' })).toBeNull();
    expect(screen.getByText('12 caracteres')).toBeTruthy();
  });

  it('o sino abre o aviso de notificações', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Notificações' }));
    expect(screen.getByText('Nenhuma notificação por enquanto.')).toBeTruthy();
  });

  it('o cabeçalho mobile tem Sair com rótulo próprio', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    expect(screen.getByRole('button', { name: 'Notificações' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sair do painel' })).toBeNull();
  });
});

describe('DashboardPage busca mobile', () => {
  it('expande a busca, filtra seções e abre a escolhida', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    const input = screen.getByRole('searchbox', { name: 'Buscar seção' });
    fireEvent.change(input, { target: { value: 'equi' } });
    fireEvent.click(screen.getByRole('option', { name: 'Equipe' }));
    expect(screen.getByRole('heading', { name: 'Equipe' })).toBeTruthy();
    expect(screen.queryByRole('searchbox', { name: 'Buscar seção' })).toBeNull();
  });

  it('mostra aviso quando nada encontrado e fecha com o botão', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar seção' }), { target: { value: 'xyz' } });
    expect(screen.getByText('Nenhuma seção encontrada.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar busca' }));
    expect(screen.queryByRole('searchbox', { name: 'Buscar seção' })).toBeNull();
  });
});
