# JUICYStudio — checklist de prontidão e operação

**Data da revisão:** 2026-12-14  
**Repositório:** hellojuicystudio-rgb/JUICYStudio  
**Branch de trabalho:** feat/base-modular  
**PR:** [#2 — consolidar base modular e sincronizar juicy-auth v9](https://github.com/hellojuicystudio-rgb/JUICYStudio/pull/2)

Este documento registra o que foi inspecionado, corrigido, testado e o que ainda depende de configuração ou aprovação. Um item só deve ser marcado como concluído depois de existir evidência verificável.

## 1. Regras de segurança mantidas

- [x] Trabalhar somente na branch feat/base-modular; não alterar diretamente a main.
- [x] Não publicar Workers, Pages ou Edge Functions nesta revisão.
- [x] Não alterar RLS, grants, políticas ou tabelas do Supabase nesta revisão.
- [x] Não adicionar tokens, service-role keys, senhas ou segredos ao repositório.
- [x] Manter a integração empresarial de WhatsApp e a central de Integrações fora do escopo atual.
- [x] Preservar a decisão futura em docs/architecture/WHATSAPP-AND-INTEGRATIONS-LATER.md.

## 2. Correções e melhorias feitas no repositório nesta revisão

- [x] Corrigir a arquitetura da página pública do cardápio: castro.html passa a ser uma entrada HTML processada pelo Vite, em vez de um HTML copiado de public/ que importava arquivos de src/ fora do build.
- [x] Adicionar entrada JavaScript dedicada para inicializar o módulo do catálogo.
- [x] Configurar build multipágina para gerar dist/index.html e dist/castro.html.
- [x] Adicionar verificação pós-build para confirmar que as páginas e os assets locais existem e que não restaram imports para arquivos-fonte ausentes.
- [x] Adicionar workflow de qualidade para PRs: lint, testes do frontend, build, verificação dos assets, testes unitários do Worker e validação Wrangler em dry-run.
- [x] Corrigir a documentação do Rate Limiting da Cloudflare: namespace_id = "1001" é um identificador numérico definido pelo projeto, não um ID que precisa ser criado no painel.
- [x] Documentar que o Rate Limiting API é aproximado e local por ponto de presença, não um limite global estrito.
- [x] Documentar a limitação de usar IP como chave, especialmente em redes móveis/NAT.
- [x] Ativar configuração de logs e traces do Worker para quando ele for publicado.
- [x] Corrigir o README do juicy-auth para distinguir código v9 versionado de versão v7 publicada anteriormente.
- [x] Documentar que as dependências SQL/RPC do banco Juice ainda precisam de uma baseline versionada e verificação.
- [x] Validar hostname de retorno do Turnstile contra o domínio de produção ou o padrão restrito de preview.
- [x] Limitar o corpo JSON por leitura em streaming, mesmo sem Content-Length, nos endpoints públicos e administrativos.
- [x] Adicionar testes unitários de hostname Turnstile, falha fechada e limite real de bytes.
- [x] Fazer logs de erro estruturados sem registrar dados do cliente.
- [x] Validar datas de calendário de forma estrita e rejeitar e-mails acima de 254 caracteres sem truncamento silencioso.
- [x] Executar o workflow de qualidade no GitHub Actions: lint, testes, build, verificação de assets, testes do Worker e Wrangler dry-run passaram no evento push.
- [x] Revisar os resultados do workflow push: nenhum job falhou.
- [ ] Aguardar a conclusão da execução duplicada do workflow no evento pull_request e confirmar todos os checks da PR.

## 3. Estado conhecido da branch e da PR

- [x] PR #2 aberta e não mesclada na última inspeção.
- [x] Último commit de código: 29f2a5e20a5c1ed94880872151fd8e6504855786; checklist e documentação atualizados depois.
- [x] Workflow de qualidade completo com sucesso no evento push do commit 7e0bd36231d164b4e8c8e9842d84ec448741669a.
- [x] Incorporar a main na branch de trabalho por merge commit, sem reescrever histórico e sem force push (merge commit 4ee61077403695857b11cca0ce735b89b4dcc9da).
- [x] Confirmar que a comparação da PR mostra 16 commits à frente e 0 commits atrás.
- [ ] Confirmar que todos os checks obrigatórios da PR terminam em sucesso.
- [ ] Reexecutar CodeRabbit/CodeRabbit Verify no HEAD atual. O comentário de Verify visível na PR referencia o repositório antigo juicystudio e o commit e2b04c2; não deve ser tratado como prova de validação do HEAD atual deste repositório.

## 4. Frontend e página pública da Castro

- [x] Confirmar que o catálogo usa o módulo castro-data e leitura pública com chave publicável.
- [x] Corrigir o empacotamento da página /castro.html no build de produção.
- [x] Confirmar no Actions que npm ci, lint, testes, build e verify:build passam no evento push do HEAD de documentação.
- [ ] Fazer smoke test visual da página /castro.html em preview, com cardápio publicado.
- [x] Adicionar testes unitários para renderização segura, estado vazio, indisponibilidade e aria-busy do catálogo.
- [x] Adicionar testes de datas impossíveis e limite de tamanho do e-mail no Worker.
- [ ] Testar os estados de catálogo carregando, vazio e indisponível no navegador.
- [ ] Confirmar o domínio de produção e se a origem permitida no Worker corresponde exatamente ao domínio do site.
- [ ] Confirmar que o formulário público de orçamento usa o endpoint aprovado e envia um token Turnstile válido.
- [ ] Confirmar que a página de cardápio e o formulário de orçamento não dependem de sessão administrativa.
- [ ] Publicar conteúdo real de castro_site_content somente depois de substituir o placeholder por conteúdo aprovado.

## 5. Worker castro-api e Cloudflare

- [x] Confirmar que o Worker não está publicado, segundo o estado registrado na documentação do projeto.
- [x] Confirmar que o código usa CASTRO_SERVICE_ROLE_KEY somente no backend.
- [x] Confirmar que o código valida payload, ignora campos administrativos enviados pelo visitante e exige Turnstile no endpoint público.
- [x] Validar o hostname do resultado do Turnstile no servidor e falhar fechado em erro de rede/configuração/resposta.
- [x] Aplicar limite de 8 KB no corpo público e 4 KB no corpo administrativo, inclusive sem Content-Length.
- [x] Registrar falhas com logs JSON sem conteúdo de solicitação ou dados pessoais.
- [x] Adicionar validação Wrangler --dry-run ao workflow; ela não faz deploy.
- [x] Configurar logs e traces para a futura publicação.
- [x] Confirmar no Actions que os testes do Worker e o Wrangler dry-run passam no evento push do HEAD de documentação.
- [ ] Confirmar que CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID existem nos GitHub Actions secrets do repositório; nunca registrar seus valores.
- [ ] Confirmar que o token Cloudflare tem somente as permissões necessárias para o deploy pretendido.
- [ ] Confirmar que CASTRO_SERVICE_ROLE_KEY está cadastrado como secret do Worker.
- [ ] Confirmar que TURNSTILE_SECRET_KEY está cadastrado como secret do Worker.
- [ ] Confirmar que o namespace_id escolhido é único na conta Cloudflare ou compartilhado intencionalmente. O valor 1001 é sintaticamente válido; não é necessário gerar um ID no painel.
- [ ] Aceitar conscientemente que o limite atual de 10 por 60 segundos é aproximado e local por ponto de presença.
- [ ] Avaliar chave de rate limit alternativa ou complementar se IP compartilhado causar bloqueios de clientes legítimos.
- [ ] Confirmar o domínio de produção em ALLOWED_ORIGIN e restringir previews aos domínios realmente utilizados.
- [ ] Criar workflow de deploy do castro-api somente após aprovação e conclusão dos itens acima.
- [ ] Fazer teste de integração em ambiente de teste com Turnstile e Supabase antes de produção.
- [ ] Revisar o Worker castro-bbq-notifications separadamente; ele não é o mesmo serviço que castro-api.

## 6. Supabase Castro BBQ Core

- [x] A migração de grants públicos está versionada em supabase/migrations-castro/.
- [x] O histórico de revisão registra que as permissões de escrita públicas foram removidas das tabelas de catálogo e que a leitura pública do catálogo foi testada.
- [x] Não executar novas alterações de grants, RLS ou políticas nesta revisão.
- [ ] Confirmar novamente, por leitura, que as permissões e políticas atuais correspondem à migração versionada.
- [ ] Confirmar que castro_team_members contém o proprietário correto, com role = owner e active = true. O último levantamento registrou zero linhas.
- [ ] Só inserir ou alterar o proprietário depois de aprovação explícita e confirmação da identidade correta.
- [ ] Confirmar as colunas e constraints de castro_quote_requests, castro_team_members e castro_audit_log contra o contrato usado pelo Worker.
- [ ] Confirmar que castro_site_content contém conteúdo real aprovado antes de publicar.
- [ ] Não conceder INSERT público direto em castro_quote_requests se o fluxo aprovado for exclusivamente pelo castro-api.

## 7. Supabase JUICYStudio e autenticação

- [x] Distinguir no README o código v9 da Edge Function e a versão v7 anteriormente registrada como publicada.
- [x] Manter verify_jwt = false sem alteração.
- [x] Manter CORS Access-Control-Allow-Origin: * documentado como pendência, sem republicar a função.
- [ ] Consultar o Supabase para confirmar qual versão de juicy-auth está realmente ativa agora.
- [ ] Confirmar a existência e as assinaturas de team_invites, check_auth_rate_limit, consume_team_invite e create_profile_for_user.
- [ ] Confirmar também constraints, índices, grants e RLS das tabelas profiles, projects e team_invites.
- [ ] Criar e revisar uma baseline de migrações SQL do banco Juice; esta branch ainda não contém a baseline completa.
- [ ] Validar o fluxo OTP completo em ambiente de teste: identificar convite, consumir uma única vez, criar usuário, criar perfil, rollback e recuperação do convite.
- [ ] Analisar CORS e definir origens autorizadas. Qualquer mudança exige aprovação e republicação controlada.
- [ ] Não publicar a v9 antes de comparar o código remoto, confirmar dependências SQL e obter aprovação.

## 8. Segredos e credenciais

- [x] Não incluir segredos nos arquivos ou commits desta revisão.
- [ ] Confirmar a revogação dos tokens GitHub que foram compartilhados em conversas anteriores; a revogação precisa ser feita pelo proprietário da conta.
- [ ] Manter secrets somente nos gerenciadores apropriados (GitHub Actions Secrets, Cloudflare Worker Secrets e Supabase Secrets).
- [ ] Não reutilizar tokens que já foram expostos.
- [ ] Não configurar WHATSAPP_TOKEN nesta etapa: o envio empresarial está adiado e o helper ainda não possui rota chamadora.

## 9. Ordem segura para concluir

1. [x] Workflow de qualidade passou no evento push; aguardar somente a execução pull_request duplicada.
2. [x] Sincronizar a branch com main e confirmar 0 commits atrás.
3. [ ] Revisar o diff final e o relatório de segurança.
4. [ ] Fazer as verificações somente de leitura nos dois projetos Supabase.
5. [ ] Resolver a baseline SQL do projeto Juice e validar o fluxo OTP em ambiente de teste.
6. [ ] Configurar os secrets Cloudflare e validar o Worker em dry-run.
7. [ ] Confirmar domínio, Turnstile, proprietário e conteúdo da Castro.
8. [ ] Obter aprovação explícita para cada escrita/deploy de produção.
9. [ ] Publicar em etapas, fazer smoke tests e acompanhar logs.
10. [ ] Só então considerar a implantação concluída.

## 10. Limites desta revisão

- Nenhum deploy foi executado.
- Nenhuma Edge Function foi republicada.
- Nenhum Worker foi publicado.
- Nenhum segredo foi criado, lido ou alterado.
- Nenhuma tabela, política RLS, grant ou dado de produção foi alterado.
- O checklist não significa que os itens pendentes foram executados; ele é o registro vivo das evidências e das próximas ações.
