// 🔎 Revisor do texto lido: aponta palavras que não existem em português e sugere a certa.
//
// Tudo acontece no aparelho da pessoa: o texto não é enviado a lugar nenhum e não há custo.
// Três fontes, nesta ordem:
//  1. Expressões que o ditado erra sempre ("jus positivismo", "ex tunk").
//  2. O dicionário brasileiro do LibreOffice, para saber se a palavra existe.
//  3. A lista de autores: "montesquie" não é erro de português, é Montesquieu.
//
// Limite honesto, que a tela diz: palavra que existe, mas está fora de lugar ("iminente" por
// "eminente"), um dicionário não percebe.

import { AUTORES, AUTORES_CURTOS } from './autores.js';
import { distancia } from './ditado.js';
import { lerTopico } from './textoLeitura.js';

const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Sobrenomes de escritores, na maioria estrangeiros, citados nos livros de Direito. */
const ESCRITORES = `Ackerman Agamben Anzilotti Arendt Aristóteles Aron Atienza Bachof Barberis Barcellos Beling Betti
Bickel Biscaretti Böckenförde Bodin Burdeau Burke Calamandrei Carnelutti Chiovenda Cícero Comanducci Comte Constant
Crisafulli Dahl Derrida Descartes Dewey Dicey Duguit Durkheim Duverger Dworkin Ehrlich Elster Engels Engisch Enterría
Esser Ferrajoli Feuerbach Finnis Foucault Fuller Gadamer Gargarella Gierke Gramsci Grimm Grócio Guastini Gutenberg
Häberle Habermas Hamilton Hauriou Hayek Hegel Heidegger Heller Hesse Hobbes Holmes Honneth Hume Husserl Ihering
Jakobs Jellinek Kant Kelsen Krabbe Kuhn Kymlicka Laband Larenz Lassalle Leibniz Liebman Liszt Locke Loewenstein
Luhmann Luño Madison Malberg Maquiavel Marshall Marx Merkl Mezger Mill Mirkine-Guetzévitch Montesquieu Mortati
Müller Negri Nietzsche Nino Nozick Nussbaum Pasquino Peces-Barba Perelman Pizzorusso Platão Popper Posner Pozzolo
Pufendorf Radbruch Rawls Raz Romano Rousseau Roxin Sandel Savigny Schmitt Schopenhauer Sieyès Smend Stammler Stern
Streck Sunstein Teubner Tocqueville Triepel Tushnet Vasak Verdross Viehweg Voltaire Waldron Warren Weber Welzel
Wittgenstein Zaffaroni Zagrebelsky`.split(/\s+/);

const NOMES = new Map(); // sem acento → como se escreve
for (const nome of [...ESCRITORES, ...AUTORES_CURTOS, ...AUTORES.flatMap((a) => a.split(' '))]) {
  if (/^\p{Lu}/u.test(nome) && nome.length > 2) NOMES.set(semAcento(nome), nome);
}

/** Nome e sobrenome que o navegador gruda numa palavra só. */
const GRUDADOS = {
  hanskel: 'Hans Kelsen', hanskelsen: 'Hans Kelsen', uadbolos: 'Uadi Lammêgo Bulos', uadibulos: 'Uadi Lammêgo Bulos',
  herberthart: 'Herbert Hart', robertalexy: 'Robert Alexy', carlschmitt: 'Carl Schmitt', pedrolenza: 'Pedro Lenza',
};

