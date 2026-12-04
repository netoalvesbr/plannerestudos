// Conta 1 visita por abertura do site (por aba), de qualquer pessoa — com ou sem conta.
// Vai para o servidor da Vercel (api/visita.js), que descobre a região e grava no banco.
// O navegador guarda só um código aleatório para saber se é a primeira vez dele no site.
import { supabase } from './store.js';

const CHAVE_ID = 'estudaai.visitante';
const CHAVE_SESSAO = 'estudaai.visita';
export const CHAVE_NAO_CONTAR = 'estudaai.naoContarVisitas';

const ler = (armazem, chave) => {
  try { return armazem.getItem(chave); } catch { return null; }
};
const gravar = (armazem, chave, valor) => {
  try { armazem.setItem(chave, valor); } catch { /* navegador sem armazenamento: segue */ }
};

export function naoContarEsteAparelho() {
  return ler(localStorage, CHAVE_NAO_CONTAR) === '1';
}
export function definirNaoContar(sim) {
  if (sim) gravar(localStorage, CHAVE_NAO_CONTAR, '1');
  else try { localStorage.removeItem(CHAVE_NAO_CONTAR); } catch { /* segue */ }
}

export function registrarVisita() {
  try {
    const host = location.hostname;
    if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) return;
    if (navigator.webdriver) return; // robôs de teste
    if (naoContarEsteAparelho()) return; // o administrador não conta as próprias visitas
    if (ler(sessionStorage, CHAVE_SESSAO)) return; // já contou nesta aba
    gravar(sessionStorage, CHAVE_SESSAO, '1');

    let id = ler(localStorage, CHAVE_ID);
    const nova = !id;
    if (!id) {
      id = (crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
      gravar(localStorage, CHAVE_ID, id);
    }
    const params = new URLSearchParams(location.search);
    let logado = false;
    try { logado = Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch { /* segue */ }
    const corpo = JSON.stringify({
      visitante: id,
      nova,
      pagina: location.pathname + (location.hash ? location.hash.slice(0, 40) : ''),
      referencia: document.referrer || '',
      utm: params.get('utm_source') || params.get('origem') || '',
      logado,
    });
    fetch('/api/visita', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }).catch(() => {});
  } catch {
    /* contar visita nunca pode atrapalhar o site */
  }
}

/** Resumo para o painel do administrador (dias: 1, 7 ou 30). */
export async function resumoVisitas(dias = 30) {
  if (!supabase) throw new Error('O painel de visitas só funciona com o banco de dados ligado (modo online).');
  const { data, error } = await supabase.rpc('admin_visitas', { p_dias: dias });
  if (error) {
    if (/admin_visitas|function|does not exist|schema cache/i.test(error.message)) {
      const e = new Error('SEM_TABELA');
      e.semTabela = true;
      throw e;
    }
    throw new Error(error.message);
  }
  return data;
}
