// 🔢 Pontos enumerados na leitura: "número um", "primeiro", "letra A".
//
// Quem lê uma lista em voz alta anuncia cada ponto. Aqui o anúncio vira um marcador em
// negrito e sublinhado, no começo de um parágrafo próprio:
//   "número um a soberania"   → __**I**__ – a soberania
//   "primeiro a soberania"    → __**Primeiro**__, a soberania
//   "letra a soberania"       → __**a)**__ soberania
//
// O cuidado é não confundir com o texto comum: "o número um", "primeiro turno" e
// "segundo Kelsen" (que quer dizer "conforme Kelsen") ficam como estão.

import { deRomano, emRomano, lerNumeroFalado } from './ditado.js';
import { marcarTrecho, semMarcas } from './marcas.js';

const ROTULO = '(?:[IVXL]+|[a-z]\\)|(?:Primeir|Segund|Terceir|Quart|Quint|Sext|Sétim|Oitav|Non|Décim)o(?: \\p{L}+o)?)';
const MARCADO = new RegExp(`(?:__|\\uE002 ?)\\*\\*(${ROTULO})\\*\\*`, 'gu');
/** O parágrafo ou a frase começa por um ponto já marcado? */
const COMECA = new RegExp(`^(?:==)?__\\*\\*${ROTULO}\\*\\*__`, 'u');
const SO_O_PONTO = new RegExp(`^(?:==)?__\\*\\*${ROTULO}\\*\\*__[\\s,.–-]*$`, 'u');
const ANTES_DO_PONTO = new RegExp(`\\s+(?=(?:==)?__\\*\\*${ROTULO}\\*\\*__)`, 'u');
export const comecaPorPonto = (t) => COMECA.test(String(t || '').trim());
export const soOPonto = (t) => SO_O_PONTO.test(String(t || '').trim());
export const separarPontos = (frase) => String(frase || '').split(ANTES_DO_PONTO);

const MAX_PONTOS = 50;
const ORDINAIS = ['', 'Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto', 'Sexto', 'Sétimo', 'Oitavo', 'Nono', 'Décimo'];
const LETRAS_FALADAS = { bê: 'b', cê: 'c', dê: 'd', efe: 'f', gê: 'g', agá: 'h' };

const simples = (w) => String(w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const sinalFinal = (w) => /[^\p{L}\p{N}*_)]+$/u.exec(String(w || ''))?.[0] || '';

// Antes destas, "número um" e "letra a" fazem parte da frase: "o número um", "lei número 8".
const ANTES_COMUM = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'do', 'da', 'de', 'dos', 'das', 'no', 'na', 'ao', 'em',
  'com', 'sem', 'por', 'pelo', 'pela', 'para', 'este', 'esse', 'aquele', 'esta', 'essa', 'seu', 'sua', 'cada', 'e', 'ou',
  'lei', 'leis', 'sumula', 'sumulas', 'artigo', 'art', 'inciso', 'paragrafo', 'alinea', 'processo', 'anexo', 'tema', 'adi',
  'adpf', 'adc', 'decreto', 'questao', 'item', 'topico', 'subtopico', 'quadro', 'tabela', 'figura', 'pagina', 'emenda',
  'resolucao', 'portaria', 'edital', 'capitulo', 'secao', 'titulo', 'parte', 'vara', 'turma', 'complementar',
  'constitucional', 'vinculante', 'medida', 'provisoria', 'recurso', 'informativo', 'enunciado', 'nota', 'casa']);
const NAO_SEGUE_NUMERO = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'ou']);
// Depois de "primeiro", só estas (ou uma pausa) indicam uma lista: "primeiro turno" não é.
const SEGUE_ORDINAL = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'que', 'é']);
const REFERENCIA_LEGAL = new Set(['artigo', 'art', 'inciso', 'inc', 'paragrafo', '§']);

/** O último ponto de cada tipo já marcado no texto: diz qual é o próximo da lista. */
function ultimosPontos(texto) {
  const ult = { numero: 0, ordinal: 0, letra: 0 };
  for (const m of String(texto || '').matchAll(MARCADO)) contar(ult, m[1]);
  return ult;
}
function contar(ult, rotulo) {
  if (/^[a-z]\)/.test(rotulo)) ult.letra = rotulo.charCodeAt(0) - 96;
  else if (/^[IVXL]+$/.test(rotulo)) ult.numero = deRomano(rotulo) || 0;
  else ult.ordinal = lerNumeroFalado(rotulo.split(' '), 0)?.valor || 0;
}

/**
 * Marca os pontos anunciados em voz alta. `antes` é o que já foi lido, para saber em que
 * ponto a lista estava. Devolve { texto, correcoes }.
 */
