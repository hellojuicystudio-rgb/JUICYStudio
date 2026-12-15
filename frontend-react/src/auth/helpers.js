export function normalizeText(val) {
  return (val || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function capitalizeName(raw) {
  if (!raw) return 'Visitante';
  return raw.trim().charAt(0).toUpperCase() + raw.trim().slice(1);
}

export function extractOtpDigits(raw) {
  const cleaned = (raw || '').trim().toUpperCase().replace(/^OTP[-\s]?/, '');
  return /^\d{6}$/.test(cleaned) ? cleaned : null;
}

// Modo código só com dígitos puros (1 a 6). Qualquer letra sai do modo OTP sem erro.
export function isPureDigitPrefix(raw) {
  return /^\d{1,6}$/.test((raw || '').trim());
}

export function isIdentifierValid(raw) {
  const val = (raw || '').trim();
  if (!val || val.length < 2) return false;
  if (val.includes('@')) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }
  return true;
}

export function findUserByIdentifier(raw) {
  if (!isIdentifierValid(raw)) return null;
  const fallbackRaw = raw.includes('@') ? raw.split('@')[0].replace(/[._-]+/g, ' ') : raw;
  return {
    id: 'EXT',
    email: raw.includes('@') ? raw.trim() : '',
    name: capitalizeName(fallbackRaw),
    role: 'membro'
  };
}
