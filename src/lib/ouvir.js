// 🔊 Ouvir a aula com a voz do próprio aparelho (não usa servidor e não tem custo).
import { deRomano } from './ditado.js';

const MAX = 180; // trechos curtos: alguns navegadores param no meio de falas longas

// deixa o texto do jeito que se fala
export function textoFalado(t) {
  return String(t || '')
    .replace(/\*+/g, '')
    .replace(/^#+\s*/, '')
    .replace(/^\s*[-•]\s+/, '')
    .replace(/\barts\.\s*/gi, 'artigos ')
    .replace(/\bart\.\s*/gi, 'artigo ')
    .replace(/§§\s*/g, 'parágrafos ')
    .replace(/§\s*/g, 'parágrafo ')
    .replace(/\binc\.\s*/gi, 'inciso ')
    .replace(/((?:artigo|parágrafo)\s+\d+[ºo°]?(?:-[A-Z])?(?:, caput)?,\s*)([IVXLC]+)\b/g, (tudo, antes, r) => (deRomano(r) ? `${antes}inciso ${deRomano(r)}` : tudo))
    .replace(/\binciso ([IVXLC]+)\b/g, (tudo, r) => (deRomano(r) ? `inciso ${deRomano(r)}` : tudo))
    .replace(/\bSúm\.\s*/g, 'Súmula ')
    .replace(/\bn[º°]\s*/g, 'número ')
    .replace(/\bCPP\b/g, 'Código de Processo Penal')
    .replace(/\bCP\b/g, 'Código Penal')
    .replace(/\bCF(?:\/(?:19)?88)?\b/g, 'Constituição Federal')
    .replace(/\s*[→=]\s*/g, ': ')
    .replace(/\s·\s/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function emTrechos(texto, max = MAX) {
  // corta no fim da frase; se a frase for longa, na vírgula; por último, no espaço
  const saida = [];
  for (const frase of texto.match(/[^.!?;:]+(?:[.!?;:]+(?=\s|$)|[.!?;:]|$)+/g) || []) {
    let f = frase.trim();
    while (f.length > max) {
      const ate = f.slice(0, max);
      const i = Math.max(ate.lastIndexOf(', ') + 1, 0) || ate.lastIndexOf(' ') || max;
      const corte = i > 0 ? i : max;
      saida.push(f.slice(0, corte).trim());
      f = f.slice(corte).trim();
    }
    if (f) saida.push(f);
  }
  return saida;
}

// secoes: as da aula ({ titulo, itens: [linha | { tipo, titulo, linhas }] }) → [{ secao, texto }]
export function filaDaAula(secoes, rotulos = {}) {
  const fila = [];
  secoes.forEach((s, secao) => {
    const por = (t) => {
      const f = textoFalado(t);
      if (f) emTrechos(/[.!?;:]$/.test(f) ? f : `${f}.`).forEach((texto) => fila.push({ secao, texto }));
    };
    por(s.titulo.replace(/^\d+[.)]\s*/, ''));
    for (const it of s.itens) {
      if (typeof it === 'string') { por(it); continue; }
      const i = it.tipo === 'pergunta' ? it.linhas.findIndex((l) => /^---\s*$/.test(l)) : -1;
      por([rotulos[it.tipo] || '', it.titulo].filter(Boolean).join(': '));
      it.linhas.forEach((l, k) => por(k === i ? 'Resposta' : l));
    }
  });
  return fila;
}

export const temVoz = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const vozesPt = () => {
  const pt = window.speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang));
  const br = pt.filter((v) => /^pt[-_]BR/i.test(v.lang));
  return br.length ? br : pt;
};
