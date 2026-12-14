# juicy-auth (Supabase Edge Function)

## Estado do código

- Código versionado nesta branch: **v9**, sincronizado do repositório anterior para revisão.
- Última versão publicada registrada no histórico deste projeto: **v7**.
- A v9 **não deve ser considerada publicada** até que a versão ativa seja confirmada diretamente no painel/logs do Supabase.
- verify_jwt = false permanece inalterado.

Este README descreve o estado conhecido do repositório, não prova o estado atual do projeto remoto. Antes de qualquer publicação, comparar o código remoto com esta versão, revisar migrações e obter aprovação explícita.

## Endpoints

/api/auth/identify, /api/auth/login, /api/auth/register-otp, /api/invites/generate, /api/auth/me e /api/auth/refresh.

## Dependências do banco

A função depende das tabelas `profiles`, `projects` e `team_invites`, além das RPCs `check_auth_rate_limit`, `create_profile_for_user`, `reserve_team_invite`, `commit_team_invite` e `release_team_invite`.

Assinaturas verificadas por leitura no projeto remoto em 2026-12-14:

- `reserve_team_invite(p_code_hash text, p_reservation_id uuid)` retorna `TABLE(invite_id uuid, project_id uuid, role text)`. Reserva atomicamente um convite não consumido e ainda válido; uma reserva anterior pode ser retomada pelo mesmo identificador ou substituída após dois minutos.
- `commit_team_invite(p_invite_id uuid, p_reservation_id uuid)` retorna `boolean`. Confirma somente a reserva correspondente e é idempotente para o mesmo identificador já consumido.
- `release_team_invite(p_invite_id uuid, p_reservation_id uuid)` retorna `boolean`. Libera somente a reserva correspondente ainda não consumida.

O código v9 não chama `consume_team_invite`; essa RPC não é dependência do fluxo atual. As definições SQL completas, grants e baseline das demais dependências ainda precisam ser versionados e verificados antes de considerar a instalação reproduzível. Nenhuma migração do projeto Juice foi aplicada por esta alteração.

No registro OTP, a v9 grava metadados de reconciliação gerados no servidor. Se a resposta do commit for ambígua, a função preserva usuário/perfil/reserva e retorna `REGISTRATION_PENDING`; uma repetição com o mesmo e-mail e senha pode reconciliar o commit. Se a reserva já tiver sido tomada por outra tentativa após o lease de dois minutos, a reconciliação não é automática e exige revisão operacional.

## Configuração e segurança

Variáveis usadas pelo runtime: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou SUPABASE_SECRET_KEYS. Nunca commitar essas chaves.

O código atual mantém Access-Control-Allow-Origin: *. Isso está documentado como pendência e não foi alterado nem publicado. Qualquer restrição de CORS exige confirmar os domínios oficiais e aprovação antes de republicar a Edge Function.
