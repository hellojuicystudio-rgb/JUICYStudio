# ADR-001 — Fronteiras de autenticação e API entre Supabase e Cloudflare

- Status: **decisão arquitetural registrada; integração e implantação ainda pendentes**
- Data: 2026-12-14
- Repositório de referência: `hellojuicystudio-rgb/JUICYStudio`
- Atualiza e substitui a versão da ADR-001 que estava na PR #6 do repositório antigo `Juicy-Studio`.

## 1. Autoridade de identidade

- Supabase Auth e a Edge Function `juicy-auth` continuam sendo a autoridade de identidade da JUICYStudio.
- Login, senha, OTP, refresh e sessões permanecem no Supabase.
- O código v9 está versionado neste repositório. A versão realmente publicada deve ser confirmada no projeto Supabase antes de qualquer deploy.
- `verify_jwt = false` permanece como está; a função valida a sessão consultando `db.auth.getUser(token)`. Não alterar nem republicar sem aprovação.
- Não criar outro emissor de JWT ou outro cadastro de senha no Worker.
- Não autorizar ações administrativas usando claims editáveis pelo usuário ou valores de role enviados pelo navegador.

## 2. Papel dos Workers

- Workers são a camada de API e integração de negócio, não um provedor de identidade.
- O Worker `castro-bbq-notifications` continua separado, dedicado ao fluxo de notificação/e-mail existente.
- O Worker `castro-api` é a API separada para submissão de solicitações e gestão administrativa da Castro.
- Não transformar o Worker de notificações em API administrativa.
- A chave `service_role` do Castro Core só pode existir como secret no backend. Nunca no frontend, em variáveis públicas ou no GitHub.

## 3. Validação da sessão e autorização da equipe

O contrato implementado em `workers/castro-api` é:

1. O painel envia `Authorization: Bearer <access_token>`.
2. O Worker chama `GET {JUICY_AUTH_URL}/api/auth/me`.
3. A rota `/api/auth/me` existe no código versionado de `juicy-auth` e usa `db.auth.getUser(token)` para validar o access token e carregar um perfil ativo.
4. O Worker consulta `castro_team_members` usando `external_subject = user.id`.
5. A rota administrativa exige associação ativa e papel `owner`.

A ADR antiga sugeria consultar diretamente `/auth/v1/user`. Para o código atual, o contrato implementado é `juicy-auth/api/auth/me`; não manter duas estratégias concorrentes.

O último levantamento somente de leitura encontrou **zero registros** em `castro_team_members`. Portanto, nenhuma pessoa está liberada como owner pela regra atual. Inserir o primeiro proprietário é uma escrita no banco e exige aprovação explícita e confirmação da identidade.

## 4. Submissão pública de orçamento

O fluxo de destino é:

1. A pessoa abre o formulário público da Castro, sem precisar de sessão administrativa.
2. O frontend obtém um token Turnstile.
3. O frontend envia os dados e o token para `POST /api/quotes` no Worker `castro-api`.
4. O Worker valida origem, rate limit, tamanho do corpo, Turnstile, hostname e campos.
5. O Worker grava a solicitação no `castro_quote_requests` usando a credencial privilegiada apenas no servidor.
6. O visitante continua podendo abrir o próprio WhatsApp com uma mensagem pré-preenchida e confirmar o envio manualmente. Esse link não substitui o registro no banco.

### Estado verificado e bloqueio atual

O código da branch `main` do repositório separado `Castro_BBQ` ainda faz POST direto para `/rest/v1/castro_quote_requests` usando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Não foi encontrada integração com Turnstile nesse fluxo.

Na consulta somente de leitura ao projeto Castro BBQ Core:
- `has_table_privilege('anon', 'public.castro_quote_requests', 'INSERT') = false`;
- `has_table_privilege('authenticated', 'public.castro_quote_requests', 'INSERT') = false`;
- `service_role` tem INSERT;
- a policy de INSERT público ainda existe, mas uma policy RLS não concede por si só o privilégio SQL necessário.

Consequência: o código atual do site não consegue gravar solicitações por esse caminho direto. O link do WhatsApp pode continuar abrindo, mas isso não comprova que o pedido foi salvo no banco.

**Não restaurar INSERT público como atalho.** A correção correta é integrar o formulário ao `castro-api`, adicionar Turnstile no frontend e testar o fluxo ponta a ponta em ambiente de teste. Essa integração pertence ao repositório do site Castro e continua pendente; a PR deste repositório não a implementa.

## 5. Banco Castro BBQ Core

- `castro_quote_requests`, `castro_team_members` e `castro_audit_log` são acessados pelo Worker com credencial de servidor.
- O Worker não deve confiar em status, orçamento ou observações enviados pelo visitante.
- A submissão pública cria o pedido com status `nova`, sem orçamento e sem observações.
- A API administrativa registra alterações na tabela de auditoria.
- O último levantamento confirmou as colunas usadas pelo Worker em `castro_quote_requests`, `castro_team_members` e `castro_audit_log`.
- O arquivo em `supabase/migrations-castro/` é um registro SQL de grants. A listagem atual de migrações do projeto não contém esse arquivo como migração registrada; não afirmar que ele está no histórico do Supabase.
- A revisão atual não executa SQL, não aplica migrações e não altera grants, RLS, policies ou dados.

## 6. Rate limit, CORS e Turnstile

- CORS restringe origens de navegador, mas não substitui autenticação: clientes HTTP podem forjar o cabeçalho `Origin`.
- Turnstile é validado no servidor; o hostname retornado precisa corresponder ao domínio de produção configurado ou ao padrão restrito de preview.
- O corpo JSON tem limites aplicados durante a leitura, inclusive sem `Content-Length`.
- O Rate Limiting API da Cloudflare é aproximado e local por ponto de presença; não representa um limite global rígido.
- A chave atual é o IP. Redes móveis e NAT podem compartilhar IP e gerar bloqueios colaterais.
- O valor `namespace_id = 1001` é um identificador definido pelo projeto; confirmar que não colide com outra binding da conta antes de publicar.

## 7. WhatsApp e integrações futuras

- O formulário público usa o WhatsApp do próprio visitante por link `wa.me`; a pessoa confirma o envio.
- A JUICYStudio terá, futuramente, uma área administrativa **Integrações**, com módulos independentes como WhatsApp Business, n8n, webhooks e APIs.
- A experiência desejada para WhatsApp empresarial é o proprietário conectar a conta Business pelo painel, com QR Code como experiência pretendida.
- Ainda é necessário confirmar se a Meta oferece oficialmente o fluxo de conexão pretendido. Não substituir silenciosamente essa experiência por pareamento não oficial do WhatsApp Web.
- Não implementar agora envio pela Graph API, sessão empresarial, QR Code ou automações.
- Não manter helper de envio empresarial sem uso dentro do gateway atual.

Detalhes: `docs/architecture/WHATSAPP-AND-INTEGRATIONS-LATER.md`.

## 8. Sequência segura

1. Finalizar a revisão e integrar a base do Worker no repositório novo.
2. Confirmar versão publicada do `juicy-auth`, dependências SQL/RPC e baseline do banco Juice.
3. Confirmar secrets e variáveis do Worker sem revelar seus valores.
4. Obter aprovação explícita para cadastrar o primeiro owner.
5. Integrar o formulário público do repositório `Castro_BBQ` ao `castro-api` e Turnstile.
6. Testar submissão, leitura administrativa, alteração de status, orçamento e auditoria em ambiente de teste.
7. Só depois avaliar deploy controlado no Cloudflare.

Nenhum item desta ADR autoriza deploy ou alteração de produção.
