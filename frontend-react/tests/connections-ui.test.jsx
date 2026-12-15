import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import ConnectionsPage from '../src/components/ConnectionsPage.jsx';
import { WhatsAppModule } from '../src/components/ModuleView.jsx';
import { resetConnections, listConnections } from '../src/connectors/store.js';

beforeEach(() => resetConnections());
afterEach(cleanup);

describe('ConnectionsPage', () => {
  it('conecta o WhatsApp pelo formulário e marca como conectado', () => {
    const { container, rerender } = render(<ConnectionsPage connections={[]} role="owner" />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Conectar meu número' })[0]);
    fireEvent.change(container.querySelector('input[type="tel"]'), { target: { value: '+55 11 90000-0000' } });
    fireEvent.click(container.querySelector('form button[type="submit"]'));
    expect(listConnections().map((c) => c.id)).toEqual(['whatsapp']);
    rerender(<ConnectionsPage connections={listConnections()} role="owner" />);
    expect(screen.getByText('Conectado')).toBeTruthy();
  });

  it('mostra erro de campo inválido e não conecta', () => {
    const { container } = render(<ConnectionsPage connections={[]} role="owner" />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Conectar meu número' })[0]);
    fireEvent.change(container.querySelector('input[type="tel"]'), { target: { value: '12' } });
    fireEvent.click(container.querySelector('form button[type="submit"]'));
    expect(screen.getByRole('alert').textContent).toMatch(/DDD/);
    expect(listConnections()).toHaveLength(0);
  });

  it('mostra próximos módulos só para o dono', () => {
    const { unmount } = render(<ConnectionsPage connections={[]} role="owner" />);
    expect(screen.getByText('Em breve')).toBeTruthy();
    unmount();
    render(<ConnectionsPage connections={[]} role="member" />);
    expect(screen.queryByText('Em breve')).toBeNull();
  });
});

describe('WhatsAppModule (simulado)', () => {
  it('envia para a lista local marcada como simulado', () => {
    const { container } = render(<WhatsAppModule />);
    fireEvent.change(container.querySelector('input[aria-label="Mensagem"]'), { target: { value: 'Oi, tudo bem?' } });
    fireEvent.submit(container.querySelector('form'));
    expect(screen.getByText('Oi, tudo bem?')).toBeTruthy();
    expect(screen.getByText('simulado')).toBeTruthy();
  });
});
