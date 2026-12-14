# WhatsApp e integrações — decisão registrada, implementação adiada

**Status:** requisito documentado para uma etapa futura. Não implementar nesta etapa.
**Data:** 2026-12-14.

## 1. Solicitação pública da Castro BBQ

O formulário público da Castro é independente da conexão empresarial gerenciada pela JUICYStudio.

Fluxo desejado:
1. A pessoa acessa a página pública por um link.
2. Preenche os campos da solicitação.
3. A página abre o WhatsApp da própria pessoa com uma mensagem pré-preenchida.
4. A pessoa revisa e confirma o envio dentro do WhatsApp.

Esse fluxo usa um link de conversa, como `wa.me`. Abrir o link não envia a mensagem automaticamente. Não depende de sessão empresarial conectada no painel, da API key da JUICYStudio ou de token privado da Meta no navegador.

O módulo `frontend/src/modules/whatsapp/` deve permanecer restrito a criar e validar links públicos click-to-chat.

## 2. Central Integrações da JUICYStudio

Em etapa futura, a dashboard terá uma área própria **Integrações**, organizada em módulos independentes por provedor/serviço. Exemplos:
- WhatsApp Business;
- n8n;
- webhooks;
- APIs de terceiros;
- outros serviços aprovados.

A área será usada pelo proprietário e pela equipe autorizada para configurar integrações por cliente/projeto, acompanhar estado da conexão e administrar configurações.

## 3. Conexão empresarial do WhatsApp

A experiência desejada é que o proprietário abra a área Integrações no painel da JUICYStudio e conecte o WhatsApp Business por um fluxo com **QR Code**.

Esse QR Code é um requisito de experiência desejada, mas a compatibilidade com os mecanismos oficiais da Meta ainda precisa ser pesquisada e confirmada antes da implementação.

Regras:
- Não tratar o link público `wa.me` como conexão empresarial.
- Não assumir que o Embedded Signup oficial da Meta é o mesmo que pareamento por QR Code.
- Não adotar bibliotecas/sessões não oficiais do WhatsApp Web como atalho sem uma decisão explícita sobre riscos e manutenção.
- Se a Meta não oferecer oficialmente o fluxo de QR Code pretendido, apresentar a diferença e a alternativa antes de alterar o requisito.
- Credenciais e tokens ficam exclusivamente no backend, isolados por cliente/projeto.
- A API key interna da JUICYStudio não substitui nem representa o token da Meta.

## 4. Arquitetura futura

- `modules/integrations/`: contratos e registro dos módulos de integração.
- `dashboard/Integrations`: interface para o proprietário/equipe autorizada.
- Backend/Worker de integrações: OAuth/onboarding, persistência segura de credenciais, renovação e chamadas a provedores.
- Cada conexão vinculada ao cliente/projeto correto, com autorização, auditoria e controles de acesso no servidor.

Os nomes acima são direção arquitetural, não estrutura já implementada.

## 5. Fora do escopo atual

Não criar agora a central Integrações, não conectar contas empresariais, não implementar QR Code, não configurar n8n e não enviar mensagens empresariais pela Graph API.

Apenas o fluxo público click-to-chat pode existir no site. Retomar a conexão empresarial quando as prioridades atuais estiverem concluídas e houver decisão técnica baseada na documentação oficial da Meta.
