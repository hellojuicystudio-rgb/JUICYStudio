import { DEFAULT_IDENTITY_KEY } from './constants.js';

// Estado mutável compartilhado entre os módulos da Auth Page.
export const state = {
  isCodeSlotsMode: false,
  codeSlotsStatus: 'idle', // 'idle' | 'success' | 'error'
  currentIdentityKey: DEFAULT_IDENTITY_KEY,
  activeOtpInvite: null,
  emailErrorActive: false,
  otpEmailErrorActive: false,
  passErrorActive: false,
  emailErrorInterval: null,
  otpEmailErrorInterval: null,
  passErrorInterval: null,
  passwordTouched: false,
  otpCheckInFlight: null,
  activeTimers: []
};
