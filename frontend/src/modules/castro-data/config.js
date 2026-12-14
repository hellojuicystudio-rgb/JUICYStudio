// Projeto Supabase da Castro BBQ (leitura pública). A chave é publicável (RLS controla o acesso).
// Pode ser sobrescrita por variáveis VITE_CASTRO_SUPABASE_URL e VITE_CASTRO_SUPABASE_KEY.
export const CASTRO_SUPABASE_URL =
  import.meta.env.VITE_CASTRO_SUPABASE_URL || 'https://lwdjkyjnuciggnczfxac.supabase.co';

export const CASTRO_SUPABASE_KEY =
  import.meta.env.VITE_CASTRO_SUPABASE_KEY || 'sb_publishable_Cfupy_iiVzmJrXnIKdcb6A_JgB51WRT';
