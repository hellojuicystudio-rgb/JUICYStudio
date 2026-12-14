# JUICYStudio Frontend

Loading Page + Auth Page em módulos ES (Vite + Tailwind CSS 3 em build, lucide). O dashboard (public/dashboard.*) é copiado como está para o build. A página pública do cardápio Castro é uma segunda entrada HTML processada pelo Vite.

## Comandos

    cd frontend
    npm ci
    npm run dev
    npm run lint
    npm test
    npm run build
    npm run verify:build

## Estrutura

    frontend/
    ├── index.html                    # Loading + autenticação
    ├── castro.html                   # Entrada pública do cardápio (Vite)
    ├── public/                       # dashboard.*, config.js e assets estáticos
    ├── scripts/
    │   └── verify-build.mjs          # confere páginas e assets publicados
    ├── tests/
    │   ├── smoke.test.js
    │   ├── castro-data.test.js
    │   ├── castro-catalog.test.js
    │   └── whatsapp.test.js
    └── src/
        ├── main.js
        ├── styles/main.css
        ├── config/
        ├── lib/
        └── modules/
            ├── ascii-waves/
            ├── loading/
            ├── auth/
            ├── castro-catalog/
            │   ├── index.js
            │   └── main.js
            ├── castro-data/
            └── whatsapp/
                └── index.js

## Página pública Castro

- castro.html fica na raiz do projeto Vite para que o bundler processe os imports e gere os assets finais.
- Não colocar uma página HTML em public/ se ela importar módulos de src/: arquivos de public/ são copiados sem processamento e podem apontar para módulos que não existem no build.
- npm run verify:build valida que dist/index.html, dist/castro.html e seus assets locais foram gerados.
- Os testes do catálogo cobrem renderização segura, estado vazio, indisponibilidade e o atributo aria-busy.

## Módulo WhatsApp

- src/modules/whatsapp/index.js é o módulo isolado de links click-to-chat.
- createWhatsAppLink(phone, message) gera um endereço https://wa.me/ com a mensagem pré-preenchida.
- O módulo não chama a WhatsApp Cloud API, não acessa a API key da Juice e não contém segredos.
- O WhatsApp abre a conversa; a pessoa confirma o envio dentro do aplicativo.
- O telefone deve ser informado em formato internacional, com código do país. O número comercial oficial da Castro ainda precisa ser conectado ao ponto de contato do site.

## Observações

- O login real passa por juicyAuth (/api/auth/identify e /api/auth/login).
- O dashboard consulta public.projects e public.profiles com access token e RLS. O schema atual não possui tabelas de métricas/pedidos/leads; não há números fictícios.
- Cloudflare Pages: o workflow de produção roda lint, testes e build antes de publicar frontend/dist no projeto juicystudio. O workflow de qualidade da PR também executa a verificação dos assets e os testes do Worker, sem fazer deploy.
