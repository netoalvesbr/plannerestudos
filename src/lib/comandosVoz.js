// 🗣️ Comandos de voz para corrigir o que acabou de ser lido, sem parar a leitura.
//
// O problema que isto resolve: você lê um inciso trocando a ordem das palavras, percebe na
// hora, mas o texto já ficou escrito errado. Antes era preciso parar, ir na revisão e
// arrumar com o teclado — o que quebra o ritmo da leitura.
//
// Agora você fala. "Errei, reescreva o inciso onze" apaga do "inciso XI" em diante e
// devolve o microfone para você ler de novo a partir dali.
//
// Como funciona o reconhecimento:
//  1. O gatilho é "errei" (ou "me enganei", "me confundi", "li errado", "apaga isso", "apaga
//     a última palavra"). O que vem em volta dele — "ah", "opa", "perdão" — é descartado.
//  2. Depois do gatilho, se você disser uma referência ("o inciso onze", "o artigo quinto"),
//     apagamos do último lugar em que ela aparece até o fim. Se não disser, apagamos só o
//     fim do último trecho ouvido.
//  3. O que vinha ANTES do gatilho, na mesma fala, é mantido, e o que vem DEPOIS é a
//     releitura: procuramos no texto onde ela recomeça e emendamos exatamente ali.
//  4. "Perdão" e "desculpa" também são palavras da matéria ("perdão judicial"). Sozinhas numa
//     fala, valem como "errei". No meio da leitura, só quando há sinal claro de troca:
//     "século 17, 18, perdão" vira "século 18".
//
// Nada é apagado em definitivo: quem chama guarda o estado anterior e a tela oferece
// desfazer. Um comando entendido errado custa um clique, não uma releitura.

import { deRomano, distancia, emRomano, lerNumeroFalado } from './ditado.js';

// \b não entende letra acentuada em JavaScript; estas bordas entendem.
const INI = '(?<![\\p{L}\\p{N}])';
const FIM = '(?![\\p{L}\\p{N}])';
const re = (corpo) => new RegExp(corpo, 'iu');

/** Gatilhos fortes: ninguém lê isto num livro de Direito, então a fala vira comando. */
const GATILHO = re(`${INI}(?:errei|me\\s+(?:enganei|confundi|atrapalhei)|enganei[- ]me|(?:li|falei)\\s+errado|(?:apag(?:a|ue)|risc(?:a|ue)|desconsider(?:a|e)|corrig(?:e|ir|ja))\\s+isso|apag(?:a|ue|ar)(?=\\s+(?:[oa]s?\\s+)?(?:[\\p{L}\\p{N}]+\\s+)?[uú]ltim[oa]s?\\s))${FIM}`);

/** Pedido de desculpa: sozinho é comando; no meio da leitura, só com sinal de troca. */
const DESCULPA = '(?:perd[ãa]o|(?:me\\s+)?desculp(?:a|e|em)|me\\s+perdoe|foi\\s+mal)';
const SO_DESCULPA = re(`^(?:[\\s,.!]|(?:ah|ai|eh|opa|ops|n[ãa]o|nossa)${FIM})*${DESCULPA}(?:[\\s,.!]|${INI}${DESCULPA}${FIM})*$`);
const DESCULPA_NO_MEIO = new RegExp(`${INI}${DESCULPA}${FIM}`, 'giu');
// "o perdão", "pelo perdão", "graça e perdão": aí é o assunto da frase
const ANTES_ASSUNTO = /(?:^|\s)(?:o|os|do|dos|ao|aos|um|no|pelo|de|e|ou|com|sem|por|para|sobre|como|seu|este|esse|tal|qualquer|cada)\s*$/iu;
const DEPOIS_ASSUNTO = /^[\s,]*(?:judicia(?:l|is)|t[áa]cito|expresso|aceito|concedido|do\s+ofendido|d[ao]\s+(?:pena|d[íi]vida|querelante)|presidencial|constitucional)(?![\p{L}])/iu;

