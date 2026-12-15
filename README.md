<div align="center">

<img src="https://capsule-render.vercel.app/api?type=soft&height=200&color=0:0A0A0A,60:2B0A0A,100:FF2E1F&text=JUICYStudio&fontSize=64&fontColor=FFFFFF&fontAlignY=42&desc=Beyond%20the%20ordinary.&descSize=20&descAlignY=64&animation=fadeIn" width="100%" alt="JUICYStudio — Beyond the ordinary." />

**Technology · Innovation · Creativity**

[![Site](https://img.shields.io/badge/juicystudio.pages.dev-0A0A0A?style=flat-square&logo=cloudflare&logoColor=white)](https://juicystudio.pages.dev)
[![Vite](https://img.shields.io/badge/Vite-0A0A0A?style=flat-square&logo=vite&logoColor=white)](frontend/README.md)
[![Supabase](https://img.shields.io/badge/Supabase-0A0A0A?style=flat-square&logo=supabase&logoColor=3ECF8E)](supabase/functions/juicy-auth)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-0A0A0A?style=flat-square&logo=cloudflare&logoColor=F38020)](workers)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-FF2E1F?style=flat-square)](LICENSE)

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

A linguagem visual é minimalista e limpa — off-black, branco e um
gradiente que termina em **Juicy Red `#FF2E1F`**. Os componentes
líquidos se separam, se fundem e retornam; sem vidro translúcido,
sem blur de fundo, sem efeito emprestado.

> JUICY is a Lab.™

## Arquitetura

As fronteiras são registradas em
[`docs/architecture/ADR-001`](docs/architecture/ADR-001-auth-cloudflare-boundaries.md)
e valem para todo o código:

- **Identidade no Supabase.** A Edge Function `juicy-auth` é a única
  autoridade de login, senha, OTP e sessão.
- **Workers são API, não identidade.** `castro-api` cuida de pedidos e
  administração; `castro-bbq-notifications` cuida só de notificações.
  Nenhum dos dois emite credencial nem guarda senha.
- **Segredo só no servidor.** Chaves privilegiadas vivem em secrets do
  Cloudflare/Supabase. O navegador nunca as vê.
- **Sessão validada no servidor.** O Worker confirma o access token em
  `juicy-auth/api/auth/me` antes de qualquer ação administrativa.

```mermaid
flowchart LR
    U([Visitante / membro]) --> FE["Frontend<br/>Vite + Tailwind"]
    FE -->|"login · OTP"| AUTH["juicy-auth<br/>Supabase Edge Function"]
    FE -->|"token + RLS"| DB[("PostgreSQL")]
    AUTH --> DB
    FE --> API["castro-api<br/>Cloudflare Worker"]
    API -->|"valida sessão"| AUTH
    API --> DB
    NOTIF["castro-bbq-notifications<br/>Cloudflare Worker"] -->|"confirmação"| U
```

## Módulos

**`frontend/`** — Loading, autenticação e dashboard em módulos ES
(Vite + Tailwind CSS 3 + Lucide), com entrada pública para o cardápio
Castro e módulos isolados de ondas ASCII, catálogo e WhatsApp
click-to-chat. Detalhes em [`frontend/README.md`](frontend/README.md).

**`supabase/functions/juicy-auth/`** — Identificação, login e cadastro
por convite OTP. A única porta de entrada da plataforma.

**`workers/castro-api/`** — Gateway de submissão pública de pedidos e
gestão administrativa, com Turnstile validado no servidor, rate limit,
limite de corpo e auditoria. Versionado; publicação aguarda aprovação.

**`workers/castro-bbq-notifications/`** — Confirmação de orçamento do
site Castro BBQ, separada da API administrativa por decisão de
arquitetura.

**`skills/`** — Skills de design e animação (Claude, Codex e EGM) pelas
quais as alterações de código passam antes do commit.

**`docs/`** — Arquitetura, design dos componentes líquidos e checklist
de prontidão. O porquê de cada decisão fica escrito, incluindo o que
ainda é futuro: a central de Integrações e a conexão empresarial de
WhatsApp estão documentadas em
[`docs/architecture/`](docs/architecture/WHATSAPP-AND-INTEGRATIONS-LATER.md),
não implementadas.

## Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=js,tailwind,vite,supabase,postgres,cloudflare,workers,githubactions&theme=dark&perline=8" alt="JavaScript, Tailwind, Vite, Supabase, PostgreSQL, Cloudflare, Workers e GitHub Actions" />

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
├── frontend/            interface — login, dashboard, cardápio Castro
├── supabase/            juicy-auth e migrações do módulo Castro
├── workers/             castro-api · castro-bbq-notifications
├── skills/              design e animação — claude · codex · egm
├── docs/                arquitetura · design · operação
├── scripts/             varredura de segredos e dados pessoais
└── .github/workflows/   deploy · qualidade · segurança
```

## Licença

Código proprietário da JUICYStudio, todos os direitos reservados. A
visibilidade pública não concede licença de uso ou redistribuição.
Detalhes em [`LICENSE`](LICENSE).

<div align="center">

**JUICYStudio Lab®**

<sub>Designed in Goiânia, GO — 16.6869° S, 49.2648° W</sub>

<img src="https://capsule-render.vercel.app/api?type=soft&height=90&color=0:FF2E1F,40:2B0A0A,100:0A0A0A&section=footer" width="100%" alt="" />

</div>
