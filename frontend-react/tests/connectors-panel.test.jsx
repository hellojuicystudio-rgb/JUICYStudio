import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import ConnectorsPanel, { CASTRO_TABLES } from '../src/components/ConnectorsPanel.jsx';

afterEach(cleanup);

describe('ConnectorsPanel', () => {
  it('mostra os seletores e campos, com as tabelas da Castro', () => {
    const { container } = render(<ConnectorsPanel />);
    const options = [...container.querySelectorAll('#connectorTable option')].map((o) => o.value);
    expect(options).toEqual(CASTRO_TABLES);
    expect(container.querySelector('#connectorEndpoint')).not.toBeNull();
    expect(container.querySelector('#otpToggle')).not.toBeNull();
  });

  it('validade do OTP só fica ativa com o OTP ligado', () => {
    const { container } = render(<ConnectorsPanel />);
    expect(container.querySelector('#otpTtl').disabled).toBe(true);
    fireEvent.click(container.querySelector('#otpToggle'));
    expect(container.querySelector('#otpTtl').disabled).toBe(false);
  });

  it('o botão de conexão fica desativado e não há chave no formulário', () => {
    const { container } = render(<ConnectorsPanel />);
    expect(container.querySelector('#connectBtn').disabled).toBe(true);
    expect(container.querySelector('input[type="password"]')).toBeNull();
  });
});
