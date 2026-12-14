# Migrações / registro SQL do Castro BBQ Core

Projeto: `lwdjkyjnuciggnczfxac`.

O arquivo `20261214000000_endurecer_grants_publicos.sql` registra revogações de privilégios públicos feitas manualmente por SQL em 2026-12-14. Ele não aparece na listagem de migrações registradas pelo Supabase no último levantamento; portanto, não afirmar que foi aplicado pelo histórico de migrations nem executá-lo automaticamente sem revisar o estado remoto.

A consulta atual confirmou leitura pública (SELECT) nas tabelas de catálogo. Também confirmou que `anon` e `authenticated` não têm INSERT em `castro_quote_requests`, embora a policy RLS de INSERT ainda exista. A revogação do privilégio SQL de INSERT não está descrita por completo no arquivo de grants atual. A integração do formulário ao `castro-api` é pré-requisito para manter esse acesso revogado sem perder a persistência dos pedidos.

Nenhuma execução SQL ou alteração de banco é autorizada por este arquivo.
