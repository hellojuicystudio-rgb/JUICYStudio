export function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem('juicy_session') || 'null');
    const user = JSON.parse(sessionStorage.getItem('juicy_user') || 'null');
    return session?.access_token ? { session, user } : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem('juicy_session');
  sessionStorage.removeItem('juicy_user');
}
