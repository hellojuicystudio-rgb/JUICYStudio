import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import BentoGrid from '../src/components/BentoGrid.jsx';

afterEach(cleanup);

describe('BentoGrid', () => {
  it('mostra status, acesso e contagem de equipe com dados reais', () => {
    render(<BentoGrid project={{ name: 'Juice', active: true }} members={[{ display_name: 'Ana' }, { display_name: 'Bruno' }]} />);
    expect(screen.getByText('Ativo')).toBeTruthy();
    expect(screen.getByText('2 membros')).toBeTruthy();
    expect(screen.getByText(/Convites de uso único/)).toBeTruthy();
  });

  it('não usa imagens externas nem afirmações de compliance', () => {
    const { container } = render(<BentoGrid project={{ name: 'Juice', active: false }} members={[]} />);
    expect(container.querySelectorAll('img').length).toBe(0);
    expect(container.textContent).not.toMatch(/SOC2|Bank-grade|Sarah|Alex/);
    expect(screen.getByText('Pausado')).toBeTruthy();
  });
});
