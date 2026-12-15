// Passo 2 do porte: texto do banner de identificação, sem DOM e sem HTML.
// Equivalente ao identifyUserOnJump/rotateIdentityBanner do legado, que usava innerHTML.
export const DEFAULT_IDENTITY_TEXT = 'Identifique seu acesso';

export function identityView(user) {
  if (!user) return { key: 'default', text: DEFAULT_IDENTITY_TEXT, parts: null };
  return {
    key: `${user.role}:${user.name}`,
    text: null,
    parts: [
      { text: 'Entrar como', tone: 'muted' },
      { text: String(user.role), tone: 'accent' },
      { text: '·', tone: 'dim' },
      { text: String(user.name), tone: 'strong' },
    ],
  };
}

// Banner do convite OTP (dados, não HTML).
export function inviteView(invite) {
  if (!invite) return null;
  return {
    key: 'otp:' + invite.team + (invite.resume ? ':resume' : ':new'),
    text: null,
    parts: [
      { text: invite.resume ? 'Retomar cadastro da' : 'Novo membro da', tone: 'muted' },
      { text: String(invite.team), tone: 'accent' },
    ],
  };
}

export const OTP_ERROR_VIEW = { key: 'otp:error', text: 'Código inválido ou expirado', parts: null, error: true };
