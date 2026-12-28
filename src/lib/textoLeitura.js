// Arrumação do texto transcrito na leitura em voz alta: parágrafos e palavras repetidas.
// Nada aqui inventa conteúdo: só junta, separa e tira repetições óbvias da transcrição.

import { distancia } from './ditado.js';
import { comecaPorPonto, separarPontos, soOPonto } from './pontos.js';
import { comMarcasProtegidas, repartirMarcas } from './marcas.js';

const FRASES = /[^.!?…]+(?:[.!?…]+(?:["”’)]|==|__|\*\*)*|$)/g;
const MAX_PARAGRAFO = 650;      // caracteres: passou disso, começa outro parágrafo
const MAX_FRASES = 5;
const MAX_NOME_SEPARADO = 10;  // palavras: até aqui, a frase depois de um "Tópico 4.1" é o nome dele
const PAUSA_PARAGRAFO = 4000;   // ms: uma parada maior na leitura costuma ser troca de parágrafo

const limpo = (t) => String(t || '').replace(/[ \t]+/g, ' ').trim();

/** Separa um texto corrido em frases. */
// pontos que não terminam frase: "7.1", "art. 5º", "inc. II", "p. 15"
const PONTO_FALSO = '\u2024';
const ABREVIACOES = /\b(arts?|incs?|al|par|p|p[áa]gs?|fls?|n|cf|ex|sr|sra|dr|dra|prof|profa|min|des|v|vol|ed|obs)\.(?=\s*\S)/gi;
export function frasesDe(texto) {
  const protegido = limpo(texto)
    .replace(/(\d)\.(?=\d)/g, `$1${PONTO_FALSO}`)
    .replace(ABREVIACOES, `$1${PONTO_FALSO}`);
  return (protegido.match(FRASES) || []).map((f) => f.trim().replaceAll(PONTO_FALSO, '.')).filter(Boolean);
}

/** Agrupa frases em parágrafos de tamanho razoável. */
function agrupar(frases) {
  const pars = [];
  let atual = [];
  let tam = 0;
  // cada ponto da lista (I, II, a), Primeiro) começa um parágrafo
  for (const f of frases.flatMap(separarPontos)) {
    const topico = lerTopico(f);
    if (topico) {
      if (atual.length) pars.push(atual.join(' '));
      pars.push(textoDoTopico(topico));
      // o que vinha depois do título na mesma frase começa o parágrafo seguinte
      atual = topico.resto ? [topico.resto] : [];
      tam = topico.resto ? topico.resto.length + 1 : 0;
      continue;
    }
    if (atual.length && (comecaPorPonto(f) || atual.length >= MAX_FRASES || tam + f.length > MAX_PARAGRAFO)) {
      pars.push(atual.join(' '));
      atual = [];
      tam = 0;
    }
    atual.push(f);
    tam += f.length + 1;
  }
  if (atual.length) pars.push(atual.join(' '));
  return repartirMarcas(pars);
}

/**
 * "Tópico 4.1", uma pausa para respirar, "interpretação conforme a Constituição": a pausa
 * fazia o nome cair no parágrafo de baixo. Se depois de um tópico sem nome vem uma frase
 * curta, ela é o nome. Frase comprida já é o texto, e fica onde está.
 */
function juntarNomes(pars) {
  const fora = [];
  for (let i = 0; i < pars.length; i++) {
    const top = lerTopico(pars[i]);
    const prox = pars[i + 1];
    if (!top || !top.rotulo || top.titulo || !prox || lerTopico(prox)) {
      fora.push(pars[i]);
      continue;
    }
    const [nome, ...resto] = frasesDe(prox);
    if (!nome || comecaPorPonto(nome) || nome.split(/\s+/).length > MAX_NOME_SEPARADO) {
      fora.push(pars[i]);
      continue;
    }
    const titulo = nome.replace(/[\s.!?…,;:]+$/, '');
    fora.push(textoDoTopico({ rotulo: pars[i].startsWith('#') ? `# ${top.rotulo}` : top.rotulo, titulo: titulo.charAt(0).toUpperCase() + titulo.slice(1) }));
    if (resto.length) fora.push(resto.join(' '));
    i += 1;
  }
  return fora;
}

/** "Número um", uma pausa longa, "a soberania": o anúncio e o texto ficam no mesmo parágrafo. */
function juntarPontos(pars) {
  const fora = [];
  for (const p of pars) {
    const ant = fora[fora.length - 1];
    if (ant && soOPonto(ant) && !comecaPorPonto(p) && !lerTopico(p)) fora[fora.length - 1] = `${ant} ${p}`;
    else fora.push(p);
  }
  return fora;
}

/** O mesmo, com os trechos da sessão: o nome dito depois da pausa volta para o tópico. */
export function juntarTrechosDeTopico(trechos) {
  const fora = [];
  for (const t of trechos) {
    const ant = fora[fora.length - 1];
    const junto = ant && lerTopico(ant.texto) && t.texto ? juntarNomes([ant.texto, t.texto]) : null;
    if (junto?.length === 1) {
      fora[fora.length - 1] = {
        ...t,
        texto: `${junto[0]}.`,
        bruto: [ant.bruto, t.bruto].filter(Boolean).join(' '),
        correcoes: [...(ant.correcoes || []), ...(t.correcoes || [])],
        autores: [...(ant.autores || []), ...(t.autores || [])],
        confianca: typeof ant.confianca === 'number' && typeof t.confianca === 'number' ? Math.min(ant.confianca, t.confianca) : t.confianca,
        alternativas: [],
      };
    } else fora.push(t);
  }
  return fora;
}

/** O título marcado com "#" é sempre um parágrafo próprio, mesmo sem linha em branco. */
const soltarTitulos = (texto) => String(texto || '')
  .replace(/([^\n])\n(?=[ \t]*#)/g, '$1\n\n')
  .replace(/^([ \t]*#[^\n]*)\n(?=[^\n])/gm, '$1\n\n');

/** Parágrafos do que foi lido em seguida, usando as pausas da leitura como separação. */
function paragrafosDosTrechos(trechos) {
  const blocos = [];
  let atual = [];
  trechos.forEach((t, i) => {
    if (i && t.em - trechos[i - 1].em > PAUSA_PARAGRAFO && atual.length) {
      blocos.push(atual.join(' '));
      atual = [];
    }
    if (t.texto) atual.push(t.texto);
  });
  if (atual.length) blocos.push(atual.join(' '));
  return blocos.flatMap((b) => agrupar(frasesDe(b)));
}

/** Junta o que foi lido depois da edição ao último parágrafo dela, quando é continuação. */
function emendar(pars, novos, editado) {
  const ant = pars[pars.length - 1];
  const [primeiro, ...resto] = novos;
  const continua = ant && primeiro && editado?.fixo && !editado.fechado
    && !lerTopico(ant) && !lerTopico(primeiro) && !comecaPorPonto(primeiro)
    && (!/[.!?…][*_=]*$/.test(ant) || ant.length + primeiro.length <= MAX_PARAGRAFO);
  if (continua) pars.splice(-1, 1, `${ant} ${primeiro}`, ...resto);
  else pars.push(...novos);
}

/**
 * O texto corrigido na pausa volta a ser trechos da leitura, um por parágrafo. `fixo` diz
 * que o parágrafo é da pessoa e não deve ser rearrumado; `fechado`, que ela deixou uma linha
 * em branco no fim e quer continuar em outro parágrafo.
 */
export function trechosDoTexto(texto, antigos = [], em = Date.now()) {
  const pars = paragrafosDe(texto);
  const autores = antigos.flatMap((t) => t.autores || []);
  return pars.map((par, i) => ({
    texto: par,
    bruto: '',
    // o que já tinha sido arrumado continua na lista de conferência
    correcoes: i ? [] : antigos.flatMap((t) => t.correcoes || []),
    autores: autores.filter((a) => par.includes(`**${a.nome}**`)
      && !pars.slice(0, i).some((p) => p.includes(`**${a.nome}**`))),
    confianca: null,
    alternativas: [],
    em,
    fixo: true,
    fechado: i === pars.length - 1 && /\n[ \t]*\n\s*$/.test(texto),
  }));
}

/**
 * Organiza o texto em parágrafos (separados por uma linha em branco).
 * Com os trechos da sessão (texto + hora `em`), usa as pausas da leitura como troca de
 * parágrafo; sem eles, agrupa as frases pelo tamanho. Parágrafos que a pessoa já separou
 * à mão são respeitados.
 */
export function organizarParagrafos(texto, trechos = null) {
  if (trechos?.length && trechos.every((t) => typeof t.em === 'number')) {
    const pars = [];
    let seguidos = [];
    const fecharSeguidos = () => {
      if (seguidos.length) emendar(pars, paragrafosDosTrechos(seguidos), trechos[trechos.indexOf(seguidos[0]) - 1]);
      seguidos = [];
    };
    for (const t of trechos) {
      if (t.fixo) {
        fecharSeguidos();
        if (t.texto) pars.push(t.texto);
      } else seguidos.push(t);
    }
    fecharSeguidos();
    return juntarPontos(juntarNomes(pars)).join('\n\n');
  }
  return juntarPontos(juntarNomes(soltarTitulos(texto)
    .split(/\n\s*\n/)
    // título marcado pela pessoa: fica exatamente como ela deixou
    .flatMap((bloco) => (/^\s*#/.test(bloco) ? [limpo(bloco)] : agrupar(frasesDe(bloco.replace(/\n/g, ' ')))))))
    .join('\n\n');
}

/** Parágrafos para mostrar na tela. */
export const paragrafosDe = (texto) => soltarTitulos(texto).split(/\n\s*\n/).map(limpo).filter(Boolean);

const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Tira palavras e expressões repetidas em seguida ("de de", "o direito o direito"),
 * comuns quando a gente relê um pedaço em voz alta. Também arruma espaços e a letra
 * maiúscula depois do ponto. Devolve { texto, correcoes: ['de de → de', ...] }.
 */
export const corrigirRepeticoes = (texto) => comMarcasProtegidas(texto, tirarRepeticoes);

function tirarRepeticoes(texto) {
  const correcoes = [];
  const paragrafos = String(texto || '').split(/\n\s*\n/).map((par) => {
    let palavras = par.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    // repetições de 4 palavras até 1 palavra
    for (let n = 4; n >= 1; n--) {
      const out = [];
      for (let i = 0; i < palavras.length; i++) {
        const a = palavras.slice(i, i + n);
        const b = palavras.slice(i + n, i + 2 * n);
        // só quando a primeira cópia não termina frase: "fim. Fim" não é repetição
        const repete = b.length === n && a.every((w, k) => norm(w) && norm(w) === norm(b[k]))
          && !/[.,!?…:;]$/.test(a[n - 1]);
        if (repete) {
          correcoes.push(`${[...a, ...b].join(' ')} → ${b.join(' ')}`);
          i += n - 1; // pula a primeira cópia inteira; fica a segunda (que traz a pontuação certa)
          continue;
        }
        out.push(palavras[i]);
      }
      palavras = out;
    }
    return palavras.join(' ')
      .replace(/\s+([,.;:!?…])/g, '$1')
      // o (?!\)) guarda os itens de lista: "a) a dignidade" não vira "A) a dignidade"
      .replace(/([.!?…]\s+)(\p{Ll})(?!\))/gu, (_, p, l) => p + l.toUpperCase())
      .replace(/^(\p{Ll})(?!\))/u, (l) => l.toUpperCase())
      .replace(/([,;:])(?=\p{L})/gu, '$1 ');
  });
  return { texto: paragrafosDe(paragrafos.join('\n\n')).join('\n\n'), correcoes };
}

// ---------------------------------------------------------------- tópicos
// Quando a pessoa lê "tópico 7.1, poder constituinte", aquilo é título: vira um parágrafo
// próprio, em negrito e maior. O navegador às vezes escreve os números por extenso
// ("tópico sete ponto um") ou com vírgula ("7,1"); tudo isso vira "7.1".

const UNIDADES = {
  zero: 0, um: 1, uma: 1, primeiro: 1, dois: 2, duas: 2, segundo: 2, tres: 3, terceiro: 3, quatro: 4, cinco: 5,
  seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14,
  quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
};
const DEZENAS = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
const semAcento = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// lê um número a partir de palavras[i] ("7", "sete", "vinte e um"); devolve [valor, próximo índice]
function lerNumero(palavras, i) {
  const w = semAcento(palavras[i] || '');
  if (/^\d{1,3}$/.test(w)) return [Number(w), i + 1];
  if (w in UNIDADES) return [UNIDADES[w], i + 1];
  if (w in DEZENAS) {
    const e = semAcento(palavras[i + 1] || '');
    const u = semAcento(palavras[i + 2] || '');
    if (e === 'e' && u in UNIDADES && UNIDADES[u] < 10) return [DEZENAS[w] + UNIDADES[u], i + 3];
    return [DEZENAS[w], i + 1];
  }
  return null;
}

const CHAVE_TOPICO = /^(t[óo]picos?|subt[óo]picos?|itens|item|cap[íi]tulos?|se[çc][ãa]o|subse[çc][ãa]o|t[íi]tulo|parte|unidade|m[óo]dulo)$/i;
const NOMES_CHAVE = { topico: 'Tópico', topicos: 'Tópico', subtopico: 'Subtópico', subtopicos: 'Subtópico', item: 'Item', itens: 'Item', capitulo: 'Capítulo', capitulos: 'Capítulo', secao: 'Seção', subsecao: 'Subseção', titulo: 'Título', parte: 'Parte', unidade: 'Unidade', modulo: 'Módulo' };
const MAX_PALAVRAS_TITULO = 16;

/**
 * Se a frase é a leitura de um tópico, devolve { rotulo: 'Tópico 7.1', titulo: 'Poder constituinte' }.
 * Aceita "Tópico 7.1 poder constituinte", "tópico sete ponto um, poder constituinte",
 * "7.1 Poder constituinte" e o título marcado à mão com "#" no começo.
 */
export function lerTopico(frase) {
  let t = String(frase || '').trim();
  const manual = /^#+\s*/.test(t);
  t = t.replace(/^#+\s*/, '').replace(/[.!?…:]+$/, '').trim();
  if (!t || (!manual && comecaPorPonto(t))) return null;
  const palavras = t.replace(/(\d),(\d)/g, '$1.$2').replace(/[–—]/g, ' ').split(/\s+/);

  let i = 0;
  let chave = null;
  const primeira = semAcento(palavras[0].replace(/[,:;.]+$/, ''));
  // O navegador erra a palavra de vez em quando ("tópica", "típico", "tópicos"): um erro
  // de uma letra ainda conta como a palavra-chave, senão o título não virava título.
  const chaveQuase = Object.keys(NOMES_CHAVE).find((k) => (
    primeira === k || (k.length >= 5 && distancia(primeira, k) <= 1)
  ));
  if (CHAVE_TOPICO.test(primeira) || chaveQuase) {
    chave = NOMES_CHAVE[primeira] || NOMES_CHAVE[chaveQuase] || 'Tópico';
    i = 1;
    if (/^(n[º°o]|n[uú]mero)$/i.test(palavras[i] || '')) i++;
  }
  // a numeração: "7.1.2", "sete ponto um ponto dois" ou só "sete um dois"
  const partes = [];
  const pedaco = (j) => {
    const d = /^(\d{1,3}(?:\.\d{1,3})*)[.,]?$/.exec(palavras[j] || '');
    if (d) return [d[1].split('.').map(Number), j + 1];
    const n = lerNumero(palavras, j);
    return n ? [[n[0]], n[1]] : null;
  };
  let pd = pedaco(i);
  while (pd) {
    partes.push(...pd[0]);
    i = pd[1];
    const temPonto = semAcento(palavras[i] || '') === 'ponto';
    if (partes.length >= 4) break;
    pd = pedaco(temPonto ? i + 1 : i);
    // sem a palavra "ponto", só seguimos se houver mesmo outro número logo em seguida
    if (!pd) break;
    if (temPonto) continue;
    if (partes.length >= 3) break;
  }
  // título marcado à mão: "5 requisitos" ou "Um conceito" não é numeração de tópico
  // nem "Parte geral" é a parte de número tal
  if (manual && (chave ? !partes.length : partes.length < 2)) {
    chave = null;
    partes.length = 0;
    i = 0;
  }
  if (!partes.length && !manual) return null;
  // sem a palavra "tópico", só vale numeração com ponto (7.1), para não pegar frase comum
  if (!chave && !manual && partes.length < 2) return null;

  let resto = palavras.slice(i).join(' ').replace(/^[\s,:;.\-–—]+/, '').trim();
  let sobra = '';
  // Título comprido quer dizer que a pessoa leu o título e seguiu lendo o texto na mesma
  // frase. Antes isso fazia o tópico ser ignorado; agora cortamos o título e devolvemos o
  // resto, que vira o começo do parágrafo.
  if (!manual && resto.split(/\s+/).filter(Boolean).length > MAX_PALAVRAS_TITULO) {
    if (!chave) return null;
    const palavrasResto = resto.split(/\s+/).filter(Boolean);
    // corta onde o título parece acabar: numa vírgula, num ponto, ou no limite de palavras
    let corte = palavrasResto.findIndex((w, k) => k > 0 && /[,;:.]$/.test(w));
    // sem vírgula nem ponto para indicar o fim do título, ficamos num título curto
    if (corte < 0 || corte >= MAX_PALAVRAS_TITULO) corte = 7;
    sobra = palavrasResto.slice(corte + 1).join(' ');
    resto = palavrasResto.slice(0, corte + 1).join(' ').replace(/[,;:]$/, '');
  }
  const numero = partes.join('.');
  const rotulo = [chave, numero].filter(Boolean).join(' ');
  const titulo = resto ? resto.charAt(0).toUpperCase() + resto.slice(1) : '';
  if (!rotulo && !titulo) return null;
  return { rotulo, titulo, resto: sobra || null };
}

export const textoDoTopico = ({ rotulo, titulo }) => [rotulo, titulo].filter(Boolean).join(' – ');

/**
 * Tira do texto o tópico de número `i` (na ordem em que aparecem): o título e tudo o que foi
 * lido até o próximo. Devolve { texto, titulo, palavras } ou null.
 */
export function semTopico(texto, i) {
  const pars = paragrafosDe(texto);
  const inicios = pars.flatMap((p, k) => (lerTopico(p) ? [k] : []));
  if (inicios[i] == null) return null;
  const tirados = pars.slice(inicios[i], inicios[i + 1] ?? pars.length);
  const { rotulo, titulo, resto } = lerTopico(tirados[0]);
  return {
    texto: [...pars.slice(0, inicios[i]), ...pars.slice(inicios[i] + tirados.length)].join('\n\n'),
    titulo: textoDoTopico({ rotulo, titulo }),
    palavras: [resto || '', ...tirados.slice(1)].join(' ').split(/\s+/).filter(Boolean).length,
  };
}

/** O texto pronto para mostrar: o salvamento automático guarda tudo corrido, sem parágrafos. */
export const comParagrafos = (texto) => (/\n\s*\n/.test(texto || '') ? texto : organizarParagrafos(texto || ''));
