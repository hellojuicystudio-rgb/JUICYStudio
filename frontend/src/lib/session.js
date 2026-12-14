export function saveSession(session, user) {
  sessionStorage.setItem('juicy_session', JSON.stringify(session));
  sessionStorage.setItem('juicy_user', JSON.stringify(user));
}
