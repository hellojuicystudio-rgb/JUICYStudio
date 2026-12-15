import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';

vi.mock('../src/effects/asciiWaves.js', () => ({ initAsciiWavePhysics: vi.fn() }));
vi.mock('../src/effects/buttonLiquid.js', () => ({ initButtonLiquid: vi.fn(() => () => {}) }));

import AuthPage from '../src/pages/AuthPage.jsx';
import * as ascii from '../src/effects/asciiWaves.js';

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
