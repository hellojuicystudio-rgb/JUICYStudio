import { fetchCatalog, fetchSiteContent } from '../castro-data/index.js';

export async function renderCastroCatalog(root) {
  if (!root) return;

  root.setAttribute('aria-busy', 'true');
  root.textContent = 'Carregando cardápio…';

  try {
    const [catalog, content] = await Promise.all([fetchCatalog(fetch), fetchSiteContent(fetch)]);
    if (!catalog.menus.length) {
      root.textContent = 'Nenhum cardápio disponível no momento.';
      return;
    }

    root.innerHTML = '';
    for (const menu of catalog.menus) {
      const card = document.createElement('article');
      card.className = 'castro-menu';
      const title = document.createElement('h3');
      title.textContent = menu.name;
      const desc = document.createElement('p');
      desc.textContent = menu.description || '';
      card.append(title, desc);
      root.append(card);
    }

    if (content?.note) {
      const note = document.createElement('p');
      note.textContent = String(content.note);
      root.append(note);
    }
  } catch {
    root.textContent = 'Não foi possível carregar o cardápio agora.';
  } finally {
    root.setAttribute('aria-busy', 'false');
  }
}
