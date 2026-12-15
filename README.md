<div align="center">

<img src="https://capsule-render.vercel.app/api?type=soft&height=200&color=0:0B0B0D,55:18181B,100:BED2C3&text=JUICYStudio&fontSize=64&fontColor=E6EAE3&fontAlignY=42&desc=Beyond%20the%20ordinary.&descSize=20&descAlignY=64&animation=fadeIn" width="100%" alt="JUICYStudio — Beyond the ordinary." />

**Technology · Innovation · Creativity**

[![Site](https://img.shields.io/badge/juicystudio.pages.dev-0B0B0D?style=flat-square&logo=cloudflare&logoColor=white)](https://juicystudio.pages.dev)
[![Vite](https://img.shields.io/badge/Vite-0B0B0D?style=flat-square&logo=vite&logoColor=white)](frontend/README.md)
[![Supabase](https://img.shields.io/badge/Supabase-0B0B0D?style=flat-square&logo=supabase&logoColor=3ECF8E)](supabase/functions/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-0B0B0D?style=flat-square&logo=cloudflare&logoColor=F38020)](workers)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-BED2C3?style=flat-square)](LICENSE)

[Plataforma](#plataforma) ·
[Arquitetura](#arquitetura) ·
[Módulos](#módulos) ·
[Stack](#stack) ·
[Desenvolvimento](#desenvolvimento) ·
[Segurança](#segurança) ·
[Estrutura](#estrutura)

</div>

---

## Plataforma

A base digital da **JUICYStudio**: autenticação, dashboard, páginas
públicas de clientes e automações de borda em um único repositório
modular.

A linguagem visual é minimalista e limpa — pretos profundos
(`#0B0B0D`, `#18181B`), off-white `#E6EAE3` e o verde-sálvia
`#BED2C3` como acento. Os componentes
líquidos se separam, se fundem e retornam; sem vidro translúcido,
sem blur de fundo, sem efeito emprestado.

## Arquitetura

As fronteiras são registradas em
[`docs/architecture/ADR-001`](docs/architecture/ADR-001-auth-cloudflare-boundaries.md)
e valem para todo o código:

- **Identidade no Supabase.** A função de autenticação é a única
  autoridade de login, senha, OTP e sessão.
- **Workers são API, não identidade.** O gateway cuida de pedidos e
  administração; o worker de notificações cuida só de notificações.
  Nenhum dos dois emite credencial nem guarda senha.
- **Segredo só no servidor.** Chaves privilegiadas vivem em secrets do
  Cloudflare/Supabase. O navegador nunca as vê.
- **Sessão validada no servidor.** O Worker confirma o access token em
  na rota de sessão da função de autenticação, antes de qualquer
  ação administrativa.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#18181B", "primaryTextColor": "#E6EAE3", "primaryBorderColor": "#BED2C3", "lineColor": "#BED2C3", "secondaryColor": "#0B0B0D", "tertiaryColor": "#0B0B0D", "fontFamily": "Inter, sans-serif", "fontSize": "15px"}, "flowchart": {"curve": "basis", "nodeSpacing": 45, "rankSpacing": 55, "padding": 14}}}%%
flowchart TD
    U(["Visitante / membro"]) --> FE["Frontend<br/>Vite + Tailwind"]
    FE -->|"login · OTP"| AUTH["Autenticação<br/>Supabase"]
    FE -->|"token + RLS"| DB[("PostgreSQL")]
    AUTH --> DB
    FE --> API["Gateway de pedidos<br/>Cloudflare Worker"]
    API -->|"valida sessão"| AUTH
    API --> DB
    NOTIF["Worker de notificações"] -->|"confirmação"| U

    classDef dark fill:#18181B,stroke:#2B2B2B,stroke-width:1px,color:#E6EAE3,rx:16,ry:16
    classDef red fill:#BED2C3,stroke:#BED2C3,stroke-width:1px,color:#0B0B0D,rx:16,ry:16
    class U,FE,DB,API,NOTIF dark
    class AUTH red
```

## Módulos

**`frontend/`** — Loading, autenticação e dashboard em módulos ES
(Vite + Tailwind CSS 3 + Lucide), com entradas públicas de projetos
e módulos isolados de ondas ASCII, catálogo e WhatsApp
click-to-chat. Detalhes em [`frontend/README.md`](frontend/README.md).

**`supabase/functions/`** — Identificação, login e cadastro
por convite OTP. A única porta de entrada da plataforma.

**`workers/`** — Gateway de submissão pública de pedidos e gestão
administrativa, com Turnstile validado no servidor, rate limit, limite
de corpo e auditoria; e worker de notificações de orçamento, separado
da API administrativa por decisão de arquitetura. Versionados;
publicação aguarda aprovação.

**`skills/`** — Skills de design e animação pelas quais as
alterações de código passam antes do commit.

**`docs/`** — Arquitetura, design dos componentes líquidos e checklist
de prontidão. O porquê de cada decisão fica escrito, incluindo o que
ainda é futuro: a central de Integrações e a conexão empresarial de
WhatsApp estão documentadas em
[`docs/architecture/`](docs/architecture/WHATSAPP-AND-INTEGRATIONS-LATER.md),
não implementadas.

## Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=js,tailwind,vite,supabase,postgres,cloudflare,workers,githubactions&theme=dark&perline=4" width="340" alt="JavaScript, Tailwind, Vite, Supabase, PostgreSQL, Cloudflare, Workers e GitHub Actions" />

<sub>Interface em Vite + Tailwind · identidade no Supabase · dados em PostgreSQL com RLS · borda em Cloudflare Workers · qualidade com ESLint, Vitest e GitHub Actions</sub>

</div>

## Desenvolvimento

```bash
cd frontend
npm ci
npm run dev
```

Antes de commitar:

```bash
npm run lint
npm test
npm run build
npm run verify:build
bash ../scripts/check-no-personal-data.sh
```

O deploy publica `frontend/dist` no Cloudflare Pages depois de lint,
testes e build. PRs rodam o workflow de qualidade, incluindo os testes
dos Workers, sem fazer deploy.

## Segurança

As regras completas estão em [`AGENTS.md`](AGENTS.md). O essencial:

- Nenhum segredo, token ou dado pessoal no repositório — exemplos usam
  dados fictícios (`usuario-teste@example.com`).
- O workflow `secret-and-pii-scan` bloqueia credenciais, CPF e e-mails
  reais em todo push e PR.
- Banco, RLS, Edge Functions e deploys só mudam com aprovação explícita.
- Commits em português: `tipo: descrição curta`.

## Estrutura

```text
JUICYStudio/
├── frontend/            interface — login, dashboard, páginas de projetos
├── supabase/            autenticação e migrações
├── workers/             gateway de pedidos · notificações
├── skills/              design e animação
├── docs/                arquitetura · design · operação
├── scripts/             varredura de segredos e dados pessoais
└── .github/workflows/   deploy · qualidade · segurança
```

## Licença

Código proprietário da JUICYStudio, todos os direitos reservados. A
visibilidade pública não concede licença de uso ou redistribuição.
Detalhes em [`LICENSE`](LICENSE).

<div align="center">

**JUICYStudio**

<img src="https://capsule-render.vercel.app/api?type=soft&height=90&color=0:BED2C3,45:18181B,100:0B0B0D&section=footer" width="100%" alt="" />

</div>
