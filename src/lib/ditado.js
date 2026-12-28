// 🎙️➜✍️ Arrumação do ditado: transforma o que o navegador ESCREVEU no que a pessoa QUIS escrever.
//
// Quatro trabalhos, que podem ser ligados e desligados em separado na tela da leitura:
//
//  1. Pontuação ditada — quem lê em voz alta diz "vírgula", "dois pontos", "abre parêntese".
//     O navegador escreve a palavra; aqui ela vira o sinal de verdade.
//  2. Forma jurídica — "inciso 40" vira "inciso XL", "artigo 5" vira "artigo 5º",
//     "parágrafo segundo" vira "§ 2º", "letra a" vira "a)".
//  3. Nomes de autores — conserta a grafia pela lista de `autores.js` e deixa o nome em
//     negrito (**assim**), para a pessoa conferir depois.
//  4. Pontos da lista — "número um" vira "I –", em negrito e sublinhado (ver `pontos.js`).
//
// Nada aqui inventa conteúdo. Tudo o que muda é anotado em `correcoes`, para a pessoa ver
// o que a plataforma mexeu e desfazer se quiser.

import { comMarcasProtegidas } from './marcas.js';
import { destacarPontos } from './pontos.js';
import { AUTORES, AUTORES_CURTOS, GRAFIAS, NAO_AUTOR } from './autores.js';

export const PADRAO_DITADO = { pontuacao: true, pontos: true, juridico: true, autores: true };

const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const chave = (t) => semAcento(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const MARCA = '**';

// ------------------------------------------------------------------ espaços e sinais
const ABRE = '([{“‘';
const FECHA = ',.;:!?…)]}”’%';

/** Arruma os espaços em volta dos sinais: "palavra ," → "palavra,", "( palavra" → "(palavra". */
export function normalizarEspacos(texto) {
  return String(texto || '')
    .replace(/[ \t]+/g, ' ')
    .replace(new RegExp(`\\s+([${FECHA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}])`, 'g'), '$1')
    .replace(new RegExp(`([${ABRE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}])\\s+`, 'g'), '$1')
    .replace(/([,;:])(?=[\p{L}\p{N}])/gu, '$1 ')
    .replace(/([.!?…])(?=[\p{L}])/gu, '$1 ')
    .replace(/\s*\n\s*\n\s*/g, '\n\n')
    .replace(/ +$/gm, '')
    .trim();
}

// ------------------------------------------------------------------ números falados
const CARDINAIS = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7,
  oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14,
  quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30,
  quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100,
  cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500,
  seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900,
};
const ORDINAIS = {
  primeiro: 1, segundo: 2, terceiro: 3, quarto: 4, quinto: 5, sexto: 6, setimo: 7, oitavo: 8,
  nono: 9, decimo: 10, undecimo: 11, duodecimo: 12, vigesimo: 20, trigesimo: 30,
  quadragesimo: 40, quinquagesimo: 50, sexagesimo: 60, septuagesimo: 70, setuagesimo: 70,
  octogesimo: 80, nonagesimo: 90, centesimo: 100,
};
const ROMANO = /^[ivxlcdm]+$/;
const VALOR_ROMANO = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

/** Transforma número em algarismo romano (1 a 3999). */
export function emRomano(n) {
  const num = Number(n);
  if (!Number.isInteger(num) || num < 1 || num > 3999) return null;
  const tabela = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let resto = num;
  let fora = '';
  for (const [v, s] of tabela) {
    while (resto >= v) {
      fora += s;
      resto -= v;
    }
  }
  return fora;
}

/** Lê um romano escrito ("XL") e devolve o número. */
export function deRomano(txt) {
  const s = semAcento(txt);
  if (!ROMANO.test(s)) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = VALOR_ROMANO[s[i]];
    const prox = VALOR_ROMANO[s[i + 1]];
    total += prox && prox > v ? -v : v;
  }
  return total || null;
}

