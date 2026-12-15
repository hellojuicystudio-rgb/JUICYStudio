import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import DashboardPage from '../src/pages/DashboardPage.jsx';

const project = { name: 'Juice Labs', active: true, created_at: '2026-12-01T00:00:00Z' };
const members = [{ id: '1', display_name: 'Ana', role: 'developer' }];

afterEach(cleanup);

describe('DashboardPage', () => {
  it('mostra projeto, status e membros', () => {
    render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Juice Labs' })).toBeTruthy();
    expect(screen.getByText('Ativo')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('developer')).toBeTruthy();
  });

  it('não renderiza nenhuma credencial de API', () => {
    const { container } = render(<DashboardPage project={project} members={members} onLogout={() => {}} />);
    const text = container.textContent;
    expect(text).not.toMatch(/sk_live|secret|project_key|PROJECT KEY|\.env/i);
  });

  it('mostra estado vazio sem membros e dispara logout', () => {
    const onLogout = vi.fn();
    render(<DashboardPage project={project} members={[]} onLogout={onLogout} />);
    expect(screen.getByText('Nenhum membro cadastrado.')).toBeTruthy();
    screen.getByRole('button', { name: 'Sair' }).click();
    expect(onLogout).toHaveBeenCalledOnce();
  });
});
