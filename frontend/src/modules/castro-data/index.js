import { castroGet } from './client.js';

// Conteúdo do site (textos, imagens, etc.). Retorna null se nada estiver publicado.
export async function fetchSiteContent(fetchImpl) {
  const rows = await castroGet(
    'castro_site_content?select=payload,updated_at&id=eq.main&published=eq.true&limit=1',
    fetchImpl,
  );
  return rows[0]?.payload ?? null;
}

// Cardápio público: categorias, menus, produtos e vínculos. Só registros ativos/disponíveis.
export async function fetchCatalog(fetchImpl) {
  const [categories, menus, products, menuProducts] = await Promise.all([
    castroGet('categories?select=id,name,title,subtitle,display_order&active=eq.true&order=display_order.asc', fetchImpl),
    castroGet('menus?select=id,name,description,ideal_for,structure,image_url,price_per_person,price_status,display_order&active=eq.true&order=display_order.asc', fetchImpl),
    castroGet('products?select=id,category_id,name,description,featured,image_path,display_order&active=eq.true&available=eq.true&order=display_order.asc', fetchImpl),
    castroGet('menu_products?select=menu_id,product_id,display_order&order=display_order.asc', fetchImpl),
  ]);
  return { categories, menus, products, menuProducts };
}
