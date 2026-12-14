# Diagnóstico: dados da Castro no front da Juice

Data: 2026-12-14. Leitura somente (sem alterações no Supabase).

## Projetos
- Juicy Studio: `vjfluclagdpxhstiteyr` (auth, projetos, perfis).
- Castro BBQ Core: `lwdjkyjnuciggnczfxac` (catálogo e conteúdo do site da Castro).

## Por que o front não recebe os dados da Castro
1. `castro_site_content` (id `main`) está com `published = false`. A policy de leitura pública exige `published = true`, então anon recebe lista vazia.
2. O front da Juice usa só o projeto Juicy Studio. Não há configuração para ler o projeto da Castro. Corrigido no repositório com o módulo `frontend/src/modules/castro-data`.
3. Catálogo público está legível: 4 categorias, 4 menus, 20 de 21 produtos disponíveis e 43 vínculos menu-produto.
4. Tabelas de pedidos, equipe e auditoria estão vazias (0 linhas).

## Ação necessária (fora deste repositório, aguarda aprovação)
- Publicar o conteúdo: `update castro_site_content set published = true where id = 'main'`. Só fazer após revisar o payload.

## Risco de segurança encontrado
- A role `anon` tem `INSERT`, `UPDATE`, `DELETE` e `TRUNCATE` em `categories`, `menus`, `products` e `menu_products`.
- Hoje o RLS bloqueia escrita porque não há policy de escrita. Mas `TRUNCATE` não passa pelo RLS, então anon pode apagar essas tabelas.
- Recomendado: revogar os grants de escrita de `anon` e `authenticated` nessas tabelas, e manter escrita só via Edge Function aprovada. Não aplicado: depende de aprovação.
