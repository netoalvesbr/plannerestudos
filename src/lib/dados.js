// Carrega todas as provas/questões de src/data/questoes/*.json (formato versao_esquema 2.0).
// Para publicar uma nova semana, basta acrescentar o arquivo JSON e publicar de novo: o link não muda.
import { getConcurso } from '../data/concursos.js';

const arquivos = import.meta.glob('../data/questoes/*.json', { eager: true, import: 'default' });

export const QUESTOES = [];
export const POR_UID = {};
const DIAS = {}; // concursoId -> [{dia, data, semana, provas:[{id,titulo,turno,cargos,uids}]}]

for (const arq of Object.values(arquivos)) {
  const cid = arq.concurso_id;
  // vários arquivos do mesmo dia (ex.: um por cargo) são agrupados num único dia
  let diaObj = null;
  if (arq.dia != null) {
    diaObj = (DIAS[cid] ||= []).find((d) => d.data === arq.data);
    if (!diaObj) {
      diaObj = { dia: arq.dia, semana: arq.semana, data: arq.data, provas: [] };
      DIAS[cid].push(diaObj);
    }
  }
  for (const p of arq.provas) {
    const uids = [];
    for (const q of p.questoes) {
      if (!POR_UID[q.uid]) {
        const qq = { ...q, concursos: q.concursos || [cid], provaId: p.id };
        POR_UID[q.uid] = qq;
        QUESTOES.push(qq);
      }
      uids.push(q.uid);
    }
    if (diaObj) diaObj.provas.push({ id: p.id, titulo: p.titulo, turno: p.turno, cargos: p.cargos || null, uids });
  }
}
for (const l of Object.values(DIAS)) l.sort((a, b) => a.data.localeCompare(b.data));

const chave = (t) => (t || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

// Questões vindas do banco compartilhado (Supabase). Não substituem as questões fixas com o mesmo uid.
export function registrarQuestoesRemotas(lista) {
  for (let i = QUESTOES.length - 1; i >= 0; i--) {
    if (QUESTOES[i].remoto) {
      delete POR_UID[QUESTOES[i].uid];
      QUESTOES.splice(i, 1);
    }
  }
  for (const q of lista) {
    if (POR_UID[q.uid]) continue;
    POR_UID[q.uid] = q;
    QUESTOES.push(q);
  }
}

// Disciplinas do concurso visíveis para o cargo ('oi', 'pap', 'ambos'...) e a fase escolhidos
// cargo: id de um cargo, lista de ids (vários cargos) ou 'ambos'/vazio (todos)
export const cargoInclui = (cargo, lista) => cargo === 'ambos' || !cargo || (Array.isArray(cargo) && !cargo.length) || !lista || (Array.isArray(cargo) ? cargo.some((c) => lista.includes(c)) : lista.includes(cargo));

export function disciplinasDo(concursoId, cargo, fase, area) {
  const c = getConcurso(concursoId);
  if (!c) return [];
  const lista = c.disciplinas.filter(
    (d) =>
      cargoInclui(cargo, d.cargos) &&
      (!fase || !d.fase || d.fase === fase) &&
      (!area || !d.area || d.area === area),
  );
  // quem estuda para dois cargos: a mesma matéria com conteúdo diferente em cada cargo vira uma só, com os tópicos somados
  const vistas = new Map();
  for (const d of lista) {
    const k = `${chave(d.nome)}|${d.fase || ''}|${d.area || ''}`;
    const e = vistas.get(k);
    if (!e) vistas.set(k, d);
    else {
      const tem = new Set((e.topicos || []).map(chave));
      vistas.set(k, { ...e, cargos: e.cargos && d.cargos ? [...new Set([...e.cargos, ...d.cargos])] : null, topicos: [...(e.topicos || []), ...(d.topicos || []).filter((t) => !tem.has(chave(t)))] });
    }
  }
  return [...vistas.values()];
}

// unificado = inclui questões de outros concursos cujas disciplinas existam neste concurso
// Os concursos de cada usuário são pessoais, mas o banco de questões é de todos:
// num concurso do usuário entram as questões importadas para ele e, do banco unificado,
// as das mesmas disciplinas e do mesmo tipo de prova (objetiva x discursiva).
export function questoesDo(concursoId, cargo, fase, { unificado, area = null } = {}) {
  const c = getConcurso(concursoId);
  const nomes = new Set(disciplinasDo(concursoId, cargo, fase, area).map((d) => chave(d.nome)));
  const formato = c?.fases?.find((f) => f.id === fase)?.formato || c?.formato || null;
  const discursiva = formato === 'discursiva';
  const usarBanco = unificado ?? !!c?.remoto;
  return QUESTOES.filter((q) => {
    if (q.anulada) return false;
    const proprio = q.concursos.includes(concursoId);
    if (proprio) {
      // lote pronto da plataforma: só as matérias do cargo escolhido
      if (q.lote) return nomes.has(chave(q.materia));
      if (q.remoto) return (!fase || !q.fase || q.fase === fase) && (!area || !q.area || q.area === area);
      return nomes.has(chave(q.materia));
    }
    if (!usarBanco || !nomes.has(chave(q.materia))) return false;
    return (q.formato === 'discursiva') === discursiva;
  });
}

export const totalNoBanco = () => QUESTOES.filter((q) => !q.anulada).length;

export function diasDo(concursoId, cargo) {
  return (DIAS[concursoId] || [])
    .map((d) => ({
      ...d,
      provas: d.provas.filter((p) => cargoInclui(cargo, p.cargos)),
    }))
    .filter((d) => d.provas.length);
}
