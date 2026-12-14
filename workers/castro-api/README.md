# castro-api (Cloudflare Worker)

Gateway entre o site da Castro BBQ, o painel de gestão (na Juice Studio) e o banco do projeto Supabase **Castro BBQ Core**. É o único componente com a `service_role` da Castro, sempre em secret.

Status: **não publicado**. Código e testes de validação prontos; deploy depende de aprovação.

## Endpoints

| Método | Rota | Acesso | Função |
| --- | --- | --- | --- |
| GET | `/health` | público | status do serviço |
| POST | `/api/quotes` | site (origem permitida) + Turnstile + rate limit | registra pedido com status `nova` |
| GET | `/api/admin/quotes` | dono | lista os 200 pedidos mais recentes |
| PATCH | `/api/admin/quotes/:id/status` | dono | muda o status (grava auditoria) |
| PATCH | `/api/admin/quotes/:id/budget` | dono | registra valor orçado e observações (grava auditoria) |

### Corpo de POST /api/quotes
```json
{
  "name": "string (2–160)",
  "phone": "string com 8–15 dígitos",
  "email": "opcional",
  "eventType": "string (2–120)",
  "guestCount": 30,
  "eventDate": "YYYY-MM-DD ou vazio",
  "eventPeriod": "opcional",
  "cityNeighborhood": "string (2–180)",
  "eventAddress": "opcional",
  "menuPackageId": "opcional",
  "menuPackageName": "opcional",
  "menuItemIds": ["..."],
  "menuGroups": [],
  "estimatedValue": "número ou vazio",
  "origin": "site-castro-bbq",
  "turnstileToken": "obrigatório"
}
```
Resposta 201: `{ "success": true, "code": "CBQ-2026-XXXXXX" }`. Campos de status, orçamento e observações enviados pelo cliente são **ignorados**: o pedido público sempre nasce com `status = nova`, sem valor e sem observações.

### Autorização do painel
1. O painel envia `Authorization: Bearer <token>` (sessão do `juicy-auth`).
2. O gateway chama `GET {JUICY_AUTH_URL}/api/auth/me` e obtém `user.id`.
3. Só entra quem tiver linha ativa em `castro_team_members` com `external_subject = user.id` e `role = 'owner'`.

Para liberar o primeiro dono é preciso inserir essa linha no Castro Core. Isso é uma escrita no banco e precisa de aprovação explícita.

## Valores de status
Pedido público: `nova`. Administrativos: `em_analise`, `orcamento`, `aguardando_sinal`, `confirmada`, `concluida`, `cancelada`, `recusada`.

Atenção: os status do banco **não são os mesmos** do protótipo da gestão atual (`orcamento`, `confirmada`, `concluida`, `cancelada` e `nova` lá dentro). O painel novo deve usar exatamente os valores acima.

## Configuração

Variáveis públicas (em `wrangler.toml`): `JUICY_AUTH_URL`, `CASTRO_SUPABASE_URL`, `ALLOWED_ORIGIN`.

Secrets (via `npx wrangler secret put <NOME>`, nunca no repositório):
- `CASTRO_SERVICE_ROLE_KEY`: chave `service_role` do projeto Castro Core.
- `TURNSTILE_SECRET_KEY`: segredo do Turnstile (chave de servidor).

O binding `QUOTE_RATE_LIMITER` no `wrangler.toml` usa um `namespace_id` de exemplo. Antes do deploy, troque pelo id real da conta.

## Testes
```bash
node --test test/
```
Os testes cobrem a validação dos pedidos (incluindo a recusa de campos forjados pelo cliente) e dos status e orçamentos. Ainda não há teste de integração com o Supabase nem com o Turnstile.

## Pendências antes do deploy
1. Aprovação do deploy e do `namespace_id` real do rate limit.
2. Inserção do dono em `castro_team_members` (decisão sua).
3. Teste de integração contra um ambiente de teste.
4. Workflow de deploy do Worker no GitHub Actions, com os secrets configurados no repositório.
5. Depois que o site migrar para `/api/quotes`, remover a política pública de INSERT (Fase 3).


## WhatsApp (envio)
- Módulo: `src/whatsapp.js` (Graph API v21.0, `sendWhatsAppText`).
- Segredo: `npx wrangler secret put WHATSAPP_TOKEN` (nunca no repositório).
- Variável pública: `WHATSAPP_PHONE_NUMBER_ID` em `wrangler.toml`.
- Token temporário expira em 24h. Trocar por token permanente antes de produção.
