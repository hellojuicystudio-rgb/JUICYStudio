#!/usr/bin/env bash
# Falha se houver credenciais ou dados pessoais nos arquivos versionados.
# Uso: bash scripts/check-no-personal-data.sh
set -u
fail=0

# Credenciais conhecidas (tokens do GitHub, chaves Stripe/Supabase secretas, JWTs, chaves privadas, AWS)
SECRET_RE='(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk_(live|test)_[A-Za-z0-9]{10,}|sb_secret_[A-Za-z0-9_]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16})'

# E-mails: só domínios de exemplo são permitidos
EMAIL_RE='[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
ALLOWED_EMAIL_RE='@(example\.(com|org|net)|x\.co)$'

# CPF e telefone brasileiro
CPF_RE='[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}'

files=$(git ls-files | grep -vE '(^|/)package-lock\.json$|(^|/)scripts/check-no-personal-data\.sh$')

if hits=$(echo "$files" | xargs -r grep -nIE "$SECRET_RE" 2>/dev/null) && [ -n "$hits" ]; then
  echo "ERRO: possível credencial encontrada:"; echo "$hits" | sed -E 's/(.{0,20}).*/\1[...]/'; fail=1
fi

emails=$(echo "$files" | xargs -r grep -nIoE "$EMAIL_RE" 2>/dev/null | grep -vE "$ALLOWED_EMAIL_RE" || true)
if [ -n "$emails" ]; then
  echo "ERRO: e-mail real encontrado (use placeholder ou domínio example.com):"; echo "$emails"; fail=1
fi

cpfs=$(echo "$files" | xargs -r grep -nIE "$CPF_RE" 2>/dev/null || true)
if [ -n "$cpfs" ]; then
  echo "ERRO: possível CPF encontrado:"; echo "$cpfs" | sed -E 's/(.{0,20}).*/\1[...]/'; fail=1
fi

if [ "$fail" -eq 0 ]; then echo "OK: nenhum segredo ou dado pessoal encontrado."; fi
exit $fail
