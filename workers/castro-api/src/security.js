const PREVIEW_HOSTNAME = /^castro-[a-z0-9-]+-jheffy\.vercel\.app$/;

export async function verifyTurnstile(env, token, ip, fetchImpl = fetch) {
  if (typeof token !== 'string' || !token || !env.TURNSTILE_SECRET_KEY || !env.ALLOWED_ORIGIN) {
    return false;
  }

  let productionHostname;
  try {
    productionHostname = new URL(env.ALLOWED_ORIGIN).hostname.toLowerCase();
  } catch {
    return false;
  }

  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (ip) body.set('remoteip', ip);

  try {
    const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    if (!response.ok) return false;

    const data = await response.json().catch(() => null);
    if (data?.success !== true || typeof data.hostname !== 'string') return false;

    const verifiedHostname = data.hostname.toLowerCase();
    return verifiedHostname === productionHostname || PREVIEW_HOSTNAME.test(verifiedHostname);
  } catch {
    return false;
  }
}

export async function readJsonBody(request, maxBytes = 8192) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { error: 'PAYLOAD_TOO_LARGE' };
  }

  if (!request.body) return { error: 'INVALID_JSON' };

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { error: 'PAYLOAD_TOO_LARGE' };
      }
      chunks.push(value);
    }
  } catch {
    return { error: 'INVALID_JSON' };
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { body: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { error: 'INVALID_JSON' };
  }
}
