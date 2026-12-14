# castro-api (Cloudflare Worker)

Gateway entre o site da Castro BBQ, o painel de gestão (na Juice Studio) e o banco do projeto Supabase Castro BBQ Core. É o único componente com a service_role da Castro, sempre em secret.

Status: **não publicado**. Código e testes unitários de validação prontos; deploy depende de aprovação e dos itens deste checklist.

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

Para liberar o primeiro dono é preciso inserir essa linha no Castro Core. Isso é uma escrita no banco e precisa de aprovação explícita.

## Valores de status

Pedido público: nova. Administrativos: em_analise, orcamento, aguardando_sinal, confirmada, concluida, cancelada e recusada.

Atenção: os status do banco não são os mesmos do protótipo da gestão atual. O painel novo deve usar exatamente os valores acima.

## Configuração e secrets

Variáveis não secretas: JUICY_AUTH_URL, CASTRO_SUPABASE_URL, ALLOWED_ORIGIN e WHATSAPP_PHONE_NUMBER_ID. O identificador do número é apenas configuração; não habilita envio por si só.

Secrets necessários para o fluxo atual (via wrangler secret put, nunca no repositório):
- CASTRO_SERVICE_ROLE_KEY: chave de servidor do projeto Castro Core.
- TURNSTILE_SECRET_KEY: segredo de servidor do Turnstile.

Não configurar WHATSAPP_TOKEN nesta etapa. O helper src/whatsapp.js permanece isolado e sem rota chamadora; o envio empresarial de WhatsApp foi adiado.

## Rate limit

- QUOTE_RATE_LIMITER usa o Rate Limiting API nativo da Cloudflare.
- namespace_id é um identificador positivo inteiro, único na conta Cloudflare. Não é um ID de recurso que precise ser criado no painel. O valor 1001 é válido se não colidir com outra binding da mesma conta; reutilizá-lo intencionalmente compartilha contadores para a mesma chave.
- A regra atual é 10 chamadas por 60 segundos por chave, mas a decisão é aproximada e local a cada localidade Cloudflare, não um limite global rígido. O código usa o IP como chave; redes móveis e NAT podem compartilhar IPs e causar bloqueios colaterais.
- Para um limite estrito e global, será necessário um mecanismo coordenado, como Durable Objects, após avaliar custo e necessidade.

Referência oficial: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/

## Observabilidade

O Worker está configurado para enviar logs de invocação e traces para a observabilidade da Cloudflare quando for publicado. Os logs da aplicação registram somente códigos técnicos, sem conteúdo dos pedidos.

## Testes

Execute node --test workers/castro-api/test/*.test.js.

Os testes cobrem validação de pedidos, recusa de campos administrativos forjados, status/orçamentos, Turnstile (incluindo hostname) e limite real de bytes do corpo. Ainda não há teste de integração com o Supabase nem com o Turnstile real.

## Pendências antes do deploy

Consulte docs/ops/READINESS-CHECKLIST.md. Nenhum segredo deve ser adicionado ao GitHub, ao Wrangler TOML ou ao frontend.
