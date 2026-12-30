// ✍️ Treino de lei seca: esconde palavras do artigo para o aluno completar.
//
// As lacunas saem por regra do texto oficial (o mesmo que aparece em Leis). Nada é escrito por
// IA: a resposta certa é sempre o que está na lei. Só viram lacuna as palavras que a banca costuma
// trocar: prazos, penas, frações, "poderá/deverá", "salvo", "vedado", "privativamente"…
//
// O resultado fica em prefs.treinoLei = { [lei]: { [artigo]: { cx, prox, ok, err, ult, fim } } },
// com o mesmo formato e os mesmos intervalos (1, 7 e 30 dias) das questões refeitas.
import { separarNotas } from './leiParser.js';
import { hojeIso, INTERVALOS_REFAZER, somarDiasIso } from './refazer.js';

export const MAX_LACUNAS = 6;
export const ARTIGOS_POR_TREINO = 10;

// ---------- sorteio repetível (o mesmo artigo e a mesma rodada dão as mesmas lacunas) ----------
function semente(txt) {
  let h = 2166136261;
  for (const c of txt) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
function embaralhar(lista, sorte) {
  const v = [...lista];
  for (let i = v.length - 1; i > 0; i--) {
    const j = Math.floor(sorte() * (i + 1));
    [v[i], v[j]] = [v[j], v[i]];
  }
  return v;
}

// ---------- números ----------
const NUM = {
  1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove', 10: 'dez', 12: 'doze', 14: 'quatorze',
  15: 'quinze', 16: 'dezesseis', 18: 'dezoito', 20: 'vinte', 21: 'vinte e um', 24: 'vinte e quatro', 25: 'vinte e cinco', 30: 'trinta', 35: 'trinta e cinco', 36: 'trinta e seis',
  40: 'quarenta', 45: 'quarenta e cinco', 48: 'quarenta e oito', 50: 'cinquenta', 60: 'sessenta', 65: 'sessenta e cinco', 70: 'setenta', 72: 'setenta e duas',
  75: 'setenta e cinco', 80: 'oitenta', 90: 'noventa', 120: 'cento e vinte', 180: 'cento e oitenta', 360: 'trezentos e sessenta', 365: 'trezentos e sessenta e cinco',
};
const FEM = { 1: 'uma', 2: 'duas', 21: 'vinte e uma', 72: 'setenta e duas' };
const extenso = (n, fem) => (fem ? FEM[n] : n === 72 ? 'setenta e dois' : null) || NUM[n];
const VALOR = new Map(Object.entries(NUM).map(([n, t]) => [t, +n]));
VALOR.set('uma', 1).set('duas', 2).set('vinte e uma', 21).set('setenta e dois', 72).set('catorze', 14).set('cincoenta', 50);
// números que a banca usaria no lugar, por unidade
const ESCALAS = {
  dia: [2, 3, 5, 8, 10, 15, 20, 30, 45, 60, 90, 120, 180],
  mes: [1, 2, 3, 4, 6, 8, 9, 10, 12, 18, 24],
  ano: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 18, 20, 21, 25, 30, 35, 40, 60, 65, 70, 75],
  hora: [2, 6, 8, 12, 24, 36, 40, 48, 72],
  minuto: [5, 10, 15, 20, 30, 40, 60],
  cento: [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90],
};
const unidadeDe = (u) => (/^dia/.test(u) ? 'dia' : /^m[eê]s/.test(u) ? 'mes' : /^ano/.test(u) ? 'ano' : /^hora/.test(u) ? 'hora' : /^minuto/.test(u) ? 'minuto' : 'cento');
const TEXTOS = [...VALOR.keys()].sort((a, b) => b.length - a.length).join('|');
// "30 (trinta)", "30" ou "trinta"
const QTD = `(?:\\d{1,3}(?:\\s*\\((?:${TEXTOS})\\))?|(?:${TEXTOS}))`;
const UNID = '(?:dias?|m[eê]s(?:es)?|anos?|horas?|minutos?)';

