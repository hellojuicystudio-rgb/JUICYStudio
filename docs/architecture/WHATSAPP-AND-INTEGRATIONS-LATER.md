# WhatsApp e integrações — decisão adiada

Status: **documentado para uma etapa futura; não implementar agora.**

Data da decisão: 2026-12-14.

## 1. Castro BBQ: solicitação pública

O formulário público da Castro continua independente da conexão empresarial gerenciada pela JUICYStudio.

Fluxo desejado:
1. A pessoa acessa a página de solicitação por um link público.
2. Preenche os campos da solicitação.
3. A página abre o WhatsApp do próprio visitante com uma mensagem previamente montada.
4. O visitante revisa e envia a mensagem pelo aplicativo.

Esse fluxo usa um link de conversa do WhatsApp (por exemplo, `wa.me`). Não depende de uma sessão empresarial conectada no painel, nem da API key da JUICYStudio, nem de token privado da Meta no navegador. Abrir o link não envia a mensagem automaticamente: o visitante confirma o envio no WhatsApp.

O módulo público `frontend/src/modules/whatsapp/` deve permanecer restrito à criação e validação desses links.

## 2. JUICYStudio: central administrativa de integrações

Em uma etapa posterior, a dashboard da JUICYStudio terá uma área própria **Integrações**, organizada por provedores e serviços. Exemplos previstos:
- WhatsApp Business;
- n8n;
- webhooks e APIs;
- outras integrações que venham a ser aprovadas.

A área deverá permitir que o proprietário ou a equipe autorizada configure integrações para cada cliente/projeto, acompanhe o estado da conexão e administre suas configurações.

## 3. Conexão empresarial do WhatsApp

A conexão gerenciada no painel é separada do link público da Castro.

A direção preferida é usar os mecanismos oficiais da Meta para onboarding e autorização de contas empresariais, armazenando credenciais exclusivamente no backend e vinculando cada conexão ao cliente/projeto correto.

**QR Code não está decidido como requisito.** QR Code de pareamento do WhatsApp Web não deve ser tratado como equivalente ao onboarding oficial da Cloud API. Antes de implementar, verificar quais opções oficiais da Meta estão disponíveis para a experiência pretendida. Não adotar bibliotecas ou sessões não oficiais de WhatsApp Web como atalho.

## 4. Separação de responsabilidades e segurança

- O módulo público da Castro apenas prepara o link e a mensagem.
- A central de Integrações pertence à dashboard administrativa da JUICYStudio.
- A API oficial da Meta é usada pelo backend para operações empresariais autorizadas.
- API keys da JUICYStudio, tokens da Meta e demais segredos nunca devem ser enviados ao frontend público.
- Cada credencial deve ficar isolada por cliente/projeto, com autorização e controle de acesso no servidor.
- A integração empresarial não deve ser acoplada ao formulário público da Castro.

## 5. Fora do escopo desta etapa

Não criar agora a central de Integrações, não conectar contas empresariais, não configurar QR Code, não integrar automações e não publicar gateway de WhatsApp. Retomar somente depois de concluídas as prioridades atuais do projeto e mediante nova decisão de implementação.

Este documento registra a decisão arquitetural; não representa implementação nem conexão ativa.
