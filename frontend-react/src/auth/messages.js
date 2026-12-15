export const AUTH_ERROR_MESSAGES = {
  IDENTIFIER_NOT_FOUND: ['Acesso não encontrado', 'Confira seu e-mail, nome ou ID'],
  IDENTIFIER_AMBIGUOUS: ['Nome não exclusivo', 'Use seu e-mail ou código de usuário'],
  INVALID_CREDENTIALS: ['Acesso não autorizado', 'Confira sua senha e tente novamente'],
  OTP_INVALID_OR_EXPIRED: ['Código inválido ou expirado', 'Solicite um novo código à equipe'],
  PASSWORD_TOO_WEAK: ['Senha muito curta', 'Use pelo menos 12 caracteres'],
  EMAIL_ALREADY_REGISTERED: ['E-mail já cadastrado', 'Entre com seu acesso existente'],
  INVALID_EMAIL: ['E-mail inválido', 'Confira o endereço informado'],
  RATE_LIMITED: ['Muitas tentativas', 'Aguarde um minuto e tente novamente'],
  REGISTRATION_PENDING: ['Cadastro pendente', 'Informe novamente o código, e-mail e senha para retomar'],
  REGISTRATION_LOOKUP_FAILED: ['Não foi possível retomar', 'Tente novamente em instantes'],
  AUTH_UNAVAILABLE: ['Autenticação indisponível', 'Tente novamente em instantes']
};

// Mensagem exibida para um código de erro. Códigos desconhecidos usam a mensagem genérica.
export function messageFor(code) {
  return AUTH_ERROR_MESSAGES[code] || ['Não foi possível entrar', 'Tente novamente em instantes'];
}