function lerQtd(txt) {
  const m = /^(\d+)?\s*\(?([^)]*)\)?$/.exec(txt.trim());
  const n = m[1] ? +m[1] : VALOR.get(m[2].toLowerCase());
  return { n, forma: m[1] ? (m[2] ? 'ambos' : 'numero') : 'texto' };
}
function escrever(n, forma, fem) {
  if (forma === 'numero') return String(n);
  const t = extenso(n, fem);
  return forma === 'ambos' ? `${n} (${t})` : t;
}
const vizinhos = (n, unidade) => [...ESCALAS[unidade]].filter((x) => x !== n).sort((a, b) => Math.abs(Math.log(a / n)) - Math.abs(Math.log(b / n)));
const plural = (u, n) => {
  if (/^m[eê]s/.test(u)) return n === 1 ? 'mês' : 'meses';
  const b = u.replace(/s$/, '');
  return n === 1 ? b : `${b}s`;
};

// ---------- palavras que a banca troca ----------
// Cada grupo: trocas possíveis entre si. O texto da lei é sempre a resposta certa.
const GRUPOS = [
  ['verbo', ['poderá', 'deverá']], ['verbo', ['poderão', 'deverão']], ['verbo', ['pode', 'deve']], ['verbo', ['podem', 'devem']],
  ['regra', ['é vedado', 'é permitido', 'é obrigatório', 'é facultado']], ['regra', ['é vedada', 'é permitida', 'é obrigatória', 'é facultada']],
  ['regra', ['são vedados', 'são permitidos', 'são obrigatórios', 'são facultados']], ['regra', ['são vedadas', 'são permitidas', 'são obrigatórias', 'são facultadas']],
  ['exceção', ['salvo', 'inclusive', 'especialmente']], ['exceção', ['exceto', 'inclusive', 'especialmente']], ['exceção', ['vedada', 'permitida', 'facultada']], ['exceção', ['vedado', 'permitido', 'facultado']],
  ['exceção', ['independentemente de', 'mediante', 'na dependência de']],
  ['exceção', ['ainda que', 'desde que', 'salvo se']], ['exceção', ['desde que', 'ainda que', 'salvo se']],
  ['competência', ['privativamente', 'concorrentemente', 'exclusivamente']], ['competência', ['privativa', 'concorrente', 'comum']],
  ['quórum', ['maioria absoluta', 'maioria simples', 'maioria relativa', 'dois terços']],
  ['pena', ['reclusão', 'detenção', 'prisão simples']],
  ['responsabilidade', ['solidariamente', 'subsidiariamente', 'individualmente']], ['responsabilidade', ['objetivamente', 'subjetivamente']],
  ['responsabilidade', ['dolo ou culpa', 'dolo ou fraude', 'má-fé ou culpa grave']], ['responsabilidade', ['doloso', 'culposo', 'preterdoloso']], ['responsabilidade', ['dolosa', 'culposa', 'preterdolosa']],
  ['ação penal', ['mediante representação', 'mediante queixa', 'mediante requisição']],
  ['efeito', ['suspensivo', 'devolutivo', 'interruptivo']], ['efeito', ['nulo', 'anulável', 'ineficaz']], ['efeito', ['imprescritível', 'prescritível']], ['efeito', ['imprescritíveis', 'prescritíveis']],
  ['efeito', ['inafiançável', 'afiançável']], ['efeito', ['inafiançáveis', 'afiançáveis']],
  ['prazo', ['prorrogável', 'improrrogável']], ['prazo', ['no máximo', 'no mínimo', 'em média']], ['prazo', ['mínimo', 'máximo', 'médio']], ['prazo', ['mínima', 'máxima', 'média']],
  ['quem', ['Presidente da República', 'Congresso Nacional', 'Senado Federal', 'Câmara dos Deputados']],
  ['quem', ['Congresso Nacional', 'Presidente da República', 'Senado Federal', 'Câmara dos Deputados']],
  ['quem', ['Supremo Tribunal Federal', 'Superior Tribunal de Justiça', 'Tribunal de Contas da União', 'Conselho Nacional de Justiça']],
  ['quem', ['autoridade superior', 'autoridade policial', 'autoridade judiciária']],
  ['quem', ['de ofício', 'a requerimento', 'por provocação']],
  ['modo', ['cumulativamente', 'alternativamente', 'sucessivamente']], ['modo', ['prévia', 'posterior', 'simultânea']], ['modo', ['prévio', 'posterior', 'simultâneo']],
  ['modo', ['temporária', 'permanente', 'definitiva']], ['modo', ['vitalícia', 'temporária', 'transitória']],
];
const TROCAS = new Map();
for (const [tipo, palavras] of GRUPOS) {
  for (const p of palavras) {
    const alvo = TROCAS.get(p) || { tipo, outras: new Set() };
    for (const o of palavras) if (o !== p) alvo.outras.add(o);
    TROCAS.set(p, alvo);
  }
}
// só servem de opção errada: esconder estas palavras não ajuda a estudar
const NAO_ESCONDER = new Set(['especialmente', 'inclusive', 'em média', 'médio', 'média', 'individualmente', 'na dependência de', 'mediante', 'posterior', 'simultânea', 'simultâneo', 'por provocação', 'transitória', 'ineficaz', 'interruptivo']);
// expressões fixas em que a troca ficaria sem sentido ("salário mínimo", "ato de ofício")
const ANTES_PROIBIDO = /(?:sal[áa]rio|sal[áa]rios|atos?|dever|deveres|pelo menos)\s$/i;
const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETRA = '[\\p{L}\\d]';
const RE_PALAVRAS = new RegExp(`(?<!${LETRA}|-)(?:${[...TROCAS.keys()].sort((a, b) => b.length - a.length).map(escapar).join('|')})(?!${LETRA}|-)`, 'giu');
const RE_FAIXA = new RegExp(`(?<!${LETRA})de\\s+(${QTD})(?:\\s+(${UNID}))?\\s+a\\s+(${QTD})\\s+(${UNID})(?!${LETRA})`, 'giu');
const RE_PRAZO = new RegExp(`(?<!${LETRA}|[.,/]|\\bart\\. |§ )(${QTD})\\s+(${UNID})(?!${LETRA})`, 'giu');
const RE_CENTO = new RegExp(`(?<![\\p{L}\\d.,])(\\d{1,2})\\s?%(\\s*\\((?:${TEXTOS}) por cento\\))?`, 'giu');
const FRACOES = ['um sexto', 'um quinto', 'um quarto', 'um terço', 'metade', 'dois quintos', 'três quintos', 'dois terços', 'três quartos'];
const RE_FRACAO = new RegExp(`(?<!${LETRA})(?:(\\d)/(\\d{1,2})(?:\\s*\\((${FRACOES.join('|')})\\))?|(${FRACOES.join('|')}))(?!${LETRA}|/)`, 'giu');
const FRACAO_NUM = { 'um sexto': '1/6', 'um quinto': '1/5', 'um quarto': '1/4', 'um terço': '1/3', metade: '1/2', 'dois quintos': '2/5', 'três quintos': '3/5', 'dois terços': '2/3', 'três quartos': '3/4' };

