-- Projeto Castro BBQ Core (lwdjkyjnuciggnczfxac)
-- Remove escrita e TRUNCATE de anon/authenticated nas tabelas públicas.
-- Leitura continua liberada (policies de SELECT já existentes controlam o conteúdo).
-- Escrita da Castro passa somente pelo castro-api (service_role, no servidor).

revoke insert, update, delete, truncate, references, trigger
  on public.categories, public.menus, public.products, public.menu_products
  from anon, authenticated;

revoke insert, update, delete, truncate, references, trigger
  on public.castro_site_content
  from anon, authenticated;

revoke truncate, references, trigger
  on public.castro_quote_requests, public.castro_team_members, public.castro_audit_log
  from anon, authenticated;