/** Termos corretos do Direito e do latim que faltam no dicionário. */
const LISTA_TERMOS = `transconstitucional transconstitucionalismo supralegalidade infraestatais infraestatal
mandamus periculum mora fumus boni iuris juris jure facto lege lato stricto sensu latu obiter dictum dicta ratio
decidendi overruling distinguishing accountability checks balances judicial review self restraint standards
amicus curiae amici habeas corpus data erga omnes inter partes vivos causa mortis tunc nunc vacatio legis legem bis idem
nullum crimen poena sine praevia culpa pacta sunt servanda rebus sic stantibus status quo ante reformatio pejus
sui generis prima facie ipso custos legibus solutus numerus clausus apertus telos dasein sollen sein grundnorm
hermeneutike backlash impeachment recall lobby common law civil welfare state due process of writ certiorari
judicializar judicialização constitucionalização inconstitucionalização mutacional principiológico principiológica
neoconstitucional neoconstitucionalista pós-positivismo pós-positivista juspositivista jusnaturalista jusfilosofia
hiperconstitucionalização desconstitucionalização autoaplicabilidade autoaplicável biopolítica necropolítica
feminicídio transfeminicídio cisgênero transgênero contramajoritário contramajoritária contramajoritários contramajoritárias subinciso subincisos
and of the`.split(/\s+/);
const TERMOS = new Set(LISTA_TERMOS.map(semAcento));

/** Expressões que o navegador costuma escrever errado. [como sai, como é] */
const EXPRESSOES = [
  ['de ontológic(o|a|os|as)', 'deontológic$1'],
  ['jus positivis(mo|ta|tas)', 'juspositivis$1'],
  ['jus naturalis(mo|ta|tas)', 'jusnaturalis$1'],
  ['neo constitucionalis(mo|ta|tas)', 'neoconstitucionalis$1'],
  ['infra constitucional', 'infraconstitucional'],
  ['infra constitucionais', 'infraconstitucionais'],
  ['r[áa]dio difusão', 'radiodifusão'],
  ['em cabeçad(o|a|os|as)', 'encabeçad$1'],
  ['mandato de segurança', 'mandado de segurança'],
  ['mandatos de segurança', 'mandados de segurança'],
  ['mandato de injunção', 'mandado de injunção'],
  ['eminente perigo', 'iminente perigo'],
  ['perigo eminente', 'perigo iminente'],
  ['h?abeas corp[ou]s', 'habeas corpus'],
  ['h?abeas dat[ao]', 'habeas data'],
  ['[eh]rga om[ni]+[ie]s', 'erga omnes'],
  ['ex tun[kc]?', 'ex tunc'],
  ['ex nun[kc]?', 'ex nunc'],
  ['vacatio leg[ei]s', 'vacatio legis'],
  ['cl[áa]usula pétria', 'cláusula pétrea'],
  ['cl[áa]usulas pétrias', 'cláusulas pétreas'],
].map(([de, para]) => ({ regex: new RegExp(`(?<![\\p{L}\\p{N}])${de}(?![\\p{L}\\p{N}])`, 'giu'), para }));

