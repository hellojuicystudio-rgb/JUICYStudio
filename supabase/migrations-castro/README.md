# Migrações / registro SQL do Castro BBQ Core

Projeto: `lwdjkyjnuciggnczfxac`.

O arquivo `20261214000000_endurecer_grants_publicos.sql` registra revogações de privilégios públicos feitas manualmente por SQL em 2026-12-14. Ele não aparece na listagem de migrações registradas pelo Supabase no último levantamento; portanto, não afirmar que foi aplicado pelo histórico de migrations nem executá-lo automaticamente sem revisar o estado remoto.

A consulta atual confirmou leitura pública (SELECT) nas tabelas de catálogo. Também confirmou que `anon` e `authenticated` não têm INSERT em `castro_quote_requests`, embora a policy RLS de INSERT ainda exista. A revogação do privilégio SQL de INSERT não está descrita por completo no arquivo de grants atual. A integração do formulário ao `castro-api` é pré-requisito para manter esse acesso revogado sem perder a persistência dos pedidos.

Nenhuma execução SQL ou alteração de banco é autorizada por este arquivo.


## RPC transacional administrativa proposta

`20261214230000_admin_quote_update_with_audit.sql` adiciona a RPC `admin_update_quote_and_audit` para atualizar status/orçamento e inserir a auditoria na mesma transação. A assinatura foi projetada após inspeção somente de leitura das colunas, tipos, constraints e identity das tabelas remotas.

O arquivo é uma proposta versionada no Git, não uma migração aplicada. Antes de qualquer produção, executar em ambiente de teste, validar grants e comportamento via PostgREST e revisar advisors. Não aplicar manualmente este arquivo em produção sem aprovação explícita.
