# castro-bbq-notifications (Cloudflare Worker)

Recebe solicitações de orçamento do site Castro BBQ e envia um e-mail de confirmação. Não grava pedidos no banco.

Endpoints:
- `GET /health`
- `POST /api/quote-received` com `{ "name", "email" }`

Bindings:
- `EMAIL`: Cloudflare Email Sending (`send_email`).
- `QUOTE_RATE_LIMITER`: Rate Limiting API, 10 chamadas por 60 segundos por IP e por localidade Cloudflare.
- `FROM_EMAIL`: remetente verificado, variável necessária para envio.

A limitação nativa da Cloudflare é aproximada, local por ponto de presença e pode permitir rajadas acima do limite durante sincronização. Ela reduz abuso comum, mas não é um limite global estrito. Turnstile com validação Siteverify ainda deve ser integrado ao formulário e ao Worker.

A verificação de `Origin`/CORS é uma barreira para navegadores, não autenticação: clientes como curl podem enviar um cabeçalho Origin arbitrário.
