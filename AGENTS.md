# Regras para agentes neste repositório (JUICYStudio)

Estas regras valem para qualquer agente de IA ou pessoa que altere este código.

## Dados pessoais e sensíveis
- Nunca escreva nomes reais de pessoas, e-mails, telefones, CPF, domínios de e-mail de pessoas ou empresas reais em código, HTML, dados de exemplo, mocks, comentários ou commits.
- Para exemplos e testes, use dados fictícios e claramente falsos (ex.: `usuario-teste@example.com`).
- Não crie listas de usuários no frontend. Dados de usuários vêm sempre do backend autenticado.

## Segredos e credenciais
- Nunca commite tokens, chaves `service_role`, senhas, `.dev.vars`, `.env` ou qualquer segredo. Chaves publicáveis (ex.: `sb_publishable_...`) podem ficar no frontend.
- Segredos de servidor vão em variáveis de ambiente ou secrets do Cloudflare/Supabase, nunca no bundle do navegador.
- Não cole tokens em URLs, logs, mensagens de commit ou respostas.

## Escopo e mudanças
- Faça só a alteração pedida. Não refatore, não renomeie e não remova código sem solicitação explícita.
- Não altere banco de dados, políticas RLS, Edge Functions ou `verify_jwt` sem aprovação explícita do responsável.
- Não publique uma nova versão de Edge Function ou migração sem aprovação. Documente a proposta antes.

## Git e deploy
- Não faça push direto na `main` sem aprovação, exceto quando o responsável pedir explicitamente.
- Antes de commitar, rode `npm run lint`, `npm test` e `npm run build` em `frontend/`.
- Mensagens de commit em português, no formato `tipo: descrição curta` (ex.: `fix: ...`, `chore: ...`).

## Verificação automática
- O workflow `secret-and-pii-scan` roda `scripts/check-no-personal-data.sh` em todo push e PR. Ele bloqueia credenciais conhecidas, CPF e e-mails fora de `example.com`/`x.co`.
- Rode `bash scripts/check-no-personal-data.sh` localmente antes de commitar.

## Relato
- Ao terminar, diga exatamente quais arquivos mudaram e o que foi testado. Se algo não pôde ser testado, diga isso.
- Se encontrar dados pessoais ou segredos já commitados, avise antes de qualquer outra ação.

## Skills
- As skills do projeto ficam em `skills/`, com módulos separados para `claude/` e `codex/`.
- Qualquer alteração de código passa pelas skills de animação e de design antes de ser commitada.
- Status atual: estrutura criada, skills ainda não ativadas nem testadas.

## Efeito líquido (Liquid)
- Proibido glassmorphism estilo Apple ("Liquid Glass"): nada de vidro translúcido pesado, reflexos especulares ou fundo semitransparente como efeito principal. Esse efeito pesa em vários aparelhos.
- Blur suave é permitido em campos de input e botões, com intensidade controlada por variável (ex.: `--blur-field`, `--blur-button`), reduzida ou desativada em `prefers-reduced-motion` e em aparelhos de baixo desempenho.
- O blur no fundo das ondas (ascii-waves) continua permitido, conforme docs/design/liquid-otp-senha-para-nome.md.
- O líquido só aparece pelas interações com outras gotas e objetos do próprio Liquid: separação, fusão, arrasto e retorno.
- Sempre que possível, usar o EGM (`skills/egm/`) para desenhar e revisar qualquer mudança desses componentes antes de implementar.
