<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=220&color=0:0A0A0A,55:1A0505,100:FF2E1F&text=JUICYStudio&fontSize=72&fontColor=FFFFFF&fontAlignY=38&desc=Beyond%20the%20ordinary.&descSize=22&descAlignY=58&animation=fadeIn" width="100%" alt="JUICYStudio — Beyond the ordinary." />

<a href="https://juicystudio.pages.dev">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=22&duration=2600&pause=900&color=FF2E1F&center=true&vCenter=true&width=720&lines=Technology+%E2%80%A2+Innovation+%E2%80%A2+Creativity;Autentica%C3%A7%C3%A3o%2C+dashboard+e+automa%C3%A7%C3%A3o;Design+l%C3%ADquido%2C+c%C3%B3digo+modular;JUICY+is+a+Lab.%E2%84%A2" alt="Technology • Innovation • Creativity" />
</a>

<br/>

[![Site](https://img.shields.io/badge/site-juicystudio.pages.dev-FF2E1F?style=for-the-badge&logo=cloudflare&logoColor=white)](https://juicystudio.pages.dev)
[![Frontend](https://img.shields.io/badge/frontend-Vite%20%2B%20Tailwind-0A0A0A?style=for-the-badge&logo=vite&logoColor=white)](frontend/README.md)
[![Backend](https://img.shields.io/badge/backend-Supabase-0A0A0A?style=for-the-badge&logo=supabase&logoColor=3ECF8E)](supabase/functions/juicy-auth)
[![Edge](https://img.shields.io/badge/edge-Cloudflare%20Workers-0A0A0A?style=for-the-badge&logo=cloudflareworkers&logoColor=F38020)](workers)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-FF2E1F?style=for-the-badge)](LICENSE)

<br/>

[**Plataforma**](#-a-plataforma) ·
[**Arquitetura**](#-arquitetura) ·
[**Módulos**](#-módulos) ·
[**Stack**](#-stack) ·
[**Rodando local**](#-rodando-local) ·
[**Segurança**](#-segurança-e-qualidade) ·
[**Estrutura**](#-estrutura-do-repositório)

</div>

---

## ✦ A plataforma

A **JUICYStudio** é a base digital do estúdio: uma plataforma modular que
concentra autenticação, dashboard, páginas públicas de clientes e
automações de borda — tudo desenhado, construído e operado dentro de casa.

Nada aqui é template. A interface nasce de um sistema visual próprio
(off-black, branco e **Juicy Red `#FF2E1F`**), com componentes líquidos que
se separam, se fundem e retornam — sem vidro, sem blur, sem atalho.

> **JUICY is a Lab.™** — cada módulo é um experimento que virou produto.

### O que vive aqui

| | |
|---|---|
| 🔐 **Autenticação própria** | Login e cadastro por convite OTP, com Edge Function dedicada no Supabase |
| 📊 **Dashboard do estúdio** | Projetos e perfis consultados com access token e RLS — sem números fictícios |
| 🍖 **Página pública Castro** | Cardápio público processado pelo Vite, com catálogo e contato via WhatsApp |
| ⚡ **Workers de borda** | API e notificações de orçamento rodando em Cloudflare Workers |
| 🛡️ **Segurança por padrão** | Varredura automática de segredos e dados pessoais em todo push e PR |
| 🧩 **Skills de design** | Módulos de animação e design que revisam o código antes do commit |

---

## ✦ Arquitetura

```mermaid
flowchart LR
    U([Visitante / membro]) --> FE

    subgraph CF["☁️ Cloudflare"]
        FE["Frontend · Vite + Tailwind<br/>login · dashboard · cardápio Castro"]
        W1["Worker castro-api<br/>pedidos e administração"]
        W2["Worker castro-bbq-notifications<br/>confirmação de orçamento"]
    end

    subgraph SB["🗄️ Supabase"]
        AUTH["Edge Function juicy-auth<br/>identify · login · register-otp"]
        DB[("PostgreSQL + RLS<br/>projects · profiles")]
    end

    FE -->|"autenticação"| AUTH
    FE -->|"access token + RLS"| DB
    AUTH --> DB
    FE --> W1
    W1 --> DB
    W2 -->|"e-mail de confirmação"| U
```

A fronteira é clara: **o navegador nunca guarda segredo de servidor**.
Autenticação passa pela Edge Function, dados passam por RLS, e as
automações vivem em Workers isolados — cada um com seu próprio README,
testes e limites.

---

## ✦ Módulos

### 🖥️ `frontend/` — a interface

Loading page, autenticação e dashboard em módulos ES com **Vite** e
**Tailwind CSS 3**, ícones **Lucide** e uma segunda entrada pública para o
cardápio Castro. Módulos isolados para ondas ASCII, loading, auth,
catálogo e links de WhatsApp click-to-chat.

→ Detalhes em [`frontend/README.md`](frontend/README.md)

### 🔐 `supabase/functions/juicy-auth/` — a identidade

Edge Function de autenticação da plataforma: identificação do usuário,
login e cadastro por convite OTP com validade curta. É a única porta de
entrada — o frontend conversa com ela, nunca direto com credenciais.

### ⚡ `workers/` — a borda

- **`castro-api`** — gateway de pedidos públicos e administração do Castro,
  com testes próprios e `wrangler.toml` versionado.
- **`castro-bbq-notifications`** — confirmação de orçamento do site Castro
  BBQ, com rate limit e validação anti-bot na borda.

### 🧩 `skills/` — o olhar

Skills de animação e design (módulos separados para Claude e Codex) pelas
quais qualquer alteração de código passa antes de ser commitada. Design
não é etapa final aqui — é portão de qualidade.

### 📚 `docs/` — a memória

Decisões de arquitetura (ADRs), desenho dos componentes líquidos e
checklist de prontidão operacional. O porquê de cada escolha fica escrito.

---

## ✦ Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=js,html,css,tailwind,vite,supabase,postgres,cloudflare,githubactions&theme=dark" alt="JavaScript, HTML, CSS, Tailwind, Vite, Supabase, PostgreSQL, Cloudflare e GitHub Actions" />

</div>

| Camada | Tecnologia |
|---|---|
| Interface | Vite 8 · Tailwind CSS 3 · módulos ES · Lucide |
| Autenticação | Supabase Edge Functions (Deno) |
| Dados | PostgreSQL com Row Level Security |
| Borda | Cloudflare Workers + Pages |
| Qualidade | ESLint · Vitest · GitHub Actions |
| Design | Sistema visual próprio · componentes líquidos (EGM) |

---

## ✦ Rodando local

```bash
git clone https://github.com/hellojuicystudio-rgb/JUICYStudio.git
cd JUICYStudio/frontend

npm ci
npm run dev        # ambiente de desenvolvimento
```

Antes de qualquer commit, o ritual completo:

```bash
npm run lint       # ESLint
npm test           # Vitest
npm run build      # build de produção
npm run verify:build
bash ../scripts/check-no-personal-data.sh
```

O deploy de produção roda lint, testes e build antes de publicar no
Cloudflare Pages. PRs passam pelo workflow de qualidade, que também
executa os testes dos Workers — sem fazer deploy.

---

## ✦ Segurança e qualidade

Este repositório é público para ser visto, não para vazar. As regras
vivem em [`AGENTS.md`](AGENTS.md) e valem para pessoas e agentes de IA:

- 🚫 **Nenhum segredo no código** — tokens e chaves de servidor moram em
  secrets do Cloudflare/Supabase, nunca no bundle do navegador.
- 🚫 **Nenhum dado pessoal** — exemplos usam dados fictícios
  (`usuario-teste@example.com`); listas de usuários não existem no frontend.
- 🔍 **Varredura automática** — o workflow `secret-and-pii-scan` bloqueia
  credenciais conhecidas, CPF e e-mails reais em todo push e PR.
- 🧪 **Teste antes do deploy** — lint, testes unitários e verificação de
  assets publicados são portões, não sugestões.
- 📝 **Commits em português** — `tipo: descrição curta`, sempre.

---

## ✦ Estrutura do repositório

```text
JUICYStudio/
├── frontend/                  # interface: login, dashboard, cardápio Castro
│   ├── src/modules/           # ascii-waves · loading · auth · catálogo · whatsapp
│   ├── tests/                 # smoke, catálogo e WhatsApp
│   └── scripts/               # verificação do build publicado
├── supabase/
│   ├── functions/juicy-auth/  # Edge Function de autenticação
│   └── migrations-castro/     # migrações do módulo Castro
├── workers/
│   ├── castro-api/            # gateway de pedidos e administração
│   └── castro-bbq-notifications/  # confirmação de orçamento
├── skills/                    # skills de design e animação (claude/ · codex/ · egm/)
├── docs/                      # arquitetura · design · operação
├── scripts/                   # varredura de dados pessoais e segredos
└── .github/workflows/         # deploy, qualidade e varredura de segurança
```

---

## ✦ Licença

Repositório de código proprietário da **JUICYStudio** — todos os direitos
reservados. A visibilidade pública não concede licença de uso, cópia ou
redistribuição. Detalhes em [`LICENSE`](LICENSE).

<div align="center">

<br/>

**JUICYStudio Lab®** · Beyond the ordinary.

<sub>Designed in Goiânia, GO — 16.6869° S, 49.2648° W</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&height=110&color=0:FF2E1F,55:1A0505,100:0A0A0A&section=footer" width="100%" alt="" />

</div>
