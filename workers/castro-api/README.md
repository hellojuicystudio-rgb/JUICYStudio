# castro-api (Cloudflare Worker)

Gateway entre o site da Castro BBQ, o painel de gestão da JUICYStudio e o banco do projeto Supabase Castro BBQ Core. É o único componente desta arquitetura com acesso à service_role da Castro, sempre em secret.

Status: **não publicado**. A atualização administrativa agora chama a RPC transacional `admin_update_quote_and_audit`, proposta em `supabase/migrations-castro/20261214230000_admin_quote_update_with_audit.sql`. A função atualiza o pedido e grava a auditoria na mesma transação; se a RPC retornar falso, o Worker responde 404. A migration é apenas código versionado: não foi aplicada ao banco remoto. Testes de integração e deploy continuam pendentes.

## Endpoints

| Método | Rota | Acesso | Função |
| --- | --- | --- | --- |
| GET | /health | público | status do serviço |
| POST | /api/quotes | site (origem permitida) + Turnstile + rate limit | registra pedido com status nova |
| GET | /api/admin/quotes | dono | lista os 200 pedidos mais recentes |
| PATCH | /api/admin/quotes/:id/status | dono | muda o status (grava auditoria) |
| PATCH | /api/admin/quotes/:id/budget | dono | registra valor orçado e observações (grava auditoria) |

## Corpo de POST /api/quotes

Campos esperados:
- name: texto de 2 a 160 caracteres.
- phone: telefone com 8 a 15 dígitos.
- email: opcional, formato de e-mail válido.
- eventType: texto de 2 a 120 caracteres.
- guestCount: inteiro entre 1 e 5000.
- eventDate: YYYY-MM-DD válido ou vazio.
- eventPeriod: opcional.
- cityNeighborhood: texto de 2 a 180 caracteres.
- eventAddress: opcional.
- menuPackageId e menuPackageName: opcionais.
- menuItemIds: lista opcional, limitada a 200 itens.
- menuGroups: lista opcional, limitada a 50 grupos.
- estimatedValue: número não negativo ou vazio.
- origin: opcional; padrão site-castro-bbq.
- turnstileToken: obrigatório.

Resposta 201: success=true e um código CBQ. Campos de status, orçamento e observações enviados pelo cliente são ignorados: o pedido público sempre nasce com status nova, sem valor orçado e sem observações.

## Proteções do endpoint público

- O corpo JSON é lido em streaming e limitado a 8 KB, inclusive quando Content-Length não é enviado ou é incorreto.
- O Turnstile é validado no servidor e o hostname retornado pelo Siteverify precisa corresponder ao domínio de produção configurado ou ao padrão restrito de preview usado pelo CORS.
- Falha de configuração, falha de rede, resposta inválida ou hostname divergente do Turnstile bloqueiam o envio.
- O rate limit é aplicado antes da leitura do corpo e da validação do Turnstile.
- CORS não é autenticação: clientes fora do navegador podem forjar o cabeçalho Origin.

## Autorização do painel

1. O painel envia Authorization: Bearer <token> (sessão do juicy-auth).
2. O gateway chama GET {JUICY_AUTH_URL}/api/auth/me e obtém user.id.
3. Só entra quem tiver linha ativa em castro_team_members com external_subject = user.id e role = owner.

O último levantamento encontrou zero registros em castro_team_members. Portanto, a autorização administrativa ainda não está liberada para nenhum owner. Inserir o primeiro membro é uma escrita no banco e exige aprovação explícita.

## Integração pública ainda pendente

O código atual do site no repositório separado Castro_BBQ ainda envia POST diretamente para /rest/v1/castro_quote_requests usando a chave publicável do Supabase. Ele não envia token Turnstile e ainda não chama este Worker.

A consulta somente de leitura ao banco confirmou que anon e authenticated não têm privilégio INSERT em castro_quote_requests, embora exista uma policy RLS de INSERT. A policy não concede o privilégio SQL. Portanto, o caminho atual do site não consegue persistir o pedido no banco.

A correção planejada é integrar o formulário ao POST /api/quotes e obter/enviar o token Turnstile. Não restaurar INSERT público como atalho. Essa alteração do site não está incluída neste repositório/PR.

## Valores de status

Pedido público: nova. Administrativos: em_analise, orcamento, aguardando_sinal, confirmada, concluida, cancelada e recusada.

Atenção: os status do banco não são os mesmos do protótipo da gestão atual. O painel novo deve usar exatamente os valores acima.

## Configuração e secrets

Variáveis não secretas: JUICY_AUTH_URL, CASTRO_SUPABASE_URL e ALLOWED_ORIGIN.

Secrets necessários para o fluxo atual (via wrangler secret put, nunca no repositório):
- CASTRO_SERVICE_ROLE_KEY: chave de servidor do projeto Castro Core.
- TURNSTILE_SECRET_KEY: segredo de servidor do Turnstile.

WhatsApp empresarial está fora do escopo atual. O gateway não contém helper de envio pela Graph API nem configuração de token/phone_number_id.

## Rate limit

- QUOTE_RATE_LIMITER usa o Rate Limiting API nativo da Cloudflare.
- namespace_id é um identificador positivo inteiro, único na conta Cloudflare. Não é um ID de recurso que precise ser criado no painel. O valor 1001 é válido se não colidir com outra binding da mesma conta; reutilizá-lo intencionalmente compartilha contadores para a mesma chave.
- A regra atual é 10 chamadas por 60 segundos por chave, mas a decisão é aproximada e local a cada localidade Cloudflare, não um limite global rígido. O código usa o IP como chave; redes móveis e NAT podem compartilhar IPs e causar bloqueios colaterais.
- Para um limite estrito e global, será necessário um mecanismo coordenado, como Durable Objects, após avaliar custo e necessidade.

Referência oficial: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/

## Observabilidade

O Worker está configurado para enviar logs de invocação e traces para a observabilidade da Cloudflare quando for publicado. Os logs da aplicação registram somente códigos técnicos, sem conteúdo dos pedidos.

## Auditoria transacional

As rotas administrativas usam `POST /rest/v1/rpc/admin_update_quote_and_audit`. A RPC aceita as ações `status` e `budget`, atualiza `castro_quote_requests` e insere o evento em `castro_audit_log` na mesma transação PostgreSQL. Ela usa `SECURITY INVOKER`; a migration revoga execução de `PUBLIC`, `anon` e `authenticated` e concede execução somente a `service_role`. A assinatura e os campos foram conferidos contra o schema remoto por consultas somente de leitura. A migration ainda precisa ser aplicada e validada em ambiente de teste antes de qualquer publicação.

## Testes

Execute node --test workers/castro-api/test/*.test.js.

Os testes cobrem validação de pedidos, recusa de campos administrativos forjados, status/orçamentos, Turnstile (incluindo hostname) e limite real de bytes do corpo. Ainda não há teste de integração com o Supabase nem com o Turnstile real.

## Pendências antes do deploy

Consulte docs/ops/READINESS-CHECKLIST.md. Nenhum segredo deve ser adicionado ao GitHub, ao Wrangler TOML ou ao frontend.
