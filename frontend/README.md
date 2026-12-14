# JUICYStudio Frontend

Loading Page + Auth Page em **módulos ES** (Vite + Tailwind CSS 3 em build, lucide). O dashboard (`public/dashboard.*`) é copiado como está para o build.

## Comandos

```bash
cd frontend
npm install
npm run dev      # servidor local
npm run lint     # ESLint (no-undef, imports)
npm test         # testes (vitest + jsdom)
npm run build    # gera frontend/dist
```

## Estrutura

```text
frontend/
├── index.html
├── public/                       # dashboard.*, config.js
├── tests/
│   ├── smoke.test.js
│   └── whatsapp.test.js
└── src/
    ├── main.js
    ├── styles/main.css
    ├── config/                   # URL da função de auth
    ├── lib/                      # api.js (juicyAuth), session.js
    └── modules/
        ├── ascii-waves/
        ├── loading/
        ├── auth/
        └── whatsapp/
            └── index.js          # links wa.me; sem API key ou token
```

## Módulo WhatsApp

- `src/modules/whatsapp/index.js` é o módulo isolado de links click-to-chat.
- `createWhatsAppLink(phone, message)` gera um endereço `https://wa.me/` com a mensagem pré-preenchida.
- O módulo não chama a WhatsApp Cloud API, não acessa a API key da Juice e não contém segredos.
- O WhatsApp abre a conversa; a pessoa confirma o envio dentro do aplicativo.
- O telefone deve ser informado em formato internacional, com código do país. O número comercial oficial da Castro ainda precisa ser conectado ao ponto de contato do site.

## Observações

- O login real passa por `juicyAuth` (`/api/auth/identify` e `/api/auth/login`).
- O dashboard consulta `public.projects` e `public.profiles` com access token e RLS. O schema atual não possui tabelas de métricas/pedidos/leads; não há números fictícios.
- Cloudflare Pages: o workflow roda lint, testes e build e publica `frontend/dist` no projeto `juicystudio`. Exige `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` nos GitHub Actions secrets.