const soPalavra = (w) => semAcento(w).replace(/[^a-z0-9]/g, '');
const pontuacaoFinal = (w) => (String(w).match(/[^\p{L}\p{N}]+$/u) || [''])[0];

/**
 * Lê um número a partir de palavras[i]: "40", "quarenta", "quarenta e cinco", "quinto",
 * "XL". Devolve { valor, fim, ordinal } ou null.
 */
export function lerNumeroFalado(palavras, i) {
  const w = soPalavra(palavras[i] || '');
  if (!w) return null;
  if (/^\d{1,4}$/.test(w)) return { valor: Number(w), fim: i + 1, ordinal: false };
  if (w in ORDINAIS) {
    let valor = ORDINAIS[w];
    let fim = i + 1;
    const prox = soPalavra(palavras[i + 1] || '');
    if (valor >= 10 && valor % 10 === 0 && prox in ORDINAIS && ORDINAIS[prox] < 10) {
      valor += ORDINAIS[prox];
      fim = i + 2;
    }
    return { valor, fim, ordinal: true };
  }
  if (w in CARDINAIS) {
    let valor = CARDINAIS[w];
    let fim = i + 1;
    // "vinte e um", "cento e trinta e dois"
    while (soPalavra(palavras[fim] || '') === 'e') {
      const seg = soPalavra(palavras[fim + 1] || '');
      if (!(seg in CARDINAIS) || CARDINAIS[seg] >= valor) break;
      valor += CARDINAIS[seg];
      fim += 2;
    }
    return { valor, fim, ordinal: false };
  }
  const r = deRomano(w);
  if (r) return { valor: r, fim: i + 1, ordinal: false, jaRomano: true };
  return null;
}

// ------------------------------------------------------------------ 1) pontuação ditada
// As palavras que a pessoa fala para pedir um sinal. A lista maior vem primeiro, porque
// "ponto e vírgula" tem de ser achado antes de "vírgula".
const COMANDOS = [
  { fala: 'ponto de interrogacao', sinal: '?' },
  { fala: 'sinal de interrogacao', sinal: '?' },
  { fala: 'ponto de exclamacao', sinal: '!' },
  { fala: 'sinal de exclamacao', sinal: '!' },
  { fala: 'ponto e virgula', sinal: ';' },
  { fala: 'abre parenteses', sinal: '(' },
  { fala: 'abre parentese', sinal: '(' },
  { fala: 'abrir parenteses', sinal: '(' },
  { fala: 'abrir parentese', sinal: '(' },
  { fala: 'fecha parenteses', sinal: ')' },
  { fala: 'fecha parentese', sinal: ')' },
  { fala: 'fechar parenteses', sinal: ')' },
  { fala: 'fechar parentese', sinal: ')' },
  { fala: 'abre colchete', sinal: '[' },
  { fala: 'abre colchetes', sinal: '[' },
  { fala: 'fecha colchete', sinal: ']' },
  { fala: 'fecha colchetes', sinal: ']' },
  { fala: 'abre aspas', sinal: '“' },
  { fala: 'fecha aspas', sinal: '”' },
  { fala: 'entre aspas', sinal: null },          // expressão comum: não é comando
  { fala: 'novo paragrafo', sinal: '\n\n' },
  { fala: 'paragrafo novo', sinal: '\n\n' },
  { fala: 'nova linha', sinal: '\n\n' },
  { fala: 'muda de paragrafo', sinal: '\n\n' },
  { fala: 'ponto final', sinal: '.' },
  { fala: 'dois pontos', sinal: ':' },
  { fala: 'travessao', sinal: '—' },
  { fala: 'reticencias', sinal: '…' },
  { fala: 'interrogacao', sinal: '?' },
  { fala: 'exclamacao', sinal: '!' },
  { fala: 'virgula', sinal: ',' },
  { fala: 'hifen', sinal: '-' },
  { fala: 'aspas', sinal: '“', par: 'aspas' },
  { fala: 'parenteses', sinal: '(', par: 'parenteses' },
  { fala: 'parentese', sinal: '(', par: 'parenteses' },
];
const MAX_COMANDO = 3;