export function destacarPontos(texto, antes = '') {
  const correcoes = [];
  const ult = ultimosPontos(antes);
  const blocos = String(texto || '').split(/\n\s*\n/).map((bloco, nb) => {
    const ps = bloco.split(/\s+/).filter(Boolean);
    const fora = [];
    for (let i = 0; i < ps.length;) {
      const jaMarcado = /^(?:__)?\*\*(.+?)\*\*/.exec(ps[i]);
      if (jaMarcado && new RegExp(`^${ROTULO}$`, 'u').test(jaMarcado[1])) contar(ult, jaMarcado[1]);

      const anterior = i ? ps[i - 1] : (nb ? '' : antes.trim().split(/\s+/).pop() || '');
      const abre = !i || /[.!?:;…]$/.test(anterior);
      const r = lerPonto(ps, i, { abre, anterior: simples(anterior), virgula: /,$/.test(anterior), ult });
      if (!r) {
        fora.push(ps[i]);
        i += 1;
        continue;
      }
      fora.push(r.escrito);
      correcoes.push(`${ps.slice(i, r.fim).join(' ')} → ${semMarcas(r.escrito)}`);
      i = r.fim;
    }
    return fora.join(' ');
  });
  return { texto: blocos.join('\n\n'), correcoes };
}

function lerPonto(ps, i, { abre, anterior, virgula, ult }) {
  const w = simples(ps[i]);
  const emSeguida = (n, tipo) => n === 1 || n === ult[tipo] + 1;

  if (w === 'numero') {
    const cru = ps[i + 1] || '';
    const num = lerNumeroFalado(ps, i + 1);
    if (!num || num.ordinal || num.valor < 1 || num.valor > MAX_PONTOS) return null;
    if (/\d/.test(cru) && !/^\d{1,2}[^\d]*$/.test(cru)) return null;      // "1.5", "8.112"
    if (num.jaRomano && !/^[IVXL]+[^\p{L}\p{N}]*$/u.test(cru)) return null;
    if (!virgula && ANTES_COMUM.has(anterior) && !(abre && i)) return null;
    if (!abre && !emSeguida(num.valor, 'numero')) return null;
    const prox = ps[num.fim] || '';
    const sinal = sinalFinal(ps[num.fim - 1]);
    if (!sinal && (/^\d/.test(prox) || NAO_SEGUE_NUMERO.has(prox.toLowerCase()))) return null;
    ult.numero = num.valor;
    return { escrito: `__**${emRomano(num.valor)}**__ –`, fim: num.fim };
  }

  if (w === 'letra') {
    const cru = (ps[i + 1] || '').replace(/[^\p{L}]+$/u, '').toLowerCase();
    const letra = /^[a-z]$/.test(cru) ? cru : LETRAS_FALADAS[cru];
    if (!letra || (ANTES_COMUM.has(anterior) && !virgula && !(abre && i))) return null;
    const n = letra.charCodeAt(0) - 96;
    // "artigo 5º, inciso III, letra a" é referência, não é um ponto da lista
    const perto = abre ? [] : ps.slice(Math.max(0, i - 5), i).map(simples);
    if (perto.some((x) => REFERENCIA_LEGAL.has(x)) || ps.slice(Math.max(0, i - 5), i).includes('§')) return null;
    if (!abre && !emSeguida(n, 'letra')) return null;
    ult.letra = n;
    return { escrito: `__**${letra})**__`, fim: i + 2 };
  }

  const num = lerNumeroFalado(ps, i);
  if (!num?.ordinal || !/o$/.test(w) || num.valor > 19) return null;
  const sinal = sinalFinal(ps[num.fim - 1]);
  const prox = (ps[num.fim] || '').toLowerCase();
  const parou = Boolean(sinal) || !prox;
  if (!emSeguida(num.valor, 'ordinal') || !(abre || (virgula && sinal))) return null;
  // "segundo a doutrina" é "conforme a doutrina": sem pausa nem vírgula, fica como está
  if (!parou && (num.valor === 2 || !SEGUE_ORDINAL.has(prox))) return null;
  ult.ordinal = num.valor;
  const nome = num.valor <= 10 ? ORDINAIS[num.valor] : `Décimo ${ORDINAIS[num.valor - 10].toLowerCase()}`;
  return { escrito: `__**${nome}**__${/^[:;–—-]/.test(sinal) ? sinal : ','}`, fim: num.fim };
}

/**
 * Marca à mão, no editor, o trecho selecionado como ponto. "número um" vira "I".
 * Clicar de novo desmarca. Devolve { texto, ini, fim, marcou } ou null.
 */
export function marcarPonto(texto, ini, fim) {
  const trecho = texto.slice(ini, fim);
  const espaco = /^\s*/.exec(trecho)[0].length;
  const ps = semMarcas(trecho).trim().split(/\s+/);
  const num = simples(ps[0]) === 'numero' ? lerNumeroFalado(ps, 1) : null;
  const romano = num && num.fim === ps.length ? emRomano(num.valor) : null;
  if (romano) {
    const escrito = `__**${romano}**__ –`;
    const a = ini + espaco;
    const resto = texto.slice(ini + trecho.trimEnd().length).replace(/^\s*[,.:;–-]+/, '');
    return { texto: texto.slice(0, a) + escrito + resto, ini: a, fim: a + escrito.length, marcou: true };
  }
  const negrito = marcarTrecho(texto, ini, fim, 'autor');
  const sublinhado = marcarTrecho(texto, ini, fim, 'sublinhado');
  if (!negrito || !sublinhado) return null;
  // só um dos dois já estava: completa o que falta
  if (!negrito.marcou && sublinhado.marcou) return sublinhado;
  if (negrito.marcou && !sublinhado.marcou) return negrito;
  return marcarTrecho(negrito.texto, negrito.ini, negrito.fim, 'sublinhado');
}
