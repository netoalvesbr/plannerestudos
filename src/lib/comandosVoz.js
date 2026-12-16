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
//  1. O gatilho é "errei" (ou "me enganei", "apaga isso", "risca isso"). Sem gatilho, nada
//     é apagado — palavra nenhuma do texto lido vira comando por acidente.
//  2. Depois do gatilho, se você disser uma referência ("o inciso onze", "o artigo quinto"),
//     apagamos do último lugar em que ela aparece até o fim. Se não disser, apagamos só o
//     último trecho ouvido.
//  3. O que vinha ANTES do gatilho, na mesma fala, é mantido: dá para errar no meio da
//     frase e emendar o comando sem perder o que estava certo.
//
// Nada é apagado em definitivo: quem chama guarda o estado anterior e a tela oferece
// desfazer. Um comando entendido errado custa um clique, não uma releitura.

import { emRomano, lerNumeroFalado } from './ditado.js';

const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Gatilhos: só com um deles a fala vira comando. */
const GATILHO = /\b(errei|me\s+enganei|enganei[- ]me|apag(?:a|ue)\s+isso|risc(?:a|ue)\s+isso|desconsider(?:a|e)\s+isso|corrig(?:e|ir|ja)\s+isso)\b/i;

/** Verbos que podem vir depois do gatilho, antes da referência. Nenhum é obrigatório. */
const VERBO = /^(?:,|\.|\s)*(?:por\s+favor\s+)?(?:reescrev(?:a|e|er)|refaz(?:er)?|refa[çc]a|apag(?:a|ue|ar)|risc(?:a|ue|ar)|corrig(?:e|ir|ja)|volt(?:a|e|ar)\s+(?:ao|para\s+o|no|pro))?\s*(?:o|a|os|as|do|da|no|na|at[ée]\s+o|at[ée]\s+a)?\s*/i;

/** Referências que a pessoa pode citar. A ordem importa: "parágrafo único" antes do número. */
const ROTULOS = [
  { fala: /^(inciso|incisos|inc)\b/i, tipo: 'inciso' },
  { fala: /^(artigo|artigos|art)\b/i, tipo: 'artigo' },
  { fala: /^(par[áa]grafo|par[áa]grafos)\b/i, tipo: 'paragrafo' },
  { fala: /^(al[íi]nea|al[íi]neas|letra)\b/i, tipo: 'alinea' },
];

const ULTIMA_FRASE = /^(?:,|\.|\s)*(?:a\s+)?[uú]ltima\s+frase\b/i;

/** Monta o que procurar no texto já escrito, a partir do que foi falado. */
function padraoDaReferencia(tipo, bruto) {
  if (tipo === 'alinea') {
    const letra = /^([a-zA-Z])\b/.exec(String(bruto || '').trim());
    if (!letra) return null;
    const l = letra[1].toLowerCase();
    return {
      regex: new RegExp(`(?:\\bal[íi]neas?\\s*${l}\\b|(?:^|\\s)${l}\\))`, 'gi'),
      descricao: `alínea ${l}`,
    };
  }
  const palavras = String(bruto || '').trim().split(/\s+/).filter(Boolean);
  const num = lerNumeroFalado(palavras, 0);
  if (!num) return null;
  const n = num.valor;
  if (tipo === 'inciso') {
    const romano = emRomano(n);
    if (!romano) return null;
    return {
      regex: new RegExp(`\\b(?:incs?\\.|incisos?)\\s*${romano}\\b`, 'gi'),
      descricao: `inciso ${romano}`,
    };
  }
  if (tipo === 'artigo') {
    return {
      regex: new RegExp(`\\b(?:arts?\\.|artigos?)\\s*${n}\\s*[ºo°]?`, 'gi'),
      descricao: `artigo ${n}º`,
    };
  }
  return {
    regex: new RegExp(`(?:§|par[áa]grafos?)\\s*${n}\\s*[ºo°]?`, 'gi'),
    descricao: `§ ${n}º`,
  };
}

/**
 * Procura um comando na fala. Devolve null quando não há.
 * { antes, tipo: 'referencia' | 'frase' | 'trecho', regex?, descricao }
 *  - `antes`: o que foi dito antes do gatilho e deve ser mantido.
 */
export function acharComando(falado) {
  const texto = String(falado || '');
  const m = GATILHO.exec(texto);
  if (!m) return null;

  const antes = texto.slice(0, m.index).trim();
  const depois = texto.slice(m.index + m[0].length);

  // O verbo sai primeiro ("apaga a última frase" → "última frase"), senão ele atrapalha
  // tanto a frase quanto a referência.
  const semVerbo = depois.replace(VERBO, '');
  if (ULTIMA_FRASE.test(semVerbo) || ULTIMA_FRASE.test(depois)) {
    return { antes, tipo: 'frase', descricao: 'a última frase' };
  }

  for (const { fala, tipo } of ROTULOS) {
    const r = fala.exec(semVerbo);
    if (!r) continue;
    const resto = semVerbo.slice(r[0].length).trim();
    const p = padraoDaReferencia(tipo, resto);
    if (p) return { antes, tipo: 'referencia', regex: p.regex, descricao: p.descricao };
  }
  return { antes, tipo: 'trecho', descricao: 'o último trecho' };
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

/**
 * Aplica o comando aos trechos. Devolve { trechos, apagado, descricao }.
 * `apagado` é o texto removido, para a tela mostrar o que saiu.
 */
export function aplicarComando(trechos, cmd) {
  const lista = Array.isArray(trechos) ? trechos : [];
  if (!lista.length) return { trechos: lista, apagado: '', descricao: cmd?.descricao || '' };

  if (cmd.tipo === 'trecho') {
    const apagado = lista[lista.length - 1]?.texto || '';
    return { trechos: lista.slice(0, -1), apagado, descricao: 'o último trecho' };
  }

  // Monta o texto inteiro guardando onde cada trecho começa, para saber onde cortar.
  const inicios = [];
  let corrido = '';
  for (const t of lista) {
    inicios.push(corrido.length);
    corrido += (corrido ? ' ' : '') + (t.texto || '');
  }

  let corte = -1;
  if (cmd.tipo === 'referencia') corte = ultimaOcorrencia(corrido, cmd.regex);
  else if (cmd.tipo === 'frase') {
    // Tira a pontuação do fim antes de procurar: o ponto final da própria frase que vai
    // sair não serve de marco. O marco é o ponto da frase anterior.
    const limpo = corrido.replace(/[\s.!?]+$/, '');
    const m = /[.!?][^.!?]*$/.exec(limpo);
    corte = m ? m.index + 1 : 0;
  }
  // Referência não encontrada: cai no comportamento seguro, que é apagar o último trecho.
  if (corte < 0) {
    const apagado = lista[lista.length - 1]?.texto || '';
    return {
      trechos: lista.slice(0, -1),
      apagado,
      descricao: `${cmd.descricao} (não achei essa referência; apaguei o último trecho)`,
    };
  }

  const apagado = corrido.slice(corte).trim();
  let qtd = 0;
  while (qtd < lista.length && inicios[qtd] < corte) qtd += 1;
  const novos = lista.slice(0, qtd);
  if (novos.length) {
    const ultimo = novos[novos.length - 1];
    const dentro = corte - inicios[novos.length - 1];
    const cortado = fecharMarcas((ultimo.texto || '').slice(0, dentro).replace(/\s+$/, ''));
    novos[novos.length - 1] = { ...ultimo, texto: cortado };
  }
  return { trechos: novos.filter((t) => (t.texto || '').trim()), apagado, descricao: cmd.descricao };
}