// Antes destas palavras, "vírgula", "aspas" e "parêntese" são o assunto da frase, não um
// pedido de sinal: "a vírgula separa", "entre parênteses", "o uso das aspas".
const ANTES_NAO_COMANDO = new Set([
  'o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'de', 'da', 'do', 'dos', 'das', 'no',
  'na', 'nos', 'nas', 'em', 'entre', 'com', 'sem', 'ao', 'aos', 'as', 'pelo', 'pela',
  'este', 'esta', 'esse', 'essa', 'aquele', 'aquela', 'seu', 'sua', 'seus', 'suas', 'meu',
  'minha', 'cada', 'outro', 'outra', 'mesmo', 'mesma', 'duplas', 'simples', 'primeira',
  'segunda', 'tais', 'tal', 'usar', 'usa', 'usam', 'use', 'uso', 'emprego', 'funcao',
  'papel', 'regra', 'sinal', 'sinais', 'sobre', 'quantas', 'quantos',
]);
// Depois destas, também não é comando: "vírgula separa orações", "parênteses indicam".
const DEPOIS_NAO_COMANDO = new Set([
  'separa', 'separam', 'indica', 'indicam', 'serve', 'servem', 'significa', 'significam',
  'antecede', 'aparece', 'dispensavel', 'obrigatoria', 'facultativa', 'duplas',
]);
const FECHADURA = { parenteses: ')', aspas: '”' };

/**
 * Troca as palavras de pontuação pelos sinais. Devolve { texto, correcoes }.
 * "Trata-se, dois pontos, abre parêntese, teoria X, fecha parêntese" vira
 * "Trata-se: (teoria X)".
 */
export function aplicarPontuacao(texto) {
  const correcoes = [];
  const abertos = { parenteses: false, aspas: false };
  const blocos = String(texto || '').split(/\n\s*\n/).map((bloco) => {
    const palavras = bloco.split(/\s+/).filter(Boolean);
    const fora = [];
    for (let i = 0; i < palavras.length;) {
      let achou = null;
      for (let n = MAX_COMANDO; n >= 1 && !achou; n--) {
        if (i + n > palavras.length) continue;
        const trecho = palavras.slice(i, i + n);
        const falado = chave(trecho.join(' '));
        const cmd = COMANDOS.find((c) => c.fala === falado);
        if (!cmd) continue;
        if (cmd.sinal === null) break;            // expressão da lista de exceções
        const antes = soPalavra(palavras[i - 1] || '');
        const depois = soPalavra(palavras[i + n] || '');
        if (ANTES_NAO_COMANDO.has(antes) || DEPOIS_NAO_COMANDO.has(depois)) break;
        achou = { cmd, trecho, n };
      }
      if (!achou) {
        fora.push(palavras[i]);
        i += 1;
        continue;
      }
      const { cmd, trecho, n } = achou;
      let sinal = cmd.sinal;
      if (cmd.par) {
        sinal = abertos[cmd.par] ? FECHADURA[cmd.par] : cmd.sinal;
        abertos[cmd.par] = !abertos[cmd.par];
      } else if (cmd.sinal === '(' || cmd.sinal === '“') abertos[cmd.sinal === '(' ? 'parenteses' : 'aspas'] = true;
      else if (cmd.sinal === ')' || cmd.sinal === '”') abertos[cmd.sinal === ')' ? 'parenteses' : 'aspas'] = false;
      // a pontuação que vinha presa na última palavra do comando não se perde
      const resto = pontuacaoFinal(trecho[n - 1]).replace(/[.,]$/, '');
      fora.push(sinal === '\n\n' ? '\u0000' : sinal + resto);
      correcoes.push(`${trecho.join(' ')} → ${sinal === '\n\n' ? 'novo parágrafo' : sinal}`);
      i += n;
    }
    return fora.join(' ');
  });
  const texto2 = normalizarEspacos(blocos.join('\n\n').replaceAll('\u0000', '\n\n'))
    // depois de . ! ? e de parágrafo novo, a frase começa com maiúscula
    .replace(/([.!?…]\s+|\n\n)(\p{Ll})(?!\))/gu, (_, p, l) => p + l.toUpperCase());
  return { texto: texto2, correcoes };
}

