import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';

vi.mock('../src/legacy/modules/ascii-waves/index.js', () => ({ initAsciiWavePhysics: vi.fn() }));
vi.mock('../src/legacy/modules/auth/events.js', () => ({ initAuthEvents: vi.fn() }));
vi.mock('../src/legacy/modules/auth/button-liquid.js', () => ({ initButtonLiquid: vi.fn() }));
vi.mock('../src/legacy/modules/auth/submit.js', () => ({ initAuthSubmit: vi.fn() }));
vi.mock('../src/legacy/modules/loading/index.js', () => ({ startInitialSequence: vi.fn() }));

import AuthPage from '../src/pages/AuthPage.jsx';
import * as ascii from '../src/legacy/modules/ascii-waves/index.js';
import { waitFor } from '@testing-library/react';

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe('AuthPage (port)', () => {
  it('monta os IDs que a animação e a lógica usam', () => {
    const { container } = render(<AuthPage />);
    for (const id of ['asciiRippleCanvas', 'emailInput', 'passwordInput', 'submitBtn', 'codeSlotsRow', 'otpHiddenInput', 'identityLine', 'welcomeStage']) {
      expect(container.querySelector('#' + id), id).not.toBeNull();
    }
    expect(container.querySelectorAll('.code-slot').length).toBe(6);
  });

  it('inicializa a animação uma única vez, depois da montagem', async () => {
    render(<AuthPage />);
    await waitFor(() => expect(ascii.initAsciiWavePhysics).toHaveBeenCalledTimes(1));
  });
});