const comoNaLei = (modelo, txt) => (/^\p{Lu}/u.test(modelo) && !/^\p{Lu}/u.test(txt) ? txt[0].toUpperCase() + txt.slice(1) : txt);

function candidatosDaLinha(txt, sorte) {
  const achados = [];
  const por = (ini, certa, outras, tipo, peso) => {
    const fim = ini + certa.length;
    if (achados.some((a) => ini < a.fim && fim > a.ini)) return;
    const unicas = [...new Set(outras)].filter((o) => o && o.toLowerCase() !== certa.toLowerCase()).slice(0, 3);
    if (unicas.length) achados.push({ ini, fim, certa, opcoes: embaralhar([certa, ...unicas], sorte), tipo, peso });
  };
  // "de 1 (um) a 4 (quatro) anos": a faixa inteira é uma lacuna só
  for (const m of txt.matchAll(RE_FAIXA)) {
    const [a, b] = [lerQtd(m[1]), lerQtd(m[3])];
    const [ua, ub] = [m[2] || m[4], m[4]];
    if (!a.n || !b.n) continue;
    const escrita = (x, y) => `de ${escrever(x, a.forma, unidadeDe(ua) === 'hora')} ${m[2] ? `${plural(ua, x)} ` : ''}a ${escrever(y, b.forma, unidadeDe(ub) === 'hora')} ${plural(ub, y)}`;
    const va = vizinhos(a.n, unidadeDe(ua));
    const vb = vizinhos(b.n, unidadeDe(ub));
    const mesma = unidadeDe(ua) === unidadeDe(ub);
    const pares = embaralhar([[va[0], b.n], [a.n, vb[0]], [va[1], vb[0]], [a.n, vb[1]], [va[0], vb[1]]].filter(([x, y]) => !mesma || x < y), sorte);
    por(m.index, m[0], pares.map(([x, y]) => comoNaLei(m[0], escrita(x, y))), 'pena ou faixa', 3);
  }
  for (const m of txt.matchAll(RE_PRAZO)) {
    const q = lerQtd(m[1]);
    const u = unidadeDe(m[2].toLowerCase());
    if (!q.n || (q.forma === 'numero' && q.n > 400)) continue;
    // só a quantidade vira lacuna; se o singular entregaria a resposta, a unidade vai junto
    const v = vizinhos(q.n, u).slice(0, 5);
    const escrita = (n) => `${escrever(n, q.forma, u === 'hora')} ${plural(m[2].toLowerCase(), n)}`;
    por(m.index, m[0], embaralhar(v, sorte).map((n) => comoNaLei(m[0], escrita(n))), 'prazo', 3);
  }
  for (const m of txt.matchAll(RE_CENTO)) por(m.index, m[0], embaralhar(vizinhos(+m[1], 'cento').slice(0, 5), sorte).map((n) => (m[2] ? `${n}% (${extenso(n)} por cento)` : `${n}%`)), 'percentual', 3);
  for (const m of txt.matchAll(RE_FRACAO)) {
    const nome = (m[3] || m[4] || Object.keys(FRACAO_NUM).find((k) => FRACAO_NUM[k] === `${m[1]}/${m[2]}`) || '').toLowerCase();
    if (!nome) continue;
    const i = FRACOES.indexOf(nome);
    const perto = FRACOES.filter((f) => f !== nome && f !== 'metade').sort((a, b) => Math.abs(FRACOES.indexOf(a) - i) - Math.abs(FRACOES.indexOf(b) - i)).slice(0, 5);
    if (nome === 'metade') continue; // "metade" pede artigo ("da metade"): as trocas ficariam sem sentido
    por(m.index, m[0], embaralhar(perto, sorte).map((f) => (m[4] ? comoNaLei(m[0], f) : m[3] ? `${FRACAO_NUM[f]} (${f})` : FRACAO_NUM[f])), 'fração', 3);
  }
  for (const m of txt.matchAll(RE_PALAVRAS)) {
    const chave = TROCAS.has(m[0]) ? m[0] : m[0].toLowerCase();
    const g = TROCAS.get(chave);
    if (NAO_ESCONDER.has(chave) || ANTES_PROIBIDO.test(txt.slice(0, m.index))) continue;
    if (!g || (g.tipo === 'quem' && /^\p{Lu}/u.test(chave) && m[0] !== chave)) continue;
    // se a outra opção já aparece na mesma linha, ela confundiria (ex.: lista de autoridades)
    const outras = [...g.outras].filter((o) => !txt.toLowerCase().includes(o.toLowerCase()));
    por(m.index, m[0], embaralhar(outras, sorte).map((o) => comoNaLei(m[0], o)), g.tipo, g.tipo === 'verbo' || g.tipo === 'modo' ? 1 : 2);
  }
  return achados;
}