// ------------------------------------------------------------------ 2) forma jurídica
const ARTIGO = /^(artigos?|art|arts)$/;
const INCISO = /^(incisos?|inc|incs)$/;
const PARAGRAFO = /^(paragrafos?|par|paragr)$/;
const ALINEA = /^(alineas?)$/;
const LETRA = /^(letras?)$/;
const ANTES_LETRA_COMUM = new Set(['a', 'na', 'da', 'as', 'nas', 'das', 'pela', 'uma', 'de', 'com', 'sem', 'primeira', 'segunda']);

const ordinalMasc = (n) => (n <= 9 ? `${n}º` : String(n));

/**
 * Deixa as referências da lei na forma correta de escrever.
 * "artigo 5 inciso 40" → "artigo 5º, inciso XL"; "parágrafo segundo" → "§ 2º";
 * "letra a" (no começo do item) → "a)"; "alínea A" → "alínea a".
 */
export function aplicarFormaJuridica(texto) {
  const correcoes = [];
  const blocos = String(texto || '').split(/\n\s*\n/).map((bloco) => {
    const palavras = bloco.split(/\s+/).filter(Boolean);
    const fora = [];
    for (let i = 0; i < palavras.length;) {
      const p = palavras[i];
      const w = soPalavra(p);
      const fim = pontuacaoFinal(p);

      // ----- inciso: número sempre em algarismo romano
      if (INCISO.test(w)) {
        const num = lerNumeroFalado(palavras, i + 1);
        if (num) {
          const romano = emRomano(num.valor);
          if (romano) {
            const rotulo = /s$/.test(w) ? (w.startsWith('inc') && w.length <= 4 ? 'incs.' : 'incisos') : (w.length <= 3 ? 'inc.' : 'inciso');
            const marca = pontuacaoFinal(palavras[num.fim - 1]);
            fora.push(rotulo + fim, romano + marca);
            correcoes.push(`${palavras.slice(i, num.fim).join(' ')} → ${rotulo} ${romano}`);
            i = num.fim;
            // "incisos 1 e 2": o número depois do "e" também vira romano
            while (soPalavra(palavras[i] || '') === 'e') {
              const seg = lerNumeroFalado(palavras, i + 1);
              const rom2 = seg && emRomano(seg.valor);
              if (!rom2) break;
              fora.push(palavras[i], rom2 + pontuacaoFinal(palavras[seg.fim - 1]));
              correcoes.push(`${palavras.slice(i + 1, seg.fim).join(' ')} → ${rom2}`);
              i = seg.fim;
            }
            continue;
          }
        }
      }

      // ----- artigo: 1 a 9 levam o "º"
      if (ARTIGO.test(w)) {
        const num = lerNumeroFalado(palavras, i + 1);
        if (num && !num.jaRomano) {
          const rotulo = (w === 'art' || w === 'arts') ? `${w}.` : (/s$/.test(w) ? 'artigos' : 'artigo');
          const escrito = ordinalMasc(num.valor) + pontuacaoFinal(palavras[num.fim - 1]);
          fora.push(rotulo + fim, escrito);
          if (palavras.slice(i, num.fim).join(' ') !== `${rotulo}${fim} ${escrito}`) {
            correcoes.push(`${palavras.slice(i, num.fim).join(' ')} → ${rotulo} ${escrito}`);
          }
          i = num.fim;
          continue;
        }
      }

      // ----- parágrafo: "§ 2º"; "parágrafo único" fica por escrito
      if (PARAGRAFO.test(w)) {
        if (soPalavra(palavras[i + 1] || '') === 'unico') {
          fora.push('parágrafo' + fim, palavras[i + 1]);
          i += 2;
          continue;
        }
        const num = lerNumeroFalado(palavras, i + 1);
        if (num && !num.jaRomano) {
          const escrito = ordinalMasc(num.valor) + pontuacaoFinal(palavras[num.fim - 1]);
          fora.push('§' + fim, escrito);
          correcoes.push(`${palavras.slice(i, num.fim).join(' ')} → § ${escrito}`);
          i = num.fim;
          continue;
        }
      }

      // ----- alínea: a letra em minúscula
      if (ALINEA.test(w)) {
        const letra = /^([A-Za-z])([^\p{L}\p{N}]*)$/u.exec(palavras[i + 1] || '');
        if (letra) {
          fora.push(p, letra[1].toLowerCase() + letra[2]);
          if (letra[1] !== letra[1].toLowerCase()) correcoes.push(`alínea ${letra[1]} → alínea ${letra[1].toLowerCase()}`);
          i += 2;
          continue;
        }
      }

      // ----- "letra a" → "a)" quando abre o item
      if (LETRA.test(w) && !ANTES_LETRA_COMUM.has(soPalavra(palavras[i - 1] || ''))) {
        const letra = /^([A-Za-z])([^\p{L}\p{N}]*)$/u.exec(palavras[i + 1] || '');
        if (letra) {
          fora.push(`${letra[1].toLowerCase()})`);
          correcoes.push(`${p} ${palavras[i + 1]} → ${letra[1].toLowerCase()})`);
          i += 2;
          continue;
        }
      }

      fora.push(p);
      i += 1;
    }
    return fora.join(' ');
  });
  return { texto: normalizarEspacos(blocos.join('\n\n')), correcoes };
}

