import { PASS_CREATE_TEXT, PASS_IDLE_TEXT, PASS_RESUME_TEXT } from './texts.js';

// Verifica o código de convite pelo identificador. Lança erro se não for um convite válido.
export async function verifyOtpInvite(code, api) {
  const d = await api.identify(code);
  if (d?.mode !== 'otp_register') throw new Error('OTP_INVALID_OR_EXPIRED');
  return { team: d.team, role: d.role, resume: Boolean(d.resume) };
}

// Estado visual do modo convite, calculado a partir do convite (sem DOM).
export function otpModeView(invite) {
  if (!invite) {
    return { active: false, submitLabel: 'Entrar', passwordHint: PASS_IDLE_TEXT };
  }
  return {
    active: true,
    submitLabel: invite.resume ? 'Retomar cadastro' : 'Concluir cadastro',
    passwordHint: invite.resume ? PASS_RESUME_TEXT : PASS_CREATE_TEXT,
  };
}

// Banner de identidade do convite. Devolve dados (não HTML): a equipe vem do servidor,
// então o React renderiza como texto e não por innerHTML.
export function inviteBanner(invite) {
  if (!invite) return null;
  return {
    key: 'otp:' + invite.team + (invite.resume ? ':resume' : ':new'),
    prefix: invite.resume ? 'Retomar cadastro da' : 'Novo membro da',
    team: invite.team,
  };
}

export const OTP_ERROR_BANNER = { key: 'otp:error', text: 'Código inválido ou expirado' };
