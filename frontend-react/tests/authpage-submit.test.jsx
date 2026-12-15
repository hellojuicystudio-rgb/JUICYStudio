import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor, screen } from '@testing-library/react';

vi.mock('../src/effects/asciiWaves.js', () => ({ initAsciiWavePhysics: vi.fn() }));
vi.mock('../src/effects/buttonLiquid.js', () => ({ initButtonLiquid: vi.fn(() => () => {}) }));
vi.mock('../src/lib/api.js', () => ({ juicyAuth: vi.fn() }));
vi.mock('../src/lib/session.js', () => ({ saveSession: vi.fn() }));

import AuthPage from '../src/pages/AuthPage.jsx';
import { juicyAuth } from '../src/lib/api.js';
import { saveSession } from '../src/lib/session.js';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

function fill(container, email, password) {
  fireEvent.change(container.querySelector('#emailInput'), { target: { value: email } });
  fireEvent.change(container.querySelector('#passwordInput'), { target: { value: password } });
}

describe('AuthPage: submit', () => {
  it('login: identifica, autentica e salva sessão', async () => {
    juicyAuth.mockImplementation(async (path) => {
      if (path.endsWith('/login')) return { session: { access_token: 'T' }, user: { name: 'Ana' } };
      return {};
    });
    const { container } = render(<AuthPage />);
    fill(container, 'ana', 'senha-com-12-chars');
    fireEvent.submit(container.querySelector('#authForm'));

    await waitFor(() => expect(saveSession).toHaveBeenCalledTimes(1));
    expect(juicyAuth).toHaveBeenCalledWith('/api/auth/identify', { identifier: 'ana' });
    expect(juicyAuth).toHaveBeenCalledWith('/api/auth/login', { identifier: 'ana', password: 'senha-com-12-chars' });
  });

  it('erro de API mostra a mensagem no campo de acesso e não salva sessão', async () => {
    juicyAuth.mockRejectedValue(Object.assign(new Error('IDENTIFIER_NOT_FOUND'), { status: 404 }));
    const { container } = render(<AuthPage />);
    fill(container, 'ninguem', 'senha-com-12-chars');
    fireEvent.submit(container.querySelector('#authForm'));

    expect(await screen.findByText('Acesso não encontrado')).toBeTruthy();
    expect(container.querySelector('#emailInput').value).toBe('');
    expect(saveSession).not.toHaveBeenCalled();
  });
});
