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

A função depende de tabelas e RPCs do projeto Juice, incluindo profiles, projects, team_invites, check_auth_rate_limit, consume_team_invite e create_profile_for_user. As definições e migrações dessas dependências precisam estar versionadas e conferidas antes de considerar a instalação reproduzível. Esta branch não contém ainda uma baseline completa de migrações do banco Juice.

## Configuração e segurança

Variáveis usadas pelo runtime: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou SUPABASE_SECRET_KEYS. Nunca commitar essas chaves.

O código atual mantém Access-Control-Allow-Origin: *. Isso está documentado como pendência e não foi alterado nem publicado. Qualquer restrição de CORS exige confirmar os domínios oficiais e aprovação antes de republicar a Edge Function.
