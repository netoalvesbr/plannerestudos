// ↻ Refazer as questões erradas, com revisão espaçada.
//
// A PRIMEIRA resposta nunca muda: ela continua travada em "respostas" e é a única que conta no
// desempenho. As novas tentativas ficam à parte, em prefs.refazer:
//   { uid: { cx, prox: 'AAAA-MM-DD', ok, err, ult: 'AAAA-MM-DD', fim } }
//   cx  = etapa (0 = volta em 1 dia, 1 = em 7 dias, 2 = em 30 dias)
//   fim = 1 quando acertou nas três etapas: a questão sai da revisão
export const INTERVALOS_REFAZER = [1, 7, 30];
export const POR_SESSAO = 20;

const iso = (t) => new Date(t).toLocaleDateString('sv-SE');
export function somarDiasIso(dia, n) {
  const [a, m, d] = dia.split('-').map(Number);
  return iso(new Date(a, m - 1, d + n));
}
export const hojeIso = () => iso(Date.now());

// situação de uma questão errada; quem ainda não refez volta no dia seguinte ao erro
export function situacaoRefazer(resp, reg) {
  if (!resp || resp[1]) return null; // sem resposta ou certa de primeira
  return reg || { cx: 0, prox: somarDiasIso(iso(resp[2]), INTERVALOS_REFAZER[0]), ok: 0, err: 0, ult: null };
}

// novo registro depois de uma tentativa
export function depoisDaTentativa(resp, reg, acertou, hoje = hojeIso()) {
  const s = situacaoRefazer(resp, reg);
  if (!s) return reg || null;
  if (!acertou) return { cx: 0, prox: somarDiasIso(hoje, INTERVALOS_REFAZER[0]), ok: s.ok, err: s.err + 1, ult: hoje };
  const n = { ...s, ok: s.ok + 1, ult: hoje };
  // acertou antes da hora (ex.: logo depois de ver o gabarito): conta como treino, mas não pula etapa
  if (s.fim || s.prox > hoje) return n;
  if (s.cx + 1 >= INTERVALOS_REFAZER.length) return { ...n, fim: 1 };
  return { ...n, cx: s.cx + 1, prox: somarDiasIso(hoje, INTERVALOS_REFAZER[s.cx + 1]) };
}

export const daParaRefazer = (q) => !!q && !q.anulada && (q.formato === 'discursiva' || !!q.gabarito);

// questões erradas que vencem hoje (ou já venceram), das mais atrasadas para as mais novas
export function paraRefazerHoje(questoes, respostas, refazer = {}, hoje = hojeIso()) {
  return questoes
    .filter(daParaRefazer)
    .map((q) => ({ q, s: situacaoRefazer(respostas[q.uid], refazer[q.uid]) }))
    .filter(({ s }) => s && !s.fim && s.prox <= hoje)
    .sort((a, b) => a.s.prox.localeCompare(b.s.prox))
    .map(({ q }) => q.uid);
}

// frase mostrada depois de responder
export function quandoVolta(s, hoje = hojeIso()) {
  if (!s) return '';
  if (s.fim) return 'Você acertou nas três revisões. Esta questão saiu da sua lista de erros para refazer.';
  const [a, m, d] = s.prox.split('-');
  if (s.prox === somarDiasIso(hoje, 1)) return 'Ela volta amanhã na sua Revisão do dia.';
  return `Ela volta em ${d}/${m}/${a} na sua Revisão do dia.`;
}

// ---------- nota do simulado com desconto ----------
// Certo soma 1, errado tira 1, em branco vale zero.
export const notaLiquida = (certas, erradas) => certas - erradas;
export const bancaDesconta = (banca) => /cebraspe|cespe/i.test(banca || '');
