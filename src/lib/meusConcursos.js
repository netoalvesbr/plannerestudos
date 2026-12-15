// Os concursos de cada pessoa: os que ela acompanha, os que já passaram e foram arquivados,
// e a opção "Todos os concursos" da lista do topo.
//
// prefs.seguindo      = [id]                         concursos em estudo
// prefs.arquivados    = { id: 'AAAA-MM-DD' }         arquivados (e o dia em que foram arquivados)
// prefs.naoArquivar   = { id: 'AAAA-MM-DD' }         respondeu "não" ao aviso (guarda a data da prova daquele aviso)
//
// Arquivado sai do estudo (lista do topo, questões, conteúdo, cronogramas), mas as datas dele
// continuam no Calendário: é por lá que se acompanham as publicações (gabarito, recursos, resultados).
import { getConcurso, registrarTodos, TODOS } from '../data/concursos.js';
import { disciplinasDo, questoesDo } from './dados.js';
import { eventosDoAluno } from './exameAnterior.js';

const hojeIso = () => new Date().toLocaleDateString('sv-SE');

// Tira da lista os concursos que não existem mais (ex.: excluídos em outro aparelho), que apareciam
// como uma linha em branco, e acerta o concurso ativo. Só usar com o banco de concursos carregado.
export function normalizarPrefs(prefs) {
  const arquivados = Object.fromEntries(Object.entries(prefs.arquivados || {}).filter(([id]) => getConcurso(id)));
  const seguindo = [...new Set(prefs.seguindo || [])].filter((id) => id !== TODOS && getConcurso(id) && !arquivados[id]);
  return { ...prefs, arquivados, seguindo, ativo: ativoValido(prefs.ativo, seguindo) };
}

// com mais de um concurso, quem fica sem o ativo passa a ver "Todos os concursos"
function ativoValido(ativo, seguindo) {
  if (seguindo.length < 2) return seguindo[0] || null;
  return seguindo.includes(ativo) ? ativo : TODOS;
}

export const concursosArquivados = (prefs) => Object.keys(prefs.arquivados || {}).map(getConcurso).filter(Boolean);
export const estaArquivado = (prefs, id) => !!prefs.arquivados?.[id];
// no calendário entram os que a pessoa estuda e também os arquivados
export const concursosDoCalendario = (prefs) => [...(prefs.seguindo || []).map(getConcurso).filter(Boolean), ...concursosArquivados(prefs)];

// cronograma de concurso arquivado não aparece mais; o combinado só some quando todos os concursos dele foram arquivados
export function cronogramaArquivado(prefs, k, v) {
  if (k.startsWith('mix|')) return !!v?.mix?.length && v.mix.every((it) => estaArquivado(prefs, it.cid));
  return estaArquivado(prefs, k.split('|')[0]);
}

export function comArquivado(prefs, id) {
  const seguindo = (prefs.seguindo || []).filter((x) => x !== id);
  return { seguindo, ativo: ativoValido(prefs.ativo === id ? null : prefs.ativo, seguindo), arquivados: { ...(prefs.arquivados || {}), [id]: hojeIso() } };
}
export function semArquivado(prefs, id) {
  const arquivados = { ...(prefs.arquivados || {}) };
  delete arquivados[id];
  const seguindo = [...new Set([...(prefs.seguindo || []), id])];
  // desarquivou porque quer: o aviso não volta a perguntar pela mesma prova
  const c = getConcurso(id);
  return { seguindo, ativo: ativoValido(prefs.ativo, seguindo), arquivados, naoArquivar: { ...(prefs.naoArquivar || {}), [id]: ultimaProva(c, prefs) } };
}

// Dia da última prova do concurso. Com mais de uma fase (ex.: OAB), vale a última:
// passar da 1ª fase não quer dizer que o concurso passou.
export function ultimaProva(c, prefs) {
  if (!c) return '';
  const datas = [c.dataProva, ...(c.fases || []).map((f) => f.data), ...eventosDoAluno(c, prefs).filter((e) => e.prova).map((e) => e.fim || e.data)];
  return datas.filter(Boolean).sort().at(-1) || '';
}

// concursos cuja prova já passou e sobre os quais ainda falta perguntar
export function paraArquivar(prefs) {
  const hoje = hojeIso();
  return (prefs.seguindo || [])
    .map(getConcurso)
    .filter(Boolean)
    .map((c) => ({ c, prova: ultimaProva(c, prefs) }))
    .filter(({ c, prova }) => prova && prova < hoje && prefs.naoArquivar?.[c.id] !== prova);
}

export const proximasDatas = (c, prefs, n = 3) => eventosDoAluno(c, prefs).filter((e) => (e.fim || e.data) >= hojeIso()).slice(0, n);

// ---------- "Todos os concursos" ----------
// Um concurso virtual que junta as matérias de todos os que a pessoa acompanha (cada um com a fase, a área e o cargo dela).
const chave = (t) => (t || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const escolhas = (prefs, id) => {
  const c = getConcurso(id);
  const pc = prefs.concursos?.[id] || {};
  const fase = c?.fases?.some((f) => f.id === pc.fase) ? pc.fase : null;
  return { cargo: pc.cargo || 'ambos', fase, area: fase ? pc.area || null : null };
};

export function montarTodos(prefs) {
  const vistas = new Map();
  for (const id of prefs.seguindo || []) {
    const e = escolhas(prefs, id);
    for (const d of disciplinasDo(id, e.cargo, e.fase, e.area)) {
      const k = chave(d.nome);
      if (!vistas.has(k)) vistas.set(k, { nome: d.nome, bloco: d.bloco, grupo: d.grupo, topicos: [] });
      const m = vistas.get(k);
      for (const t of d.topicos || []) if (!m.topicos.includes(t)) m.topicos.push(t);
    }
  }
  const c = { id: TODOS, todos: true, sigla: 'Todos os concursos', nome: 'Todos os concursos', banca: '', meta: 0.75, cargos: [], fases: [], cronograma: [], prova: null, dataProva: '', disciplinas: [...vistas.values()] };
  registrarTodos(c);
  return c;
}

export function questoesDeTodos(prefs, opcoes = {}) {
  const uids = new Map();
  for (const id of prefs.seguindo || []) {
    const e = escolhas(prefs, id);
    for (const q of questoesDo(id, e.cargo, e.fase, { ...opcoes, area: e.area })) uids.set(q.uid, q);
  }
  return [...uids.values()];
}