/** Muleta logo antes do gatilho: "ah, errei", "o que que eu errei". */
const MULETA_ANTES = re(`(?:^|[\\s,.!])(?:(?:o\\s+)?que(?:\\s+que)?\\s+eu|ah|ai|eh|opa|ops|eita|puts|nossa|n[ãa]o|eu|a[íi]|calma|espera|pera[íi]?|${DESCULPA})[\\s,.!]*$`);
/** E logo depois: "errei, perdão", "errei aqui, vou ler de novo". "Não" e "é" ficam: são texto. */
const MULETA_DEPOIS = re(`^[\\s,.!]*(?:${DESCULPA}|errei|aqui|a[íi]|ah|opa|ops|de\\s+novo|novamente|repetindo|corrigindo|voltando|(?:vou|deixa\\s+eu)\\s+(?:ler|repetir|voltar|corrigir)(?:\\s+(?:de\\s+novo|novamente))?)${FIM}[\\s,.!]*`);

const tirarMuletas = (texto, regex) => {
  let t = texto.trim();
  for (let antes = null; antes !== t;) {
    antes = t;
    t = t.replace(regex, '').trim();
  }
  return t;
};

/** Verbo que pode vir depois do gatilho, antes do que se quer apagar. Não é obrigatório. */
const VERBO = re(`^[\\s,.]*(?:por\\s+favor\\s+)?(?:reescrev(?:a|e|er)|refaz(?:er)?|refa[çc]a|apag(?:a|ue|ar)|risc(?:a|ue|ar)|corrig(?:e|ir|ja)|volt(?:a|e|ar))${FIM}\\s*`);
const ARTIGO = /^(?:para\s+)?(?:o|a|os|as|do|da|no|na|ao|pro|at[ée]\s+[oa])\s+/iu;

/** Referências que a pessoa pode citar. A ordem importa: "parágrafo único" antes do número. */
const ROTULOS = [
  { fala: /^(inciso|incisos|inc)\b/i, tipo: 'inciso' },
  { fala: /^(artigo|artigos|art)\b/i, tipo: 'artigo' },
  { fala: /^(par[áa]grafo|par[áa]grafos)\b/i, tipo: 'paragrafo' },
  { fala: /^(al[íi]nea|al[íi]neas|letra)\b/i, tipo: 'alinea' },
];

/** "a última palavra", "as últimas três palavras", "as duas últimas palavras", "o último trecho" */
const ULTIMOS = re(`^(?:([\\p{L}\\p{N}]+)\\s+)?[uú]ltim[oa]s?\\s+(?:([\\p{L}\\p{N}]+)\\s+)?(palavras?|frases?|trechos?|partes?)${FIM}`);
/** "errei a palavra violável": apaga dela em diante. */
const PALAVRA = re(`^palavra\\s+([\\p{L}\\p{N}-]+)[\\s.,!]*$`);
const SO_ISSO = re(`^(?:tudo\\s+)?isso${FIM}`);

/** Monta o que procurar no texto já escrito, a partir do que foi falado. */
function padraoDaReferencia(tipo, bruto) {
  if (tipo === 'alinea') {
    const letra = /^([a-zA-Z])\b/.exec(String(bruto || '').trim());
    if (!letra) return null;
    const l = letra[1].toLowerCase();
    return {
      regex: new RegExp(`(?:\\bal[íi]neas?\\s*${l}\\b|(?:^|\\s)(?:__\\*\\*)?${l}\\))`, 'gi'),
      descricao: `alínea ${l}`,
      resto: String(bruto).trim().slice(1),
    };
  }
  const palavras = String(bruto || '').trim().split(/\s+/).filter(Boolean);
  const num = lerNumeroFalado(palavras, 0);
  if (!num) return null;
  const n = num.valor;
  const resto = palavras.slice(num.fim).join(' ');
  if (tipo === 'inciso') {
    const romano = emRomano(n);
    if (!romano) return null;
    return {
      regex: new RegExp(`\\b(?:incs?\\.|incisos?)\\s*${romano}\\b`, 'gi'),
      descricao: `inciso ${romano}`,
      resto,
    };
  }
  if (tipo === 'artigo') {
    return {
      regex: new RegExp(`\\b(?:arts?\\.|artigos?)\\s*${n}\\s*[ºo°]?`, 'gi'),
      descricao: `artigo ${n}º`,
      resto,
    };
  }
  return {
    regex: new RegExp(`(?:§|par[áa]grafos?)\\s*${n}\\s*[ºo°]?`, 'gi'),
    descricao: `§ ${n}º`,
    resto,
  };
}

