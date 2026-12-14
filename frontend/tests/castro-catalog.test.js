import { beforeEach, describe, expect, it, vi } from 'vitest';

const { fetchCatalog, fetchSiteContent } = vi.hoisted(() => ({
  fetchCatalog: vi.fn(),
  fetchSiteContent: vi.fn(),
}));

vi.mock('../src/modules/castro-data/index.js', () => ({
  fetchCatalog,
  fetchSiteContent,
}));

import { renderCastroCatalog } from '../src/modules/castro-catalog/index.js';

describe('página pública do catálogo Castro', () => {
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    root = document.createElement('main');
    root.setAttribute('aria-busy', 'true');
  });

  it('renderiza cardápios e conteúdo publicado como texto seguro', async () => {
    fetchCatalog.mockResolvedValue({
      categories: [],
      menus: [{ name: '<script>não executar</script>', description: 'Descrição do menu' }],
      products: [],
      menuProducts: [],
    });
    fetchSiteContent.mockResolvedValue({ note: 'Informação publicada' });

    await renderCastroCatalog(root);

    expect(root.querySelector('h3').textContent).toBe('<script>não executar</script>');
    expect(root.querySelector('script')).toBeNull();
    expect(root.textContent).toContain('Descrição do menu');
    expect(root.textContent).toContain('Informação publicada');
    expect(root.getAttribute('aria-busy')).toBe('false');
  });

  it('mostra estado vazio quando não há menus ativos', async () => {
    fetchCatalog.mockResolvedValue({ categories: [], menus: [], products: [], menuProducts: [] });
    fetchSiteContent.mockResolvedValue(null);

    await renderCastroCatalog(root);

    expect(root.textContent).toBe('Nenhum cardápio disponível no momento.');
    expect(root.getAttribute('aria-busy')).toBe('false');
  });

  it('mostra mensagem de indisponibilidade quando a API falha', async () => {
    fetchCatalog.mockRejectedValue(new Error('offline'));

    await renderCastroCatalog(root);

    expect(root.textContent).toBe('Não foi possível carregar o cardápio agora.');
    expect(root.getAttribute('aria-busy')).toBe('false');
  });
});
