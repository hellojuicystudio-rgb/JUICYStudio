// Estado da tela de autenticação como redutor (equivalente ao state.js legado, sem mutação).
// Os timers e intervalos ficam fora do estado: são efeitos, não dados.
export const DEFAULT_IDENTITY_KEY = 'idle';

export const initialAuthState = {
  isCodeSlotsMode: false,
  codeSlotsStatus: 'idle', // 'idle' | 'success' | 'error'
  currentIdentityKey: DEFAULT_IDENTITY_KEY,
  activeOtpInvite: null,
  emailErrorActive: false,
  otpEmailErrorActive: false,
  passErrorActive: false,
  passwordTouched: false,
  otpCheckInFlight: false,
};

export function authReducer(state, action) {
  switch (action.type) {
    case 'CODE_SLOTS_MODE':
      return { ...state, isCodeSlotsMode: action.active, codeSlotsStatus: action.status ?? state.codeSlotsStatus };
    case 'IDENTITY_KEY':
      return { ...state, currentIdentityKey: action.key };
    case 'OTP_INVITE':
      return { ...state, activeOtpInvite: action.invite ?? null };
    case 'ERROR_FLAG':
      return { ...state, [action.field]: Boolean(action.active) };
    case 'PASSWORD_TOUCHED':
      return { ...state, passwordTouched: true };
    case 'OTP_CHECK_IN_FLIGHT':
      return { ...state, otpCheckInFlight: Boolean(action.active) };
    case 'RESET_IDENTITY':
      return { ...state, currentIdentityKey: DEFAULT_IDENTITY_KEY, activeOtpInvite: null };
    default:
      return state;
  }
}
