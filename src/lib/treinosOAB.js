// Busca os 70 treinos da 2ª fase da OAB na rota protegida (api/oab-treinos.js).
import { supabase } from './store.js';

export async function buscarTreinosOAB() {
  // cópia de teste no computador, sem contas: lê o arquivo direto (não entra no site publicado)
  if (import.meta.env.VITE_SEM_SUPABASE) return (await import('../../conteudo/oab2fase-treinos.json')).default;
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const r = await fetch('/api/oab-treinos', { headers: { Authorization: `Bearer ${token || ''}` } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(j)) throw new Error(j?.erro || 'Não foi possível carregar os treinos. Recarregue a página.');
  return j;
}
