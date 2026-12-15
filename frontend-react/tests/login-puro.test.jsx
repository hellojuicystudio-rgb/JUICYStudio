import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';

vi.mock('../src/lib/api.js', () => ({ juicyAuth: vi.fn() }));
vi.mock('../src/lib/session.js', () => ({ saveSession: vi.fn() }));

import LoginPuroPage from '../src/pages/LoginPuroPage.jsx';
import { juicyAuth } from '../src/lib/api.js';
import { saveSession } from '../src/lib/session.js';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

function type(container, id, value) {
  fireEvent.change(container.querySelector(id), { target: { value } });
}

describe('LoginPuroPage', () => {
  it('pede acesso e senha antes de chamar a API', () => {
    const { container } = render(<LoginPuroPage />);
    fireEvent.submit(container.querySelector('#authForm'));
    expect(screen.getByText('Informe seu acesso')).toBeTruthy();
    expect(juicyAuth).not.toHaveBeenCalled();
  });

  it('identifica, faz login e salva a sessão', async () => {
    juicyAuth.mockImplementation(async (path) =>
      path.endsWith('/login') ? { session: { access_token: 'T' }, user: { name: 'Ana' } } : {});
    const { container } = render(<LoginPuroPage />);
    type(container, '#emailInput', 'ana');
    type(container, '#passwordInput', 'senha-com-12-chars');
    fireEvent.submit(container.querySelector('#authForm'));
    await waitFor(() => expect(saveSession).toHaveBeenCalledTimes(1));
    expect(juicyAuth).toHaveBeenNthCalledWith(1, '/api/auth/identify', { identifier: 'ana' });
    expect(juicyAuth).toHaveBeenNthCalledWith(2, '/api/auth/login', { identifier: 'ana', password: 'senha-com-12-chars' });
  });

  it('erro de credencial mostra a mensagem e limpa a senha', async () => {
    juicyAuth.mockImplementation(async (path) => {
      if (path.endsWith('/login')) throw new Error('INVALID_CREDENTIALS');
      return {};
    });
    const { container } = render(<LoginPuroPage />);
    type(container, '#emailInput', 'ana');
    type(container, '#passwordInput', 'errada-com-12-chars');
    fireEvent.submit(container.querySelector('#authForm'));
    expect(await screen.findByText('Acesso não autorizado')).toBeTruthy();
    expect(container.querySelector('#passwordInput').value).toBe('');
    expect(saveSession).not.toHaveBeenCalled();
  });
});
