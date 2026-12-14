# juicy-auth (Supabase Edge Function)

## Estado do código

- Código versionado nesta branch: **v10**, sincronizado do repositório anterior para revisão.
- Última versão publicada registrada no histórico deste projeto: **v7**.
- A v10 **não deve ser considerada publicada** até que a versão ativa seja confirmada diretamente no painel/logs do Supabase.
- verify_jwt = false permanece inalterado.

Este README descreve o estado conhecido do repositório, não prova o estado atual do projeto remoto. Antes de qualquer publicação, comparar o código remoto com esta versão, revisar migrações e obter aprovação explícita.

## Endpoints

/api/auth/identify, /api/auth/login, /api/auth/register-otp, /api/invites/generate, /api/auth/me e /api/auth/refresh.

## Dependências do banco

A função depende das tabelas `profiles`, `projects`, `team_invites` e `team_invite_registrations`, além das RPCs `check_auth_rate_limit`, `create_profile_for_user`, `reserve_team_invite`, `pin_team_invite_registration`, `find_otp_registration_by_email`, `commit_team_invite` e `release_team_invite`.

Assinaturas verificadas por leitura no projeto remoto em 2026-12-14:

- `reserve_team_invite(p_code_hash text, p_reservation_id uuid)` retorna `TABLE(invite_id uuid, project_id uuid, role text)`. Reserva atomicamente um convite não consumido e ainda válido; antes do pin durável, uma reserva expirada pode ser substituída após dois minutos.
- `pin_team_invite_registration(p_invite_id uuid, p_reservation_id uuid, p_user_id uuid, p_email text, p_project_id uuid, p_role text, p_display_name text)` retorna `boolean`. Fixa o convite a um único usuário Auth e guarda os dados mínimos para recuperação. Confere e-mail/claims do usuário em `auth.users`, projeto ativo e validade do convite; o pin e a reserva usam lock da mesma linha; depois do pin não existe takeover.
- `find_otp_registration_by_email(p_email text)` retorna `TABLE(user_id uuid, invite_id text, reservation_id text)`. RPC interna concedida somente a `service_role`, usada para localizar uma conta v10 criada no Auth quando a resposta de criação ou de pin foi ambígua e o registro durável ainda não existe.
- `commit_team_invite(p_invite_id uuid, p_reservation_id uuid)` retorna `boolean`. Confirma somente a reserva correspondente e é idempotente para o mesmo identificador já consumido.
- `release_team_invite(p_invite_id uuid, p_reservation_id uuid)` retorna `boolean`. Libera somente a reserva correspondente ainda não consumida.

O código v10 não chama `consume_team_invite`; essa RPC não é dependência do fluxo atual. As definições SQL completas, grants e baseline das demais dependências ainda precisam ser versionados e verificados antes de considerar a instalação reproduzível. Nenhuma migração do projeto Juice foi aplicada por esta alteração.

No registro OTP v10, `team_invite_registrations` fixa duravelmente um convite a um único usuário Auth antes da criação do perfil. `project_id` e `role` ficam fora de `app_metadata` até o convite ser consumido; o perfil também só é criado/reativado depois do commit. A migration `20261215010000_durable_team_invite_registration.sql` altera a reserva para bloquear takeover após esse pin, serializando pin e takeover pelo lock da linha do convite. A recuperação localiza o registro pelo e-mail, exige autenticação de senha antes de consumir o convite e só devolve sessão depois de confirmar o commit e garantir o perfil. Se a criação Auth tiver sido concluída, mas a resposta/pin não tiver sido persistido, a RPC interna localiza a conta órfã pelo `app_metadata` criado pelo servidor e tenta fixar novamente o convite; a conta só é removida quando a RPC de pin retorna `false`, a leitura do registro confirma ausência de pin e o convite já não pertence à reserva original. O corpo HTTP é limitado a 16 KiB durante a leitura do stream, mesmo sem `Content-Length`, e claims OTP incompletas falham fechadas. Os guards foram isolados em `guards.ts` e têm testes Deno para claims incompletas, JSON inválido, payload não-objeto e corpo chunked acima do limite; o workflow de qualidade executa esses testes. O caminho de recuperação também aceita registros duráveis originados de contas v9, permitindo retomar uma conta legada já fixada/confirmada sem exigir que seu `registration_flow` seja reescrito previamente para v10. `/api/auth/login`, `/api/auth/refresh` e `/api/auth/me` bloqueiam registros ainda não confirmados. Falhas ambíguas preservam o usuário e o pin para repetição segura; nenhum cleanup concorrente apaga uma conta já vinculada a um convite.

## Configuração e segurança

Variáveis usadas pelo runtime: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` ou `SUPABASE_SECRET_KEYS`, e `SUPABASE_ANON_KEY` (ou `SUPABASE_PUBLISHABLE_KEY`) para autenticação de senha em cliente isolado. A chave pública é usada somente no cliente de Auth; RPCs e leituras privilegiadas continuam no cliente service-role. Nunca commitar chaves.

O código atual mantém Access-Control-Allow-Origin: *. Isso está documentado como pendência e não foi alterado nem publicado. Qualquer restrição de CORS exige confirmar os domínios oficiais e aprovação antes de republicar a Edge Function.


## Migration v10 — pré-requisitos e implantação

A migration cria `public.team_invite_registrations`, habilita RLS sem conceder acesso a `anon` ou `authenticated`, e restringe as RPCs a `service_role`. Ela também remove escrita direta de `anon`/`authenticated` em `profiles` e concede a `authenticated` somente `UPDATE(display_name)`, pois RLS limita linhas, não colunas. Ela também atualiza as policies conhecidas de leitura de `projects`/`profiles` e atualização do próprio perfil, e adiciona policies restritivas de guarda. Para v10, o helper `jwt_invite_is_committed()` exige que o registro durável esteja em estado `committed` e pertença ao mesmo `auth.uid()` do JWT; v9 mantém a validação de reserva consumida para compatibilidade. Essas guards são importantes porque policies permissivas do PostgreSQL são combinadas por OR: sem a camada restritiva, outra policy permissiva poderia continuar concedendo acesso. A migration não desativa nem altera automaticamente os registros de perfil v9; ela condiciona o acesso autenticado às tabelas protegidas ao convite consumido. Ela redefine as três RPCs de convite para (usando `pg_catalog.btrim(text)` para normalização compatível com PostgreSQL):
- serializar `pin_team_invite_registration` e `reserve_team_invite` com lock da linha de `team_invites`;
- impedir que uma reserva expirada seja tomada depois que um usuário foi fixado ao convite;
- rejeitar o pin de uma reserva não consumida cujo convite já expirou, sem impedir a reconciliação idempotente de um convite já consumido pela mesma reserva;
- permitir commit idempotente somente para o registro fixado;
- impedir release de uma reserva já fixada.

**Atenção:** esta migration é proposta versionada no Git e não foi aplicada ao Supabase. Antes de aplicar em staging, inventariar registros pendentes criados pelo v9, reconciliar manualmente os convites com reserva já substituída, verificar a ausência prévia da tabela, validar as grants efetivas e testar as mudanças de RLS. Não publicar a Edge Function v10 antes da migration estar aplicada e testada no ambiente correspondente.
