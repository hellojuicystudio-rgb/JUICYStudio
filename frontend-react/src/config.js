// Chave publicável do projeto Juice (pública por desenho; o acesso é controlado pelo RLS).
// Nunca colocar service_role ou chaves secretas aqui.
export const JUICY_CONFIG = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || 'https://vjfluclagdpxhstiteyr.supabase.co',
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_BA8aNz6NsGDFzCCzLe33iw_psDGHmtH',
  authApi: (import.meta.env.VITE_SUPABASE_URL || 'https://vjfluclagdpxhstiteyr.supabase.co') + '/functions/v1/juicy-auth',
};
