// Tentativas da 2ª fase OAB: cada clique (acerto ou erro) vira uma linha em oab2_tentativas,
// para depois analisar onde a pessoa erra. Sem conta (ou sem rede), guarda neste aparelho
// e manda na próxima vez que conseguir. Uma falha aqui nunca atrapalha o treino.
import { getModo, supabase } from './store.js';

const LS = 'estudaai:oab2:pendentes';
const ler = () => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch { return []; } };
const gravar = (l) => { try { localStorage.setItem(LS, JSON.stringify(l.slice(-2000))); } catch { /* sem armazenamento */ } };

let enviando = false;
async function enviarPendentes() {
  if (enviando || !supabase || getModo() !== 'conta') return;
  const lista = ler();
  if (!lista.length) return;
  enviando = true;
  try {
    const { error } = await supabase.from('oab2_tentativas').insert(lista);
    if (!error) gravar(ler().slice(lista.length));
  } catch { /* tenta de novo depois */ }
  enviando = false;
}

export function registrarTentativaOAB({ treino, peca, etapa, escolha, acertou, tentativa }) {
  gravar([...ler(), { treino, peca, etapa, escolha, acertou: !!acertou, tentativa, em: new Date().toISOString() }]);
  enviarPendentes();
}
