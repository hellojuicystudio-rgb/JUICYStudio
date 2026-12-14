import { describe, it, expect, vi } from 'vitest';
import { fetchSiteContent, fetchCatalog } from '../src/modules/castro-data/index.js';

const ok = (body) => ({ ok: true, json: async () => body });

describe('castro-data', () => {
  it('retorna null quando o conteúdo não está publicado', async () => {
    const f = vi.fn(async () => ok([]));
    expect(await fetchSiteContent(f)).toBeNull();
    expect(f.mock.calls[0][0]).toContain('published=eq.true');
  });

  it('retorna o payload quando publicado', async () => {
    const f = vi.fn(async () => ok([{ payload: { note: 'x' } }]));
    expect(await fetchSiteContent(f)).toEqual({ note: 'x' });
  });

  it('busca só registros ativos no catálogo', async () => {
    const f = vi.fn(async () => ok([]));
    const c = await fetchCatalog(f);
    expect(c).toEqual({ categories: [], menus: [], products: [], menuProducts: [] });
    for (const [url] of f.mock.calls) {
      if (!url.includes('menu_products')) expect(url).toContain('active=eq.true');
    }
  });

  it('lança erro com status quando a resposta falha', async () => {
    const f = vi.fn(async () => ({ ok: false, status: 401 }));
    await expect(fetchSiteContent(f)).rejects.toMatchObject({ status: 401 });
  });
});
