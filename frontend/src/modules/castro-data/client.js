import { CASTRO_SUPABASE_URL, CASTRO_SUPABASE_KEY } from './config.js';

// Leitura somente via PostgREST com a chave publicável. Nunca enviar escrita daqui.
export async function castroGet(path, fetchImpl = fetch) {
  const response = await fetchImpl(`${CASTRO_SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: CASTRO_SUPABASE_KEY,
      Authorization: `Bearer ${CASTRO_SUPABASE_KEY}`,
    },
  });
  if (!response.ok) {
    throw Object.assign(new Error('CASTRO_REQUEST_FAILED'), { status: response.status });
  }
  return response.json();
}