const ABREVIACAO = /^(?:arts?|incs?|par|p[áa]gs?|fls?|cf|ex|sra?|dra?|profa?|min|des|vol|obs|cap|ob|cit|op|ibid|idem|apud)$/i;
const PALAVRA = /\p{L}+(?:[-'’]\p{L}+)*/gu;
const comInicialDe = (nova, velha) => (/^\p{Lu}/u.test(velha) ? nova.charAt(0).toUpperCase() + nova.slice(1) : nova);
const chaveDe = (p) => p.toLowerCase();

// ------------------------------------------------------------------ o dicionário
let trabalhador = null;
let seq = 0;
const esperando = new Map();

function pedir(dados) {
  if (!trabalhador) {
    trabalhador = new Worker(new URL('./revisor.worker.js', import.meta.url), { type: 'module' });
    trabalhador.onmessage = ({ data: { id, r, erro } }) => {
      const p = esperando.get(id);
      esperando.delete(id);
      if (erro) p?.falha(new Error(erro));
      else p?.ok(r);
    };
    trabalhador.onerror = (e) => {
      for (const p of esperando.values()) p.falha(new Error(e.message || 'o revisor não abriu'));
      esperando.clear();
      trabalhador = null;
    };
  }
  seq += 1;
  const id = seq;
  return new Promise((ok, falha) => {
    esperando.set(id, { ok, falha });
    trabalhador.postMessage({ id, base: new URL('dicionario/', document.baseURI).href, ...dados });
  });
}
export const dicionario = {
  conferir: (palavras) => pedir({ tipo: 'conferir', palavras }),
  sugerir: (palavra) => pedir({ tipo: 'sugerir', palavra }),
};

// ------------------------------------------------------------------ nomes
/** O nome de escritor mais parecido com a palavra, ou null. */
export function nomeParecido(palavra) {
  const p = semAcento(palavra);
  if (GRUDADOS[p]) return GRUDADOS[p];
  if (p.length < 5) return null;
  // nome curto perdoa uma letra; comprido, duas
  const limite = p.length >= 6 ? 2 : 1;
  let melhor = null;
  for (const [chave, nome] of NOMES) {
    if (chave.length < 5 || chave[0] !== p[0]) continue;
    const d = distancia(p, chave);
    if (d <= limite && (!melhor || d < melhor.d)) melhor = { nome, d };
  }
  return melhor?.nome || null;
}

/** Põe na frente as sugestões mais parecidas; o dicionário mistura palavras raras. */
export function ordenarSugestoes(palavra, sugestoes, nome = null) {
  const p = semAcento(palavra);
  const juntas = sugestoes.filter((s) => !s.includes(' '));
  // com um nome de escritor à vista, só interessa palavra ainda mais parecida que ele
  const folga = Math.max(1, Math.round(p.length / 4));
  const teto = nome ? (GRUDADOS[p] ? -1 : Math.min(folga, distancia(p, semAcento(nome)) - 1)) : folga;
  // separar em duas ("com serventes") só quando não há palavra inteira parecida
  const lista = (juntas.some((s) => distancia(p, semAcento(s)) <= teto) ? juntas : sugestoes)
    .map((s, i) => ({ s, i, d: distancia(p, semAcento(s)) }))
    .filter(({ d }) => d <= teto)
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map(({ s }) => comInicialDe(s, palavra));
  // termo comprido do Direito que o dicionário não tem: "infraestratais" → "infraestatais"
  const termos = p.length < 9 ? [] : LISTA_TERMOS.filter((t) => distancia(p, semAcento(t)) <= 1).map((t) => comInicialDe(t, palavra));
  return [...new Set([...(nome ? [nome] : []), ...termos, ...lista])].slice(0, 4);
}

// ------------------------------------------------------------------ onde revisar
/** Os tópicos do texto, cada um com o começo e o fim (até o tópico seguinte). */
export function topicosDo(texto) {
  const lista = [];
  const re = /[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g;
  for (const m of texto.matchAll(re)) {
    const t = lerTopico(m[0]);
    if (!t) continue;
    if (lista.length) lista[lista.length - 1].fim = m.index;
    lista.push({ titulo: [t.rotulo, t.titulo].filter(Boolean).join(' – '), ini: m.index, fim: texto.length });
  }
  return lista;
}

/** Todos os lugares em que o achado aparece no texto. */
export function lugaresDe(achado, texto) {
  if (achado.tipo !== 'palavra') {
    return [...texto.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${achado.palavra.replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'giu'))]
      .map((m) => ({ ini: m.index, fim: m.index + m[0].length }));
  }
  return [...texto.matchAll(PALAVRA)].filter((m) => chaveDe(m[0]) === chaveDe(achado.palavra))
    .map((m) => ({ ini: m.index, fim: m.index + m[0].length }));
}

/** Troca o achado em todos os lugares, respeitando a maiúscula de cada um. */
export function trocarAchado(texto, achado, nova) {
  let fora = '';
  let ate = 0;
  const lugares = lugaresDe(achado, texto);
  for (const { ini, fim } of lugares) {
    fora += texto.slice(ate, ini) + comInicialDe(nova, texto.slice(ini, fim));
    ate = fim;
  }
  return { texto: fora + texto.slice(ate), vezes: lugares.length };
}

/** "diferenciá-lo", "fazê-la": o verbo perde o r antes do pronome. */
const verboInteiro = (p) => p.replace(/([áâêíô])-l[oa]s?$/i, (_, v) => `${semAcento(v)}r`);

/**
 * Revisa um texto. Devolve os achados na ordem em que aparecem:
 * { tipo: 'expressao' | 'repetida' | 'palavra', palavra, vezes, sugestoes, nome }.
 * As sugestões do dicionário demoram: chegam depois, por `sugestoesPara`.
 */
export async function revisar(texto, { certas = [], dic = dicionario } = {}) {
  const achados = [];
  const ocupado = [];
  const anotar = (a) => {
    const k = chaveDe(a.palavra);
    const ja = achados.find((x) => chaveDe(x.palavra) === k);
    if (ja) ja.vezes += 1;
    else achados.push({ vezes: 1, ...a });
  };
  for (const { regex, para } of EXPRESSOES) {
    for (const m of texto.matchAll(regex)) {
      const certo = m[0].replace(new RegExp(regex.source, 'iu'), para);
      if (semAcento(certo) === semAcento(m[0])) continue;
      ocupado.push([m.index, m.index + m[0].length]);
      anotar({ tipo: 'expressao', palavra: m[0], pos: m.index, sugestoes: [comInicialDe(certo, m[0])] });
    }
  }
  for (const m of texto.matchAll(/(?<![\p{L}\p{N}-])(\p{L}{2,}) +\1(?![\p{L}\p{N}-])/giu)) {
    ocupado.push([m.index, m.index + m[0].length]);
    anotar({ tipo: 'repetida', palavra: m[0], pos: m.index, sugestoes: [m[1]] });
  }

  const ignorar = new Set(certas.map(chaveDe));
  const lidas = [];
  for (const m of texto.matchAll(PALAVRA)) {
    const p = m[0].replace(/’/g, "'");
    if (p.length < 3 || p === p.toUpperCase() || ignorar.has(chaveDe(p))) continue; // sigla ou número romano
    if (ocupado.some(([a, b]) => m.index >= a && m.index < b)) continue;
    if (/\d/.test(texto[m.index - 1] || '')) continue;
    if (texto[m.index + m[0].length] === '.' && ABREVIACAO.test(p)) continue;
    lidas.push({ p: m[0], pos: m.index });
  }
  const conhecida = (p) => TERMOS.has(semAcento(p)) || NOMES.get(semAcento(p)) === p;
  // cada palavra pode valer de mais de um jeito: como está, em minúscula ou por partes
  const formas = new Map();
  for (const { p } of lidas) {
    if (formas.has(p) || conhecida(p)) continue;
    const partes = verboInteiro(p).split(/[-'’]/).filter((x) => x.length > 1);
    formas.set(p, [p, p.toLowerCase(), ...(p.includes('-') ? partes : [])]);
  }
  const todas = [...new Set([...formas.values()].flat())];
  const certo = todas.length ? await dic.conferir(todas) : [];
  const existe = new Map(todas.map((p, i) => [p, certo[i] || conhecida(p)]));
  for (const { p, pos } of lidas) {
    const f = formas.get(p);
    if (!f || existe.get(p) || existe.get(f[1])) continue;
    if (f.length > 2 && f.slice(2).every((x) => existe.get(x))) continue;
    const exato = NOMES.get(semAcento(p));
    anotar({ tipo: 'palavra', palavra: p, pos, nome: exato || nomeParecido(p), sugestoes: null });
  }
  return achados.sort((a, b) => a.pos - b.pos);
}

/** Completa um achado com as sugestões do dicionário. */
export async function sugestoesPara(achado, dic = dicionario) {
  if (achado.sugestoes) return achado.sugestoes;
  if (achado.nome && semAcento(achado.nome) === semAcento(achado.palavra)) return [achado.nome];
  return ordenarSugestoes(achado.palavra, await dic.sugerir(achado.palavra.toLowerCase()), achado.nome);
}
