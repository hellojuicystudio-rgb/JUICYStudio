# JUICYStudio Frontend

Loading Page + Auth Page em **módulos ES** (Vite + Tailwind CSS 3 em build, lucide). O dashboard (`public/dashboard.*`) é copiado como está para o build.

## Comandos

```bash
cd frontend
npm install
npm run dev      # servidor local
npm run lint     # ESLint (no-undef, imports)
npm test         # teste de fumaça do fluxo (vitest + jsdom)
npm run build    # gera frontend/dist
```

## Estrutura

```text
frontend/
├── index.html                  # markup + ponto de entrada
├── public/                     # copiado sem alteração (dashboard.*, config.js)
├── tests/smoke.test.js
└── src/
    ├── main.js                 # ordem de inicialização
    ├── styles/main.css         # CSS da Loading/Auth Page + Tailwind
    ├── config/                 # URL da função de auth (VITE_JUICY_API_BASE)
    ├── lib/                    # api.js (juicyAuth), session.js
    └── modules/
        ├── ascii-waves/        # fundo de ondas ASCII 2D (canvas)
        ├── loading/            # sequência de loading e transições de estágio
        └── auth/               # dom, state, hints/erros inline, OTP/code-slots,
                                # identidade, eventos, botão liquid e submit
```

## Observações

- `src/modules/auth/mock-users.js` é uma lista **mock** usada só no banner "Entrar como ..."; o login real passa por `juicyAuth` (`/api/auth/identify` e `/api/auth/login`).
- O dashboard consulta `public.projects` e `public.profiles` com access token e RLS. O schema atual não possui tabelas de métricas/pedidos/leads; não há números fictícios.
- Cloudflare Pages: o workflow roda lint, testes e build e publica `frontend/dist` no projeto `juicystudio`. Exige `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` nos GitHub Actions secrets.
