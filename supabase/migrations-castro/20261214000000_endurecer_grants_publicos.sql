-- Projeto Castro BBQ Core (lwdjkyjnuciggnczfxac)
-- Registro de revogações de privilégios públicos. Consulte README antes de executar.
-- A revogação de INSERT em castro_quote_requests observada no banco não está
-- representada neste arquivo; não inferir que este arquivo reproduz todo o estado remoto.

revoke insert, update, delete, truncate, references, trigger
  on public.categories, public.menus, public.products, public.menu_products
  from anon, authenticated;

revoke insert, update, delete, truncate, references, trigger
  on public.castro_site_content
  from anon, authenticated;

revoke truncate, references, trigger
  on public.castro_quote_requests, public.castro_team_members, public.castro_audit_log
  from anon, authenticated;
