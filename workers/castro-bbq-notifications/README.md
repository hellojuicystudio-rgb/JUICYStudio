# castro-bbq-notifications (Cloudflare Worker)

Recebe solicitações de orçamento do site Castro BBQ e envia um e-mail de confirmação. Não grava pedidos no banco.

Endpoints:
- `GET /health`
- `POST /api/quote-received` com `{ "name", "email" }`

Bindings:
- `EMAIL`: Cloudflare Email Sending (`send_email`).
- `QUOTE_RATE_LIMITER`: Rate Limiting API, 10 chamadas por 60 segundos por IP e por localidade Cloudflare.
- `FROM_EMAIL`: remetente verificado, variável necessária para envio.
- `TURNSTILE_SECRET`: secret do Turnstile (Secret Key). Configure só nos segredos do Worker, nunca no repositório. Sem ele, o endpoint responde 503.

O corpo de `POST /api/quote-received` precisa incluir `turnstileToken` com o token do widget. O Worker valida o token no Siteverify e exige `hostname` igual a `castro-bbq.vercel.app` ou a um host listado em `TURNSTILE_EXTRA_HOSTNAMES` (lista separada por vírgula, correspondência exata; sem curingas). Tokens inválidos, reutilizados ou de outro hostname são recusados com 403.

A limitação nativa da Cloudflare é aproximada, local por ponto de presença e pode permitir rajadas acima do limite durante sincronização. Ela reduz abuso comum, mas não é um limite global estrito. O Turnstile com validação Siteverify está implementado no Worker, mas ainda precisa da Site Key no formulário do site Castro BBQ (repositório separado) e do secret `TURNSTILE_SECRET` configurado no Cloudflare antes do deploy.

A verificação de `Origin`/CORS é uma barreira para navegadores, não autenticação: clientes como curl podem enviar um cabeçalho Origin arbitrário.