// ------------------------------------------------------------------ 3) nomes de autores
const INDICE = new Map();   // nome sem acento → como se escreve
const CURTOS = new Map();
for (const nome of AUTORES) INDICE.set(chave(nome), nome);
for (const [errado, certo] of Object.entries(GRAFIAS)) INDICE.set(chave(errado), certo);
for (const nome of AUTORES_CURTOS) CURTOS.set(chave(nome), nome);
const MAX_NOME = 5;

/** Distância de edição entre duas palavras (quantas letras precisam mudar). */
export function distancia(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 3) return 99;
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) {
      nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    linha = nova;
  }
  return linha[b.length];
}

const maiuscula = (w) => /^[\p{Lu}]/u.test(String(w || '').replace(/^[^\p{L}]+/u, ''));

// Palavras que entram no meio de um nome: "José Afonso da Silva".
const LIGACAO = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'von', 'van', 'del', 'di', 'la', 'le']);
// Um nome nunca termina nestas palavrinhas: elas já são o começo da frase seguinte.
const NAO_TERMINA = new Set([...LIGACAO, 'a', 'o', 'as', 'os', 'que', 'em', 'no', 'na', 'ao',
  'com', 'por', 'para', 'se', 'nao', 'ja', 'ou', 'the', 'um', 'uma']);

/** Procura o nome na lista conhecida, perdoando erros pequenos de grafia. */
function acharNaLista(falado) {
  const k = chave(falado);
  if (!k) return null;
  if (INDICE.has(k)) return { nome: INDICE.get(k), exato: true };
  if (CURTOS.has(k)) return { nome: CURTOS.get(k), exato: true };
  if (k.length < 9 || !k.includes(' ')) return null;   // curto demais para adivinhar
  let melhor = null;
  for (const [alvo, nome] of INDICE) {
    if (Math.abs(alvo.length - k.length) > 3) continue;
    const d = distancia(k, alvo);
    const limite = Math.min(3, Math.max(1, Math.floor(alvo.length * 0.18)));
    if (d <= limite && (!melhor || d < melhor.d)) melhor = { nome, d };
  }
  return melhor ? { nome: melhor.nome, exato: false } : null;
}

