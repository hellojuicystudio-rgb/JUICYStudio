import { JUICY_API_BASE } from '../config/index.js';

export async function juicyAuth(path, body) {
  const r = await fetch(`${JUICY_API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(d.error || 'AUTH_REQUEST_FAILED');
  return d;
}
