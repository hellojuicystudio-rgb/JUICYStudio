# Módulo castro-data

Leitura pública dos dados da Castro BBQ (projeto Supabase `lwdjkyjnuciggnczfxac`).

- `config.js`: URL e chave publicável (sobrescritas por variáveis `VITE_CASTRO_*`).
- `client.js`: `castroGet`, único ponto de requisição. Somente leitura.
- `index.js`: `fetchSiteContent` (só conteúdo com `published = true`) e `fetchCatalog`.

Regras:
- Nunca escrever pelo front. Escritas da Castro passam por Edge Function ou Worker aprovados.
- Não usar `service_role` nem chaves secretas aqui.
- Pedidos (`castro_quote_requests`) são gravados pelo Worker `castro-bbq-notifications`, não por este módulo.