// ---------- o que não pode ser treinado ----------
const FORA_DE_VIGOR = /revogad|vetad|sem efeito|vig[êe]ncia encerrada|inconstitucional|\bAD(?:I|IN|PF|C)\b|\bADIn\b/i;
const ALTERA_OUTRA_LEI = /passam? a vigorar|seguintes? (?:reda[çc][ãa]o|altera[çc][õo]es|acr[ée]scimos?)|fica acrescid/i;
const ROTULO = /^(§\s*\d+[º°o]?(?:\s?-[A-Z])?|Par[áa]grafo [úu]nico|[IVXLC]+(?:-[A-Z])?\s*[-–]|[a-z]\)|\d+\s*[.)–-])/;

// Quando o Planalto traz duas versões do mesmo trecho (a antiga e a nova), não dá para saber com
// segurança qual vale: essas linhas ficam de fora do treino.
function linhasRepetidas(linhas) {
  const vistas = new Map();
  let par = 'caput';
  let inciso = '';
  linhas.forEach((l, i) => {
    const r = ROTULO.exec(l)?.[1]?.replace(/[\s.–-]+$/, '').replace(/[°o]$/, 'º').replace(/\s+/g, '');
    if (!r) return;
    let chave;
    if (/^(§|Par)/.test(r)) { par = r; inciso = ''; chave = par; } else if (/^[IVXLC]/.test(r)) { inciso = r; chave = `${par}/${r}`; } else chave = `${par}/${inciso}/${r}`;
    vistas.set(chave, [...(vistas.get(chave) || []), i]);
  });
  return new Set([...vistas.values()].filter((v) => v.length > 1).flat());
}

