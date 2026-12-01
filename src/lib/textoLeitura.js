// Arrumação do texto transcrito na leitura em voz alta: parágrafos e palavras repetidas.
// Nada aqui inventa conteúdo: só junta, separa e tira repetições óbvias da transcrição.

const FRASES = /[^.!?…]+(?:[.!?…]+["”’)]?|$)/g;
const MAX_PARAGRAFO = 650;      // caracteres: passou disso, começa outro parágrafo
const MAX_FRASES = 5;
const PAUSA_PARAGRAFO = 4000;   // ms: uma parada maior na leitura costuma ser troca de parágrafo

const limpo = (t) => String(t || '').replace(/[ \t]+/g, ' ').trim();

/** Separa um texto corrido em frases. */
export function frasesDe(texto) {
  return (limpo(texto).match(FRASES) || []).map((f) => f.trim()).filter(Boolean);
}

/** Agrupa frases em parágrafos de tamanho razoável. */
function agrupar(frases) {
  const pars = [];
  let atual = [];
  let tam = 0;
  for (const f of frases) {
    if (atual.length && (atual.length >= MAX_FRASES || tam + f.length > MAX_PARAGRAFO)) {
      pars.push(atual.join(' '));
      atual = [];
      tam = 0;
    }
    atual.push(f);
    tam += f.length + 1;
  }
  if (atual.length) pars.push(atual.join(' '));
  return pars;
}

/**
 * Organiza o texto em parágrafos (separados por uma linha em branco).
 * Com os trechos da sessão (texto + hora `em`), usa as pausas da leitura como troca de
 * parágrafo; sem eles, agrupa as frases pelo tamanho. Parágrafos que a pessoa já separou
 * à mão são respeitados.
 */
export function organizarParagrafos(texto, trechos = null) {
  if (trechos?.length && trechos.every((t) => typeof t.em === 'number')) {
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
    return blocos.flatMap((b) => agrupar(frasesDe(b))).join('\n\n');
  }
  return String(texto || '')
    .split(/\n\s*\n/)
    .flatMap((bloco) => agrupar(frasesDe(bloco.replace(/\n/g, ' '))))
    .join('\n\n');
}

/** Parágrafos para mostrar na tela. */
export const paragrafosDe = (texto) => String(texto || '').split(/\n\s*\n/).map(limpo).filter(Boolean);

const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Tira palavras e expressões repetidas em seguida ("de de", "o direito o direito"),
 * comuns quando a gente relê um pedaço em voz alta. Também arruma espaços e a letra
 * maiúscula depois do ponto. Devolve { texto, correcoes: ['de de → de', ...] }.
 */
export function corrigirRepeticoes(texto) {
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
      .replace(/([.!?…]\s+)(\p{Ll})/gu, (_, p, l) => p + l.toUpperCase())
      .replace(/^(\p{Ll})/u, (l) => l.toUpperCase())
      .replace(/([,;:])(?=\p{L})/gu, '$1 ');
  });
  return { texto: paragrafosDe(paragrafos.join('\n\n')).join('\n\n'), correcoes };
}
