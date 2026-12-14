# JUICYStudio — checklist de prontidão, PRs e operação

**Data da revisão:** 2026-12-14  
**Repositório novo:** hellojuicystudio-rgb/JUICYStudio  
**Branch de trabalho:** fix/otp-registration-finalization  
**PR principal:** [#2 — consolidar base modular e sincronizar juicy-auth v9](https://github.com/hellojuicystudio-rgb/JUICYStudio/pull/2)

Este documento é o registro vivo do que foi inspecionado, corrigido, testado e do que ainda depende de configuração ou aprovação. Um item só deve ser marcado como concluído quando houver evidência verificável.

## 1. Regras de segurança

- [x] Trabalhar na branch feat/base-modular; não alterar diretamente a main durante a revisão.
- [x] Não publicar Workers, Pages ou Edge Functions.
- [x] Não executar SQL nem alterar RLS, grants, policies ou dados nesta revisão.
- [x] Não adicionar tokens, service-role keys, senhas ou segredos ao repositório.
- [x] Manter a integração empresarial de WhatsApp e a central Integrações fora da implementação atual.
- [x] Registrar o requisito desejado de conexão empresarial por QR Code sem assumir que a Meta oferece esse fluxo oficialmente.

## 2. Correções implementadas no repositório novo

- [x] Corrigir a página pública do catálogo Castro para ser uma entrada HTML processada pelo Vite.
- [x] Configurar build multipágina e verificar dist/index.html, dist/castro.html e assets.
- [x] Adicionar testes do catálogo para renderização segura, estado vazio, indisponibilidade e aria-busy.
- [x] Adicionar módulo público click-to-chat WhatsApp; ele apenas cria links wa.me e não envia mensagens.
- [x] Adicionar testes do módulo click-to-chat.
- [x] Adicionar Worker castro-api com submissão pública, autorização administrativa e auditoria.
- [x] Validar hostname do Turnstile e falhar fechado em erro de rede/configuração/resposta.
- [x] Limitar o corpo JSON por streaming: 8 KB público e 4 KB administrativo.
- [x] Validar datas reais e limites de e-mail.
- [x] Registrar erros estruturados sem dados do cliente.
- [x] Configurar observabilidade de logs e traces para a futura publicação.
- [x] Adicionar workflow de qualidade: lint, testes frontend, build, verificação de assets, testes do Worker e Wrangler dry-run.
- [x] Confirmar no GitHub Actions que lint, testes, build, assets, testes do Worker e Wrangler dry-run passaram no evento push do commit 7e0bd36231d164b4e8c8e9842d84ec448741669a.
- [x] Confirmar que o scanner de segredos/dados pessoais passou no evento pull_request desse commit.
- [ ] Aguardar a conclusão do CodeRabbit no HEAD atualizado após os últimos ajustes desta revisão.

## 3. Inventário e decisão das PRs

### Repositório novo — JUICYStudio

- [x] Identificar PR #2 como a única PR aberta encontrada no repositório novo.
- [x] Corrigir a PR #2 com ADR atualizado, requisito futuro de WhatsApp por QR Code e remoção do helper empresarial sem uso.
- [x] GitHub Actions passou no HEAD fdd43d932c7f6eaae8a0b44dd7431c7733f2f568: qualidade e scanner de segredos/dados pessoais.
- [ ] Aguardar o CodeRabbit terminar a revisão do HEAD atual.
- [ ] Revisar o resultado final do CodeRabbit/Verify no repositório correto.
- [ ] Só então decidir o merge da PR #2 para main. Merge não significa deploy.

### Repositório antigo — Juicy-Studio

As PRs abaixo foram inspecionadas como material de origem. Não mesclar nem alterar esse repositório nesta etapa.

- [x] PR #4 (juicy-auth v9): conteúdo já está no repositório novo; o SHA de `supabase/functions/juicy-auth/index.ts` é idêntico. Não importar novamente.
- [x] PR #6 (ADR de fronteiras Supabase/Cloudflare): conteúdo ainda não estava no repositório novo. Portar como ADR-001 revisada, corrigindo a rota de validação de sessão e refletindo o estado atual do banco.
- [x] PR #7 (Turnstile no Worker de notificações): o arquivo `workers/castro-bbq-notifications/worker.js` já está no repositório novo com o mesmo SHA. Não importar novamente.
- [x] PR #8 (Edge Function castro-intake + Worker encaminhador): arquitetura alternativa que duplica a gravação proposta pelo castro-api. Não portar nem mesclar junto com o gateway escolhido.
- [x] PR #9 (gateway castro-api): implementação anterior foi substituída no repositório novo por uma versão mais protegida, com hostname Turnstile e leitura limitada do corpo. Não importar novamente.
- [ ] Depois de concluir e validar a base nova, sincronizar as alterações aprovadas no repositório antigo conforme plano separado.

### Repositório separado do site — Castro_BBQ

- [x] PR #1 (EmailJS interno): inspecionada, não é PR da JUICYStudio e não foi portada. O CodeRabbit apontou riscos de integridade do HTML enviado pelo navegador, abuso do endpoint EmailJS, estado pendente compartilhado entre tentativas e duplicação em retry. Revisar antes de qualquer merge.
- [ ] Integrar o formulário público do site ao castro-api e Turnstile em PR própria do repositório Castro_BBQ, após validar o gateway no ambiente de teste.

## 4. Estado Git e checks

- [x] Último commit com alterações de código/arquitetura: fdd43d932c7f6eaae8a0b44dd7431c7733f2f568; o commit atual posterior atualiza somente este checklist.

- [x] Branch feat/base-modular sincronizada com main por merge commit, sem force push.
- [x] Comparação atual: 17 commits à frente e 0 atrás.
- [x] GitHub Actions passou no push do HEAD anterior: frontend lint/test/build/verify:build, testes do Worker e Wrangler dry-run.
- [x] Scanner de segredos/dados pessoais passou no pull_request do HEAD anterior.
- [ ] Checks precisam ser confirmados no SHA mais recente; resultados de commits anteriores não substituem a execução do HEAD atual.
- [ ] CodeRabbit precisa concluir a revisão do HEAD atual.

## 5. Castro API e Cloudflare

- [x] Worker castro-api está versionado, mas não publicado.
- [x] CASTRO_SERVICE_ROLE_KEY é usada somente no backend.
- [x] Endpoint público exige Turnstile e rate limit.
- [x] Hostname do Turnstile é validado no servidor.
- [x] Corpo público limitado a 8 KB e corpo administrativo a 4 KB por leitura em streaming.
- [x] CORS é tratado como controle de navegador, não como autenticação.
- [x] Logs e traces configurados para quando houver publicação.
- [ ] Confirmar secrets necessários no Cloudflare sem revelar seus valores.
- [ ] Confirmar que namespace_id 1001 não colide com outra binding na conta.
- [ ] Confirmar ALLOWED_ORIGIN e os hostnames de preview realmente utilizados.
- [ ] Testar Worker com Supabase e Turnstile reais em ambiente de teste.
- [ ] Não criar workflow de deploy automático antes de aprovação explícita.

## 6. Castro BBQ Core — estado observado somente por leitura

- [x] Confirmar colunas usadas por castro-api em castro_quote_requests, castro_team_members e castro_audit_log.
- [x] Confirmar que anon e authenticated não têm privilégio SQL INSERT em castro_quote_requests.
- [x] Confirmar que service_role tem INSERT em castro_quote_requests.
- [x] Confirmar que a policy RLS "Public can submit quote requests" ainda existe; policy não substitui o grant SQL.
- [x] Confirmar que castro_team_members contém zero registros.
- [x] Confirmar que o arquivo de grants em supabase/migrations-castro não consta como migração registrada na listagem do Supabase.
- [ ] Não inserir owner sem aprovação explícita.
- [ ] Reconciliar o registro SQL de grants com o histórico real de migrações antes de automatizar qualquer aplicação.
- [ ] Integrar o formulário público ao castro-api. O código atual de Castro_BBQ/main ainda faz POST direto ao PostgREST com publishable key e não envia Turnstile.
- [ ] Não restaurar INSERT público como solução temporária.
- [ ] Testar gravação, leitura administrativa, mudança de status, orçamento e auditoria em ambiente de teste.
- [ ] Confirmar conteúdo real de castro_site_content antes de publicar.

## 7. Site público Castro — dependência fora desta PR

- [x] Confirmar que o formulário atual abre o WhatsApp do visitante por link wa.me.
- [x] Confirmar que o código atual tenta gravar diretamente em castro_quote_requests.
- [x] Confirmar que o código atual não inclui Turnstile.
- [ ] Criar PR própria no repositório Castro_BBQ para chamar POST /api/quotes, enviar token Turnstile e tratar falhas sem afirmar que o pedido foi salvo quando não foi.
- [ ] Fazer smoke test com um pedido de teste e confirmar que aparece no banco antes de liberar produção.

## 8. Supabase JUICYStudio e autenticação

- [x] Código juicy-auth v9 foi a base da PR #2; a branch `fix/otp-registration-finalization` propõe a v10 com pin durável de convite e bloqueio de sessões pendentes.
- [x] A rota /api/auth/me existe e valida o access token via db.auth.getUser(token).
- [x] Manter verify_jwt = false sem alteração nesta revisão.
- [x] Confirmar que juicy-auth v9 está ativa no Supabase e que `index.ts` corresponde byte a byte à versão da branch.
- [x] Confirmar a existência das RPCs `reserve_team_invite`, `commit_team_invite` e `release_team_invite`, além das tabelas e controles de convite observados.
- [x] Conferir por leitura as assinaturas, retornos e semântica de reserva/commit/liberação das três RPCs; [ ] confirmar os grants de execução antes de republicar.
- [x] Na proposta v10, exigir prova de senha antes do commit, isolar o cliente de autenticação do cliente service-role e não apagar contas após o pin durável.
- [x] Na proposta v10, adicionar registro durável `team_invite_registrations`, serializar pin/takeover com lock da linha do convite e bloquear login, refresh e `/api/auth/me` enquanto o convite não estiver confirmado.
- [x] Fazer `inviteIsCommitted` falhar fechado quando uma conta marcada como OTP v9/v10 tiver claims de convite ausentes ou inválidas.
- [x] Aplicar limite de 16 KiB ao corpo por leitura em streaming, inclusive quando a requisição não envia `Content-Length`.
- [x] Criar recuperação para conta Auth v10 criada antes de uma resposta ambígua, mas ainda sem registro durável; a busca por e-mail é uma RPC interna concedida somente a `service_role`.
- [x] Revalidar no pin o e-mail e os metadados de origem em `auth.users`, o projeto ativo e a validade do convite não consumido.
- [x] Limitar grants de escrita em `profiles`: `anon` e `authenticated` não podem inserir/excluir/alterar a tabela inteira; `authenticated` recebe somente `UPDATE(display_name)`.
- [x] Vincular a autorização do convite v10 ao mesmo `auth.uid()` do JWT e ao registro durável em estado `committed`; manter compatibilidade de convite consumido para contas v9.
- [ ] Em staging, testar que claims v10 copiadas para outro usuário não liberam acesso a `profiles`/`projects`, enquanto o dono do registro e usuários v9 legados legítimos continuam funcionando.
- [ ] Em staging, confirmar `information_schema.column_privileges` e provar que usuário autenticado não consegue alterar `role`, `email`, `project_id` ou `active`, mas consegue alterar apenas `display_name`.
- [ ] Testar em staging a recuperação da conta órfã, a corrida entre retry e takeover e o caminho de limpeza após pin definitivamente recusado.
- [x] Na migration proposta, reter `project_id`/`role` fora de `app_metadata` até o commit, exigir perfil ativo para leitura de `projects` e adicionar helper `jwt_invite_is_committed()` e exigir convite consumido nas policies de leitura de `projects`/`profiles` e atualização do próprio perfil; mudanças de RLS ainda não aplicadas.
- [ ] Aplicar e testar a migration v10 em staging, incluindo corridas de pin/takeover, commit ambíguo, falha de perfil, senha incorreta, login/refresh pendente e regressão das policies de leitura/edição.
- [x] Atualizar README e checklist para refletir as RPCs realmente usadas e remover a dependência obsoleta de `consume_team_invite`.
- [ ] Validar em staging que a reserva não pode ser tomada após o pin durável e que o takeover anterior ao pin falha fechado sem criar perfil ou liberar sessão.
- [ ] Criar baseline versionada e verificável das migrations/RPCs do banco Juice, sem aplicar SQL em produção nesta etapa.
- [ ] Executar testes completos do fluxo OTP em ambiente de teste antes de qualquer republicação.
- [ ] Avaliar a proteção contra senhas vazadas atualmente desabilitada e os avisos de desempenho das políticas RLS; qualquer alteração em produção exige aprovação separada.
- [x] Confirmar 63 buckets de rate limit e zero buckets atualmente bloqueados; a contagem não substitui a análise dos logs HTTP 429/eventos de rate limit.
- [ ] Obter contagem confiável dos HTTP 429 e eventos `AUTH_RATE_LIMITED`, sem expor IPs, e-mails ou identificadores pessoais.

## 9. WhatsApp e Integrações futuras

- [x] Separar click-to-chat público do vínculo empresarial no painel.
- [x] Registrar como requisito futuro a conexão empresarial por QR Code na área Integrações.
- [x] Registrar que a compatibilidade oficial da Meta precisa ser confirmada antes de implementar.
- [x] Remover o helper de envio Graph API sem rota chamadora; não manter token/phone_number_id sem uso.
- [ ] Não implementar central Integrações, conexão QR, n8n ou automações nesta etapa.

## 10. Segredos e produção

- [x] Nenhum segredo adicionado ao repositório nesta revisão.
- [x] Nenhum Worker publicado nesta revisão.
- [x] Nenhuma Edge Function republicada nesta revisão.
- [x] Nenhuma alteração SQL, RLS, grant, policy ou dado executada nesta revisão.
- [ ] Confirmar revogação dos tokens GitHub compartilhados em conversas anteriores; isso só o proprietário pode fazer.
- [ ] Manter segredos somente nos gerenciadores apropriados.

## 11. Ordem de prioridade corrigida

A ordem abaixo é a sequência de execução recomendada. Prioridade não significa autorização para alterar produção: SQL, RLS, grants, policies, dados e deploys continuam sujeitos a aprovação específica.

### P0 — Juice: integridade do cadastro e autenticação

A proposta de correção está na branch `fix/otp-registration-finalization`; não está publicada. A migration v10 precisa ser aplicada em staging antes de testar ou publicar o código correspondente.

1. [ ] Revisar o fluxo OTP completo em `supabase/functions/juicy-auth/index.ts`, especialmente criação do usuário, perfil, reserva/commit/release do convite e tratamento de erros.
2. [ ] Fechar a janela de autoridade durante o registro e tornar a recuperação após resultado ambíguo de `commit_team_invite` reconciliável, sem apagar um usuário cujo cadastro possa já ter sido concluído.
3. [ ] Validar as assinaturas, retornos, grants e semântica das RPCs `reserve_team_invite`, `commit_team_invite` e `release_team_invite` contra o banco real.
4. [ ] Corrigir README e documentação das dependências SQL/RPC e preparar baseline versionada do banco.
5. [ ] Testar OTP, convites, repetição de requisições e falhas intermediárias em ambiente de teste.

### P0 — Juice: segurança operacional do OTP

6. [ ] Investigar logs de HTTP 429 e eventos `AUTH_RATE_LIMITED`, separados por escopo quando disponível, sem expor dados pessoais.
7. [ ] Avaliar a proteção contra senhas vazadas, atualmente desabilitada.
8. [ ] Revisar os avisos de desempenho das políticas RLS em `profiles` e `projects`. Não alterar políticas nesta etapa; qualquer mudança exige revisão e aprovação específicas.

### P1 — Castro: integridade das operações administrativas

9. [ ] Conferir novamente tipos, constraints e relacionamentos reais de `castro_quote_requests` e `castro_audit_log`.
10. [ ] Projetar e testar uma RPC transacional para que atualização do orçamento e gravação da auditoria sejam atômicas.
11. [ ] Validar autorização administrativa por `castro_team_members` e definir o provisionamento seguro do proprietário. Não inserir membros em produção sem aprovação.

### P1 — Castro: recebimento público de orçamentos

12. [ ] Testar o Worker `castro-api` em ambiente de teste com Supabase e Turnstile reais, incluindo rate limit, erros, duplicidade e reenvio.
13. [ ] Confirmar secrets, bindings, namespace, origens permitidas e hostnames no Cloudflare sem revelar valores.
14. [ ] Abrir PR própria em `Castro_BBQ` para substituir o POST direto ao PostgREST por `POST /api/quotes`, enviar o token Turnstile e tratar falhas sem afirmar que o orçamento foi salvo quando não foi.
15. [ ] Executar smoke test ponta a ponta e confirmar persistência do pedido antes de liberar o fluxo em produção.

### P2 — JUICYStudio: revisão e integração do código

16. [ ] Resolver os apontamentos válidos do CodeRabbit e revisar os threads desatualizados no PR #2.
17. [ ] Rodar novamente CI, scanner de segredos/dados pessoais e testes no HEAD final.
18. [ ] Conferir documentação, migrations e checklist contra o estado real dos dois projetos Supabase.
19. [ ] Após os bloqueios P0/P1 e os checks aprovados, decidir o merge do PR #2 em `main` do repositório novo. Merge não significa deploy.

### P3 — Publicação controlada

20. [ ] Com aprovação específica, publicar primeiro o gateway Castro e validar health checks, autenticação, Turnstile e persistência.
21. [ ] Com aprovação específica, publicar a integração do site Castro e executar smoke tests de produção.
22. [ ] Republicar `juicy-auth` somente se houver mudança necessária, revisada e testada; manter `verify_jwt = false` até decisão arquitetural explícita.

### P4 — Sincronização do repositório antigo

23. [ ] Somente depois de o `JUICYStudio` estar consolidado, testado e aprovado, sincronizar as alterações selecionadas com `Juicy-Studio`, preservando a configuração Cloudflare existente.

**Merge de código não significa deploy.** O workflow `.github/workflows/frontend-cloudflare-pages.yml` aceita somente `workflow_dispatch`; push/merge em `main` não inicia publicação. A execução manual do workflow deve ocorrer somente após aprovação explícita para publicar. Nenhum item deste checklist, por si só, autoriza deploy ou alteração de produção.


## 12. Revisão CodeRabbit — correções e bloqueios

- [x] Normalizar a ação status/budget antes do dispatch, mantendo UUIDs case-insensitive.
- [x] Exigir representação do PATCH e confirmar que uma linha foi alterada antes de responder sucesso ou auditar; retornar 404 quando não houver pedido.
- [x] Rejeitar booleanos, arrays e objetos em campos numéricos antes da coerção.
- [x] Rejeitar corpo de orçamento null, primitivo ou array; manter limpeza explícita com `{"quotedValue":""}`.
- [x] Adicionar testes unitários para as validações de tipos e limpeza explícita.
- [ ] Tornar atualização do pedido e gravação em `castro_audit_log` atômicas. Bloqueado até confirmar tipos/constraints reais das duas tabelas e criar/testar a RPC transacional; não inventar schema nem executar SQL em produção.
- [ ] Fechar a janela de autoridade durante o registro OTP e tornar a recuperação após resultado ambíguo do commit do convite reconciliável. Bloqueado até verificar o schema/RPCs reais do banco Juice e definir um estado de finalização durável. Não liberar sessão/permissões antecipadamente.
- [ ] Confirmar as assinaturas e retornos reais de `reserve_team_invite`, `commit_team_invite` e `release_team_invite` contra o banco Juice antes de deploy.


## 13. Correções OTP v10 — branch de trabalho

- [x] Criar branch `fix/otp-registration-finalization` a partir do merge commit da PR #2; `main` permanece intocada.
- [x] Exigir autenticação de senha antes de consumir convite durante recuperação.
- [x] Usar cliente Supabase isolado para prova de senha, preservando o cliente service-role para RPCs privilegiadas.
- [x] Remover exclusão concorrente de contas depois da criação de perfil; preservar estado ambíguo para reconciliação.
- [x] Adicionar verificação de convite confirmado em login, refresh e `/api/auth/me`.
- [x] Propor tabela `team_invite_registrations` e RPC `pin_team_invite_registration` para fixar um convite a um único usuário.
- [x] Alterar a proposta de reserva para bloquear takeover após pin, com lock da linha do convite; commit exige registro fixado e release não remove pin.
- [ ] Testar SQL/RLS em banco descartável/staging: pin vs takeover, commit idempotente/ambíguo, falha Auth/perfil, senha incorreta, recuperação v9 (inclusive pin+commit concluído com perfil inativo), sessões pendentes e acesso legítimo.
- [ ] Executar testes de concorrência e testes ponta a ponta do fluxo v10.
- [ ] Abrir PR e aguardar CI/CodeRabbit.
- [ ] Não publicar Edge Function nem aplicar migration em produção sem aprovação explícita.

- [ ] Confirmar no staging que sessões v9/v10 com convite não consumido não acessam `projects`/`profiles`, inclusive por policies permissivas alternativas; validar também usuários ativos e admins legítimos. A migration não desativa perfis v9 automaticamente.