// "segundo Fulano", "na lição de Fulano", "a classificação de Fulano"
// "para" saiu desta lista em 15/12/2026: é uma das palavras mais comuns do português e
// quase nunca anuncia um autor. Ela sozinha respondia pela maioria dos nomes inventados
// ("para AIDS", "para Qual"). As formas específicas, como "para o autor", continuam aqui.
const PISTAS = /\b(segundo|conforme|na\s+vis[ãa]o\s+de|na\s+li[çc][ãa]o\s+de|na\s+obra\s+de|na\s+doutrina\s+de|no\s+entender\s+de|classifica[çc][ãa]o\s+de|teoria\s+de|doutrina\s+de|obra\s+de|citad[oa]\s+por|segundo\s+o\s+autor|para\s+o\s+autor|ensina|leciona|explica|sustenta|defende|afirma|escreve|escreveu|lembra|adverte|anota)\s+$/i;

/**
 * Deixa os nomes de autores em negrito e conserta a grafia conhecida.
 * Devolve { texto, correcoes, autores }, em que cada autor é
 * { nome, comoLido, origem: 'lista' | 'frase', corrigido, conferir }.
 */
export function destacarAutores(texto) {
  const correcoes = [];
  const achados = new Map();
  const anotar = (dados) => {
    const atual = achados.get(dados.nome);
    if (!atual) achados.set(dados.nome, { ...dados, vezes: 1 });
    else achados.set(dados.nome, { ...atual, vezes: atual.vezes + 1, conferir: atual.conferir && dados.conferir });
  };

  const blocos = String(texto || '').split(/\n\s*\n/).map((bloco) => {
    const palavras = bloco.split(/\s+/).filter(Boolean);
    const fora = [];
    for (let i = 0; i < palavras.length;) {
      // já está marcado, ou é só um sinal: não mexe
      if (palavras[i].startsWith(MARCA) || !soPalavra(palavras[i])) {
        fora.push(palavras[i]);
        i += 1;
        continue;
      }
      let achou = null;
      for (let n = Math.min(MAX_NOME, palavras.length - i); n >= 1 && !achou; n--) {
        const trecho = palavras.slice(i, i + n);
        const ultima = trecho[n - 1];
        if (trecho.some((w) => !soPalavra(w) || w.includes(MARCA))) continue;
        if (NAO_TERMINA.has(soPalavra(ultima)) || soPalavra(ultima).length < 2) continue;
        const falado = trecho.join(' ').replace(/[^\p{L}\p{N}\s'’-]/gu, ' ');
        const r = acharNaLista(falado);
        if (!r) continue;
        if (!r.exato && !maiuscula(trecho[0])) continue;      // adivinhar só em nome próprio
        if (n === 1 && !maiuscula(trecho[0])) continue;
        achou = { ...r, trecho, n };
      }
      if (achou) {
        const comoLido = achou.trecho.join(' ').replace(/[^\p{L}\p{N}\s'’-]+$/u, '');
        const fimTrecho = pontuacaoFinal(achou.trecho[achou.n - 1]);
        fora.push(`${MARCA}${achou.nome}${MARCA}${fimTrecho}`);
        const corrigido = chave(comoLido) !== chave(achou.nome);
        if (corrigido) correcoes.push(`${comoLido} → ${achou.nome}`);
        anotar({ nome: achou.nome, comoLido, origem: 'lista', corrigido, conferir: false });
        i += achou.n;
        continue;
      }
      // não está na lista: só marcamos se a frase anuncia um autor ("segundo Fulano")
      const antes = fora.join(' ');
      if (maiuscula(palavras[i]) && PISTAS.test(`${antes} `)) {
        const nomes = [];
        let j = i;
        while (j < palavras.length && nomes.length < MAX_NOME) {
          const bruto = palavras[j];
          const w = soPalavra(bruto);
          if (maiuscula(bruto) && w.length > 1) nomes.push(bruto);
          else if (LIGACAO.has(w) && nomes.length && maiuscula(palavras[j + 1] || '')) nomes.push(bruto);
          else break;
          if (/[.,;:!?]$/.test(bruto)) {
            j += 1;
            break;
          }
          j += 1;
        }
        const limpos = nomes.map((x) => x.replace(/[^\p{L}\p{N}'’-]+$/u, ''));
        const primeiro = soPalavra(limpos[0] || '');
        const temNome = limpos.filter((x) => !LIGACAO.has(soPalavra(x))).length;
        // Uma palavra com letra maiúscula não basta: o ditado põe maiúscula em qualquer
        // lugar, e assim viravam autores palavras como "Qual" e "Lemos". Agora exigimos
        // duas palavras de nome, ou um nome de uma palavra só que esteja na lista interna
        // (Rousseau, Montesquieu, Kelsen…). Siglas em caixa alta ("AIDS") nunca passam.
        const sigla = limpos.some((x) => {
          const so = x.replace(/[^\p{L}]/gu, '');
          return so.length >= 2 && so === so.toUpperCase();
        });
        const curtoConhecido = CURTOS.has(chave(limpos[0] || ''));
        const bastante = temNome >= 2 || curtoConhecido;
        if (temNome >= 1 && bastante && !sigla
            && !NAO_AUTOR.has(primeiro) && !limpos.some((x) => NAO_AUTOR.has(soPalavra(x)))) {
          const nome = limpos.join(' ');
          const fimTrecho = pontuacaoFinal(nomes[nomes.length - 1]);
          fora.push(`${MARCA}${nome}${MARCA}${fimTrecho}`);
          anotar({ nome, comoLido: nome, origem: 'frase', corrigido: false, conferir: true });
          i = j;
          continue;
        }
      }
      fora.push(palavras[i]);
      i += 1;
    }
    return fora.join(' ');
  });

  return {
    texto: normalizarEspacos(blocos.join('\n\n')),
    correcoes,
    autores: [...achados.values()],
  };
}

/** Troca um nome de autor já marcado por outro (usado quando a pessoa aceita a sugestão). */
export function trocarAutor(texto, de, para) {
  const alvo = chave(de);
  return String(texto || '').replace(/\*\*([^*]+)\*\*/g, (tudo, dentro) => (chave(dentro) === alvo ? `${MARCA}${para}${MARCA}` : tudo));
}

// ------------------------------------------------------------------ tudo junto
/**
 * Arruma um texto ditado. `op` liga e desliga cada parte (ver PADRAO_DITADO).
 * `antes` é o que já foi lido, para continuar a contagem dos pontos (I, II, III…).
 * Devolve { texto, correcoes, autores }.
 */
export const arrumarDitado = (texto, op = PADRAO_DITADO, antes = '') => comMarcasProtegidas(texto, (t) => arrumar(t, op, antes));

function arrumar(texto, op, antes) {
  const cfg = { ...PADRAO_DITADO, ...(op || {}) };
  let t = String(texto || '');
  const correcoes = [];
  let autores = [];
  if (cfg.pontuacao) {
    const r = aplicarPontuacao(t);
    t = r.texto;
    correcoes.push(...r.correcoes);
  }
  if (cfg.pontos) {
    const r = destacarPontos(t, antes);
    t = r.texto;
    correcoes.push(...r.correcoes);
  }
  if (cfg.juridico) {
    const r = aplicarFormaJuridica(t);
    t = r.texto;
    correcoes.push(...r.correcoes);
  }
  if (cfg.autores) {
    const r = destacarAutores(t);
    t = r.texto;
    correcoes.push(...r.correcoes);
    autores = r.autores;
  }
  return { texto: t, correcoes, autores };
}
