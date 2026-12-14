# JUICYStudio

Repositório do frontend de autenticação e dashboard da JUICYStudio, da função de autenticação no Supabase e de um Worker de notificações.

## Estrutura
- `frontend/`: interface em Vite (login, cadastro por convite OTP e dashboard). Veja `frontend/README.md`.
- `supabase/functions/juicy-auth/`: Edge Function de autenticação (v7 publicada). Veja o README da pasta.
- `workers/castro-bbq-notifications/`: Worker que envia confirmação de orçamento para o site da Castro BBQ.

## Regras
As regras para agentes e colaboradores estão em `AGENTS.md`. Antes de commitar, rode `bash scripts/check-no-personal-data.sh`.
