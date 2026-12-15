import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../src/legacy/modules/ascii-waves/index.js', () => ({ initAsciiWavePhysics: vi.fn() }));
vi.mock('../src/legacy/modules/auth/events.js', () => ({ initAuthEvents: vi.fn() }));
vi.mock('../src/legacy/modules/auth/button-liquid.js', () => ({ initButtonLiquid: vi.fn() }));
vi.mock('../src/legacy/modules/loading/index.js', () => ({ startInitialSequence: vi.fn(), runPostLoginSequence: vi.fn() }));
vi.mock('../src/legacy/modules/auth/hints.js', () => ({ showInputError: vi.fn() }));
vi.mock('../src/legacy/lib/api.js', () => ({ juicyAuth: vi.fn() }));
vi.mock('../src/legacy/lib/session.js', () => ({ saveSession: vi.fn() }));

import AuthPage from '../src/pages/AuthPage.jsx';
import { juicyAuth } from '../src/legacy/lib/api.js';
import { saveSession } from '../src/legacy/lib/session.js';
import { runPostLoginSequence } from '../src/legacy/modules/loading/index.js';
import { showInputError } from '../src/legacy/modules/auth/hints.js';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('AuthPage: submit via submitAuth', () => {
  it('login: identifica, autentica, salva sessão e inicia a sequência', async () => {
    juicyAuth.mockImplementation(async (path) => {
      if (path.endsWith('/login')) return { session: { access_token: 'T' }, user: { name: 'Ana' } };
      return {};
    });
    const { container } = render(<AuthPage />);
    container.querySelector('#emailInput').value = 'ana';
    container.querySelector('#passwordInput').value = 'senha-com-12-chars';
    fireEvent.submit(container.querySelector('#authForm'));

    await waitFor(() => expect(saveSession).toHaveBeenCalledTimes(1));
    expect(juicyAuth).toHaveBeenCalledWith('/api/auth/identify', { identifier: 'ana' });
    expect(juicyAuth).toHaveBeenCalledWith('/api/auth/login', { identifier: 'ana', password: 'senha-com-12-chars' });
    expect(runPostLoginSequence).toHaveBeenCalledWith({ name: 'Ana' });
  });

  it('erro de API vai para o campo certo e não salva sessão', async () => {
    juicyAuth.mockRejectedValue(Object.assign(new Error('IDENTIFIER_NOT_FOUND'), { status: 404 }));
    const { container } = render(<AuthPage />);
    container.querySelector('#emailInput').value = 'ninguem';
    container.querySelector('#passwordInput').value = 'senha-com-12-chars';
    fireEvent.submit(container.querySelector('#authForm'));

    await waitFor(() => expect(showInputError).toHaveBeenCalled());
    expect(showInputError.mock.calls[0][0]).toBe('email');
    expect(saveSession).not.toHaveBeenCalled();
  });
});