const baseDoId = (id) => id.replace(/_\d+$/, '');
export function artigosRepetidos(artigos) {
  const n = new Map();
  for (const a of artigos) n.set(baseDoId(a.id), (n.get(baseDoId(a.id)) || 0) + 1);
  return new Set(artigos.filter((a) => n.get(baseDoId(a.id)) > 1).map((a) => a.id));
}

// Monta o exercício de um artigo: linhas em pedaços de texto e lacunas. null = nada para treinar.
export function montarTreino(leiId, art, rodada = 0) {
  if (art.linhas.some((l) => ALTERA_OUTRA_LEI.test(l))) return null;
  const sorte = semente(`${leiId}/${art.id}/${rodada}`);
  const repetidas = linhasRepetidas(art.linhas);
  const linhas = art.linhas.map((l, i) => {
    if (l.startsWith('#')) return { rubrica: true, texto: l.slice(1), cand: [] };
    const { texto } = separarNotas(l);
    return { texto, cand: repetidas.has(i) || FORA_DE_VIGOR.test(l) ? [] : candidatosDaLinha(texto, sorte) };
  });
  const todos = linhas.flatMap((l, i) => l.cand.map((c) => ({ ...c, i })));
  if (!todos.length) return null;
  const escolhidos = embaralhar(todos, sorte).sort((a, b) => b.peso - a.peso).slice(0, MAX_LACUNAS);
  const lacunas = escolhidos.sort((a, b) => a.i - b.i || a.ini - b.ini).map(({ certa, opcoes, tipo, i, ini, fim }) => ({ certa, opcoes, tipo, i, ini, fim }));
  return {
    lacunas,
    linhas: linhas.map((l, i) => {
      const partes = [];
      let pos = 0;
      lacunas.forEach((c, n) => {
        if (c.i !== i) return;
        partes.push(l.texto.slice(pos, c.ini), n);
        pos = c.fim;
      });
      partes.push(l.texto.slice(pos));
      return { rubrica: !!l.rubrica, partes };
    }),
  };
}

export function artigosParaTreinar(leiId, artigos) {
  const fora = artigosRepetidos(artigos);
  return artigos.filter((a) => !fora.has(a.id) && montarTreino(leiId, a));
}

// ---------- resultado e volta espaçada ----------
export function depoisDoTreino(reg, acertouTudo, hoje = hojeIso()) {
  const s = reg || { cx: 0, prox: hoje, ok: 0, err: 0 };
  if (!acertouTudo) return { cx: 0, prox: somarDiasIso(hoje, INTERVALOS_REFAZER[0]), ok: s.ok, err: s.err + 1, ult: hoje };
  const n = { ...s, ok: s.ok + 1, ult: hoje };
  // artigo novo acertado de primeira já entra na etapa de 7 dias
  if (s.fim || s.prox > hoje) return n;
  if (s.cx + 1 >= INTERVALOS_REFAZER.length) return { ...n, fim: 1 };
  return { ...n, cx: s.cx + 1, prox: somarDiasIso(hoje, INTERVALOS_REFAZER[s.cx + 1]) };
}

// artigos que vencem hoje, por lei: [{ lei, arts: [ids] }], a lei com o artigo mais atrasado primeiro
export function leisParaTreinarHoje(treinoLei = {}, hoje = hojeIso()) {
  return Object.entries(treinoLei)
    .map(([lei, arts]) => {
      const v = Object.entries(arts).filter(([, r]) => !r.fim && r.prox <= hoje).sort((a, b) => a[1].prox.localeCompare(b[1].prox));
      return { lei, arts: v.map(([id]) => id), desde: v[0]?.[1].prox };
    })
    .filter((x) => x.arts.length)
    .sort((a, b) => a.desde.localeCompare(b.desde));
}
export const contarTreinosHoje = (treinoLei, hoje) => leisParaTreinarHoje(treinoLei, hoje).reduce((s, x) => s + x.arts.length, 0);