// ------------------------------------------------------------------ onde a releitura começa
const simples = (w) => String(w || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const NAO_NUMERO = new Set(['um', 'uma', 'segundo']); // artigo e "segundo Fulano"

/** Número de uma palavra: "17", "dezessete", "5º" ou "LVII" (romano só em maiúsculas). */
function numeroDe(palavra) {
  const w = String(palavra || '').replace(/[^\p{L}\p{N}]/gu, '');
  if (/^[IVXLCDM]+$/.test(w)) return emRomano(deRomano(w)) === w ? deRomano(w) : null;
  const s = simples(w).replace(/^(\d+)[oa]$/, '$1');
  if (!s || NAO_NUMERO.has(s)) return null;
  const n = lerNumeroFalado([s], 0);
  return n && !n.jaRomano ? n.valor : null;
}

/** Palavras do texto com a posição de cada uma. */
function palavrasDo(texto) {
  return [...String(texto || '').matchAll(/\S+/g)]
    .map((m) => ({ bruto: m[0], pos: m.index, chave: String(numeroDe(m[0]) ?? simples(m[0])) }))
    .filter((p) => p.chave);
}
const ehNumero = (p) => /^\d+$/.test(p.chave);
const parecidas = (a, b) => a.chave !== b.chave && !ehNumero(a) && !ehNumero(b)
  && Math.min(a.chave.length, b.chave.length) >= 5 && distancia(a.chave, b.chave) <= 2;

const JANELA = 40;       // até onde a releitura pode voltar, em palavras
const JANELA_CURTA = 6;  // para trocar uma palavra só, ela tem de estar logo ali

/**
 * Posição de `texto` em que a releitura recomeça, ou -1. Procura as primeiras palavras da
 * releitura no fim do texto; se não achar, aceita a troca de um número por outro ou de uma
 * palavra por outra parecida ("violável" → "inviolável").
 * `perto`: a partir desta posição bastam duas palavras iguais; antes dela, exige três.
 */
export function pontoDaReleitura(texto, releitura, { perto = 0, soClaro = false } = {}) {
  const t = palavrasDo(texto).slice(-JANELA);
  const r = palavrasDo(releitura);
  if (!t.length || !r.length) return -1;
  for (let k = Math.min(4, r.length); k >= 2; k--) {
    if (!r.slice(0, k).some((p) => p.chave.length >= 4)) continue;
    for (let i = t.length - k; i >= 0; i--) {
      if (k < 3 && t[i].pos < perto) break;
      if (r.slice(0, k).every((p, j) => p.chave === t[i + j].chave)) return t[i].pos;
    }
  }
  for (let i = t.length - 1; i >= Math.max(0, t.length - JANELA_CURTA); i--) {
    if (t[i].pos < perto) break;
    if (ehNumero(r[0]) ? ehNumero(t[i]) : parecidas(r[0], t[i])) return t[i].pos;
    if (!soClaro && r[0].chave.length >= 5 && r[0].chave === t[i].chave) return t[i].pos;
  }
  return -1;
}

/** "século 17 18" + "perdão": a pessoa já disse o certo por último. Tira o primeiro. */
function trocaJaDita(antes) {
  const p = palavrasDo(antes);
  for (let k = 1; k <= 4 && p.length >= 2 * k; k++) {
    const a = p.slice(-2 * k, -k);
    const b = p.slice(-k);
    const troca = k === 1
      ? (ehNumero(a[0]) && ehNumero(b[0]) && a[0].chave !== b[0].chave) || parecidas(a[0], b[0])
      : a[0].chave === b[0].chave && a[0].chave.length >= 4 && a.some((x, i) => x.chave !== b[i].chave);
    if (troca) return antes.slice(0, a[0].pos) + antes.slice(b[0].pos);
  }
  return null;
}

/** "Perdão" no meio da leitura. Só vira correção quando dá para ver o que foi trocado. */
function acharDesculpaNoMeio(texto, contexto) {
  for (const m of texto.matchAll(DESCULPA_NO_MEIO)) {
    const antes = texto.slice(0, m.index).trim();
    const depois = texto.slice(m.index + m[0].length).replace(/^[\s,.!]+/, '');
    if (ANTES_ASSUNTO.test(antes) || DEPOIS_ASSUNTO.test(depois)) continue;
    const dita = trocaJaDita(antes);
    if (dita) {
      return { tipo: 'troca', antes: '', texto: [dita, depois].filter(Boolean).join(' '), descricao: 'a palavra trocada' };
    }
    if (!depois) continue;
    const corte = pontoDaReleitura(antes || contexto, depois, { soClaro: true });
    if (corte < 0) continue;
    if (antes) {
      return { tipo: 'troca', antes: '', texto: `${antes.slice(0, corte)}${depois}`, descricao: 'a palavra trocada' };
    }
    return { tipo: 'trecho', antes: '', releitura: depois, descricao: 'o último trecho' };
  }
  return null;
}

/**
 * Procura um comando na fala. Devolve null quando não há.
 * { antes, releitura, tipo: 'referencia' | 'frase' | 'trecho' | 'palavras' | 'troca', regex?, descricao }
 *  - `antes`: o que foi dito antes do gatilho e deve ser mantido.
 *  - `releitura`: o que foi dito depois dele e entra no lugar do que saiu.
 *  - 'troca' já traz em `texto` a fala inteira corrigida.
 * `contexto` é o texto já escrito, usado só para confirmar um "perdão" no meio da leitura.
 */
export function acharComando(falado, contexto = '') {
  const texto = String(falado || '');
  if (SO_DESCULPA.test(texto)) return { antes: '', releitura: '', tipo: 'trecho', descricao: 'o último trecho' };
  const m = GATILHO.exec(texto);
  if (!m) return acharDesculpaNoMeio(texto, contexto);

  const antes = tirarMuletas(texto.slice(0, m.index), MULETA_ANTES);
  const depois = tirarMuletas(texto.slice(m.index + m[0].length), MULETA_DEPOIS);
  const semVerbo = depois.replace(VERBO, '');
  const temVerbo = semVerbo !== depois;
  const alvo = semVerbo.replace(ARTIGO, '');
  const limpar = (t) => tirarMuletas(t.replace(/^[\s,.!]+/, ''), MULETA_DEPOIS);

  const u = ULTIMOS.exec(alvo);
  if (u) {
    const releitura = limpar(alvo.slice(u[0].length));
    if (/^frase/i.test(u[3])) return { antes, releitura, tipo: 'frase', descricao: 'a última frase' };
    if (/^palavra/i.test(u[3])) {
      const dito = [u[1], u[2]].map((w) => w && lerNumeroFalado([w], 0)?.valor).find(Boolean);
      const n = Math.min(30, dito || 1);
      return { antes, releitura, tipo: 'palavras', n, descricao: n === 1 ? 'a última palavra' : `as últimas ${n} palavras` };
    }
    return { antes, releitura, tipo: 'trecho', descricao: 'o último trecho' };
  }

  const pal = PALAVRA.exec(alvo);
  if (pal) {
    const p = pal[1].replace(/[-]/g, '\\-');
    return { antes, releitura: '', tipo: 'referencia', regex: new RegExp(`${INI}${p}${FIM}`, 'giu'), descricao: `“${pal[1]}”` };
  }

  for (const { fala, tipo } of ROTULOS) {
    const r = fala.exec(alvo);
    if (!r) continue;
    const p = padraoDaReferencia(tipo, alvo.slice(r[0].length).trim());
    if (!p) continue;
    const resto = limpar(p.resto);
    // "errei, inciso onze trânsito e transporte": já é a releitura, com a referência junto
    const releitura = !resto || fala.test(resto) ? resto : alvo;
    return { antes, releitura, tipo: 'referencia', regex: p.regex, descricao: p.descricao };
  }
  const releitura = limpar(temVerbo ? semVerbo.replace(SO_ISSO, '') : depois);
  return { antes, releitura, tipo: 'trecho', descricao: 'o último trecho' };
}

/**
 * O navegador às vezes ouve "é rei" onde foi dito "errei", mas acerta no segundo palpite.
 * Numa fala curta, um palpite que seja só o comando vale como comando.
 */
export function comandoNosPalpites(falado, alternativas = []) {
  if (String(falado || '').trim().split(/\s+/).length > 4) return null;
  for (const alt of alternativas) {
    const c = GATILHO.test(alt) ? acharComando(alt) : null;
    if (c && !c.antes && !c.releitura) return c;
  }
  return null;
}

/** Último lugar em que o padrão aparece no texto. -1 quando não aparece. */
function ultimaOcorrencia(texto, regex) {
  let pos = -1;
  let m;
  regex.lastIndex = 0;
  while ((m = regex.exec(texto)) !== null) {
    pos = m.index;
    if (m.index === regex.lastIndex) regex.lastIndex += 1;
  }
  return pos;
}

/** Fecha um negrito que tenha ficado pela metade depois do corte. */
const fecharMarcas = (t) => ((t.match(/\*\*/g) || []).length % 2 ? t.replace(/\*\*(?!.*\*\*)/s, '') : t);

/** Junta os trechos guardando onde cada um começa, para saber onde cortar. */
function juntar(lista) {
  const inicios = [];
  let corrido = '';
  for (const t of lista) {
    if (corrido) corrido += ' ';
    inicios.push(corrido.length);
    corrido += t.texto || '';
  }
  return { inicios, corrido };
}

/** Texto dos trechos, na mesma contagem de posições que `cortarEm` usa. */
export const corridoDe = (trechos) => juntar(trechos).corrido;

/** Tira tudo da posição `corte` em diante. */
export function cortarEm(lista, corte) {
  const { inicios } = juntar(lista);
  let qtd = 0;
  while (qtd < lista.length && inicios[qtd] < corte) qtd += 1;
  const novos = lista.slice(0, qtd);
  if (novos.length) {
    const ultimo = novos[novos.length - 1];
    const cortado = fecharMarcas((ultimo.texto || '').slice(0, corte - inicios[qtd - 1]).replace(/\s+$/, ''));
    novos[novos.length - 1] = { ...ultimo, texto: cortado };
  }
  return novos.filter((t) => (t.texto || '').trim());
}

const MAX_APAGAR = 12; // palavras: quem lê sem respirar gera trechos enormes, e apagar tudo seria demais

/** Onde começa o "último trecho": a última frase dele, limitada a MAX_APAGAR palavras. */
function inicioDoUltimoTrecho({ inicios, corrido }) {
  let corte = inicios[inicios.length - 1];
  const trecho = corrido.slice(corte);
  for (const m of trecho.matchAll(/(\S+)[.!?…]\s+(?=\p{Lu})/gu)) {
    if (!/^(?:arts?|incs?|p|p[áa]gs?|n|dr|dra|sr|sra|prof|min|des)$/i.test(m[1])) corte = inicios[inicios.length - 1] + m.index + m[0].length;
  }
  const ps = palavrasDo(corrido).filter((p) => p.pos >= corte);
  return ps.length > MAX_APAGAR ? ps[ps.length - MAX_APAGAR].pos : corte;
}

/**
 * Aplica o comando aos trechos. Devolve { trechos, apagado, descricao }.
 * `apagado` é o texto removido, para a tela mostrar o que saiu.
 */
export function aplicarComando(trechos, cmd) {
  const lista = Array.isArray(trechos) ? trechos : [];
  if (!lista.length) return { trechos: lista, apagado: '', descricao: cmd?.descricao || '' };

  const junto = juntar(lista);
  const { corrido } = junto;
  const ultimo = inicioDoUltimoTrecho(junto);
  let corte = -1;
  let { descricao } = cmd;

  if (cmd.tipo === 'referencia') corte = ultimaOcorrencia(corrido, cmd.regex);
  else if (cmd.tipo === 'palavras') {
    const ps = palavrasDo(corrido);
    corte = ps.length > cmd.n ? ps[ps.length - cmd.n].pos : 0;
  } else if (cmd.tipo === 'frase') {
    // Tira a pontuação do fim antes de procurar: o ponto final da própria frase que vai
    // sair não serve de marco. O marco é o ponto da frase anterior.
    const limpo = corrido.replace(/[\s.!?]+$/, '');
    const m = /[.!?][^.!?]*$/.exec(limpo);
    corte = m ? m.index + 1 : 0;
  } else {
    if (cmd.releitura) corte = pontoDaReleitura(corrido, cmd.releitura, { perto: ultimo });
    if (corte < 0) corte = ultimo;
  }
  // Referência não encontrada: cai no comportamento seguro, que é apagar o último trecho.
  if (corte < 0) {
    corte = ultimo;
    descricao = `${cmd.descricao} (não achei essa referência; apaguei o último trecho)`;
  }
  return { trechos: cortarEm(lista, corte), apagado: corrido.slice(corte).trim(), descricao };
}

/**
 * Depois de um "errei" sozinho, a fala seguinte é a releitura. Se ela recomeça num ponto
 * conhecido do texto de antes, o corte passa a ser exatamente ali: nem falta nem sobra.
 * Devolve null quando não dá para saber.
 */
export function reencaixar(antes, releitura) {
  const junto = juntar(antes);
  if (!antes.length) return null;
  const corte = pontoDaReleitura(junto.corrido, releitura, { perto: inicioDoUltimoTrecho(junto) });
  if (corte < 0) return null;
  return { trechos: cortarEm(antes, corte), apagado: junto.corrido.slice(corte).trim() };
}
