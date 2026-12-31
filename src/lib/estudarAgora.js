// ▶ Estudar agora: junta, para um bloco do cronograma, a aula, o resumo e as questões do tema.
import { hojeIso } from './refazer.js';
import { chaveSessao } from './cronograma.js';

export const QUESTOES_POR_ESTUDO = 10;

const VAZIAS = new Set('a o as os e de da do das dos em no na nos nas para por com sem ao aos um uma que se ou sobre entre geral gerais nocoes conceito conceitos lei leis direito arts art'.split(' '));
export const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// compara pelo começo da palavra: "crime" e "crimes", "penal" e "penais"
const palavras = (s) => new Set(norm(s).split(' ').filter((p) => p.length > 2 && !VAZIAS.has(p)).map((p) => p.slice(0, 5)));

export const mesmaMateria = (a, b) => {
  const x = norm(a);
  const y = norm(b);
  return x === y || (x.length > 6 && y.length > 6 && (x.includes(y) || y.includes(x)));
};

// de 0 a 1: quanto do texto menor aparece no maior
export function semelhanca(a, b) {
  if (norm(a) && norm(a) === norm(b)) return 1;
  const x = palavras(a);
  const y = palavras(b);
  const menor = Math.min(x.size, y.size);
  if (!menor) return 0;
  const iguais = [...x].filter((p) => y.has(p)).length;
  // uma palavra só em comum não basta quando os dois textos têm várias
  if (iguais === 1 && menor > 1) return 0;
  return iguais / menor;
}
const temasDa = (s) => (s.itens?.length ? s.itens : [String(s.tema || '').replace(/^(Revisão \+ questões|Treino de peça e questões discursivas):\s*/, '')]);
// matéria sem tópicos cadastrados: o bloco é da matéria inteira, então tudo dela serve
const materiaInteira = (temas) => temas.every((t) => /^Visão geral da disciplina|: visão geral e questões$/i.test(t));
const melhor = (temas, texto) => materiaInteira(temas) ? 1 : Math.max(0, ...temas.map((t) => semelhanca(t, texto)));

// aulas (PDF interativo) que tratam do tema do bloco, da mais parecida para a menos
export function aulasDaSessao(estudos, sessao) {
  const temas = temasDa(sessao);
  return estudos
    .filter((e) => mesmaMateria(e.materia, sessao.disciplina))
    .map((e) => ({ e, n: melhor(temas, e.topico) }))
    .filter((x) => x.n >= 0.6)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.e);
}

// questões ainda não respondidas: primeiro as do tema; se faltar, completa com outras da matéria
export function questoesDaSessao(questoes, respostas, sessao, max = QUESTOES_POR_ESTUDO) {
  const temas = temasDa(sessao);
  const livres = questoes.filter((q) => !q.anulada && !respostas[q.uid] && mesmaMateria(q.materia, sessao.disciplina));
  const doTema = [];
  const outras = [];
  for (const q of livres) (melhor(temas, q.assunto) >= 0.6 ? doTema : outras).push(q.uid);
  const uids = [...doTema, ...outras].slice(0, max);
  return { uids, doTema: Math.min(doTema.length, max) };
}

// caixas ":::resumo" da aula
export const resumoDaAula = (conteudo) =>
  [...String(conteudo || '').matchAll(/^:::\s*resumo[^\n]*\n([\s\S]*?)^:::\s*$/gm)].map((m) => m[1].trim()).filter(Boolean);

// próximo bloco a estudar: o de hoje que falta; senão o atrasado mais recente; senão o próximo
export function proximoBloco(sessoes, feitos, hoje = hojeIso()) {
  const faltam = sessoes.filter((s) => !feitos[chaveSessao(s)]);
  return faltam.find((s) => s.data === hoje)
    || faltam.filter((s) => s.data < hoje).at(-1)
    || faltam.find((s) => s.data > hoje)
    || null;
}
