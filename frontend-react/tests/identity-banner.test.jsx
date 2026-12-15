import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import IdentityBanner from '../src/components/IdentityBanner.jsx';
import { identityView, DEFAULT_IDENTITY_TEXT } from '../src/auth/identityView.js';

afterEach(cleanup);

describe('identityView', () => {
  it('sem usuário mostra o texto padrão', () => {
    expect(identityView(null).text).toBe(DEFAULT_IDENTITY_TEXT);
  });
  it('com usuário monta as partes, sem HTML', () => {
    const v = identityView({ role: 'membro', name: '<img src=x onerror=alert(1)>' });
    expect(v.parts.map((p) => p.text).join(' ')).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('IdentityBanner', () => {
  it('mostra o texto padrão sem usuário', () => {
    render(<IdentityBanner />);
    expect(screen.getByText(DEFAULT_IDENTITY_TEXT)).toBeTruthy();
  });
  it('mostra "Entrar como" com papel e nome', () => {
    render(<IdentityBanner user={{ role: 'developer', name: 'Ana' }} />);
    expect(screen.getByText('Entrar como')).toBeTruthy();
    expect(screen.getByText('developer')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
  });
  it('renderiza nome malicioso como texto, sem criar elementos', () => {
    const { container } = render(<IdentityBanner user={{ role: 'membro', name: '<b>x</b>' }} />);
    expect(screen.getByText('<b>x</b>')).toBeTruthy();
    expect(container.querySelector('b')).toBeNull();
  });
});
