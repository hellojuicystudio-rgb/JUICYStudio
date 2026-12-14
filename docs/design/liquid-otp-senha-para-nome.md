# Design: divisão líquida da senha ao aceitar o OTP

Status: rascunho para revisão, antes de implementar.

## Problema
Quando o código OTP de equipe é aceito, o campo de senha deve se dividir em gotas líquidas e liberar o espaço para o campo de nome/e-mail do cadastro. Hoje a abertura do campo de e-mail é só um fade/altura.

## Decisões
- O código OTP é digitado só na barra de identificação (de cima). A barra de e-mail do cadastro (`otpEmailWrap`) não recebe código.
- O campo de senha é o que se divide. A barra de e-mail do cadastro é a que aparece no espaço liberado.
- Sem glassmorphism: nada de vidro translúcido nos componentes.
- Blur permitido só como efeito de fundo: as ondas do background ganham desfoque ao toque ou ao passar o mouse, sem afetar os componentes.
- Efeito das gotas: separação e fusão, sem vidro.
- Duração ~700ms, curva de desaceleração, sem overshoot exagerado.
- Mantém `prefers-reduced-motion`: sem divisão, só fade.

## Fora do escopo
- Mudar a lógica de validação, o envio ou as rotas da API.
- Mexer no botão Entrar.

## Como validar
- Lint, testes e build passam.
- No celular: aceitar o OTP, ver a divisão da senha e o campo de e-mail aparecer.
- Sem duas barras de OTP empilhadas.
