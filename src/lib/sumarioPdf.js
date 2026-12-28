// Lê o sumário REAL de um livro em PDF: acha as páginas de sumário, tira uma "foto" delas
// (com as cores, as fontes e a diagramação do livro) e descobre onde está cada linha, para a
// pessoa poder clicar direto no sumário do livro.
//
// Também anota o estilo de cada item — cor do texto, cor de fundo, negrito, itálico e tamanho
// relativo — para a lista ficar parecida com o original.
//
// Carregado sob demanda (junto com o pdf.js) só quando a pessoa carrega um PDF.
import * as pdfjs from 'pdfjs-dist';
import { prepararPdf } from './pdf.js';
import { ehCabecalho, ehTituloSumario, limpar, partir } from './sumario.js';

const PAGINAS_BUSCA = 60;   // o sumário fica no começo do livro
const MAX_FOLHAS = 16;      // nenhum sumário de verdade passa disso
const LARGURA_FOTO = 1100;  // px: nítido no celular e no computador sem pesar demais
const QUALIDADE_FOTO = 0.85;

// ---------------------------------------------------------------- partes sem pdf.js (testáveis)

// Junta os trechos de texto que estão na mesma altura numa linha, de cima para baixo.
export function agruparLinhas(trechos) {
  const ord = [...trechos].sort((a, b) => a.base - b.base || a.x - b.x);
  const linhas = [];
  for (const t of ord) {
    const l = linhas.find((x) => Math.abs(x.base - t.base) <= Math.min(x.alt, t.alt) * 0.45);
    if (l) {
      l.trechos.push(t);
      l.base = Math.max(l.base, t.base);
      l.alt = Math.max(l.alt, t.alt);
    } else {
      linhas.push({ base: t.base, alt: t.alt, trechos: [t] });
    }
  }
  return linhas
    .map((l) => {
      l.trechos.sort((a, b) => a.x - b.x);
      let texto = '';
      let fim = null;
      for (const tr of l.trechos) {
        if (fim != null && tr.x - fim > l.alt * 0.18 && !texto.endsWith(' ') && !tr.s.startsWith(' ')) texto += ' ';
        texto += tr.s;
        fim = tr.x + tr.w;
      }
      // onde termina o título (antes dos pontinhos e do número da página): é ali que
      // medimos a cor, para não confundir com a cor dos pontinhos
      const comLetra = l.trechos.filter((tr) => /\p{L}/u.test(tr.s));
      const x0 = Math.min(...l.trechos.map((tr) => tr.x));
      const x1 = Math.max(...l.trechos.map((tr) => tr.x + tr.w));
      const xTitulo = comLetra.length ? Math.max(...comLetra.map((tr) => tr.x + tr.w)) : x1;
      return { texto: limpar(texto), x0, x1, xTitulo, topo: l.base - l.alt, base: l.base, alt: l.alt, trechos: l.trechos };
    })
    .filter((l) => l.texto)
    .sort((a, b) => a.base - b.base);
}

// "CONSTI-" + "TUCIONAL" → "CONSTITUCIONAL"; "HISTÓRICO-" + "-EVOLUTIVO" → "HISTÓRICO-EVOLUTIVO"
export function emendarTexto(a, b) {
  if (/\p{L}-$/u.test(a)) {
    if (b.startsWith('-')) return a + b.slice(1);
    if (/^\p{Ll}/u.test(b) || (/\p{Lu}-$/u.test(a) && /^\p{Lu}/u.test(b))) return a.slice(0, -1) + b;
  }
  return `${a} ${b}`;
}

/**
 * Muitos sumários têm duas colunas por página. Lidas de lado a lado, elas se misturavam
 * ("CAPÍTULO I ..... 49 6.4. Constituição dúctil"). Devolve os trechos de cada coluna, ou
 * tudo junto quando a página tem uma coluna só.
 */
export function separarColunas(trechos, largura) {
  let melhor = null;
  for (let g = 0.38; g <= 0.62; g += 0.01) {
    const x = g * largura;
    const cruzam = trechos.filter((t) => t.x < x - 1 && t.x + t.w > x + 1).length;
    if (!melhor || cruzam < melhor.cruzam) melhor = { cruzam, xs: [x] };
    else if (cruzam === melhor.cruzam) melhor.xs.push(x);
  }
  if (!melhor || melhor.cruzam > Math.max(2, trechos.length * 0.04)) return [trechos];
  const x = melhor.xs[Math.floor(melhor.xs.length / 2)];
  const esq = trechos.filter((t) => t.x < x);
  const dir = trechos.filter((t) => t.x >= x);
  const linhasEsq = agruparLinhas(esq);
  const linhasDir = agruparLinhas(dir);
  // numa coluna só, a metade direita tem apenas pontinhos e números de página
  const comLetra = linhasDir.filter((l) => /\p{L}{3}/u.test(l.texto)).length;
  const comPagina = linhasEsq.filter((l) => /\d$/.test(l.texto)).length;
  const duas = linhasDir.length >= 4 && linhasEsq.length >= 4
    && comLetra >= linhasDir.length * 0.6 && comPagina >= linhasEsq.length * 0.25;
  return duas ? [esq, dir] : [trechos];
}

const unir = (a, b) => ({
  texto: emendarTexto(a.texto, b.texto),
  x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1),
  xTitulo: Math.max(a.xTitulo, b.xTitulo),
  topo: Math.min(a.topo, b.topo), base: Math.max(a.base, b.base),
  alt: Math.max(a.alt, b.alt), trechos: [...a.trechos, ...b.trechos],
  partes: [...(a.partes || [a]), b],
});

const comecaNumerado = (t) => /^(\d{1,2}(\.\d{1,2}){0,4}[.)\s-–—]|[IVXLC]{1,6}\s*[.)\s-–—]|cap[íi]tulo|parte|t[íi]tulo)/i.test(t);

// Transforma as linhas de uma folha em itens do sumário. Títulos longos costumam quebrar em
// duas linhas e só a última traz a página: essas são juntadas num item só.
const TITULO_SOLTO = /^(t[íi]tulo|parte|livro)\s+([ivxlc]+|\d+)(?![\p{L}\d])/iu;
export function itensDaFolha(linhas) {
  const out = [];
  let pend = null;
  // "TÍTULO I – TEORIA DA CONSTITUIÇÃO" costuma vir sem número de página: entra assim mesmo
  const soltarTitulo = () => {
    if (pend && TITULO_SOLTO.test(pend.texto)) out.push({ titulo: pend.texto, pagina: null, nivel: 1, linha: pend });
  };
  for (const l of linhas) {
    const t = l.texto;
    if (!t || ehCabecalho(t) || ehTituloSumario(t)) {
      soltarTitulo();
      pend = null;
      continue;
    }
    let it = partir(t);
    let linha = l;
    if (pend) {
      // o título fica no centro, e o nome dele pode começar mais à esquerda
      const perto = l.novaColuna || (TITULO_SOLTO.test(pend.texto) ? l.topo - pend.base < pend.alt * 2.5
        : l.topo - pend.base < pend.alt * 1.3 && l.x0 >= pend.x0 - pend.alt * 0.5);
      const junto = perto && !comecaNumerado(t) ? partir(emendarTexto(pend.texto, t)) : null;
      if (junto) {
        it = junto;
        linha = l.novaColuna ? l : unir(pend, l);
        pend = null;
      }
    }
    if (it) {
      soltarTitulo();
      out.push({ ...it, linha });
      pend = null;
    } else if (/\p{L}/u.test(t) && t.length < 160) {
      // pode ser a primeira metade de um título que continua embaixo
      const folga = pend && TITULO_SOLTO.test(pend.texto) ? 2.5 : 1.3;
      const continua = pend && !l.novaColuna && l.topo - pend.base < pend.alt * folga && !comecaNumerado(t);
      if (!continua) soltarTitulo();
      pend = continua ? unir(pend, l) : l;
    } else {
      soltarTitulo();
      pend = null;
    }
  }
  soltarTitulo();
  return out;
}

// Uma folha é de sumário quando a maior parte das linhas é "título ..... página".
export function pareceSumario(linhas, itens, jaComecou = false) {
  const uteis = linhas.filter((l) => l.texto.length > 1).length || 1;
  const comTitulo = linhas.slice(0, 6).some((l) => ehTituloSumario(l.texto));
  if (comTitulo && itens.length >= 3) return true;
  if (jaComecou) return itens.length >= 3 && itens.length >= uteis * 0.25;
  return itens.length >= 6 && itens.length >= uteis * 0.35;
}

// As páginas de um sumário só crescem. Guardamos a maior sequência crescente — assim um número
// solto (um ano, um rodapé) não derruba o resto do sumário.
export function sequenciaCrescente(itens) {
  const idx = itens.map((_, i) => i).filter((i) => itens[i].pagina != null);
  if (!idx.length) return itens;
  const fins = [];       // fins[k] = índice do menor final de uma sequência de tamanho k+1
  const antes = new Map();
  for (const i of idx) {
    const p = itens[i].pagina;
    let lo = 0;
    let hi = fins.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (itens[fins[m]].pagina <= p) lo = m + 1;
      else hi = m;
    }
    if (lo > 0) antes.set(i, fins[lo - 1]);
    fins[lo] = i;
  }
  const fica = new Set();
  let k = fins[fins.length - 1];
  while (k != null) {
    fica.add(k);
    k = antes.get(k);
  }
  return itens.filter((it, i) => it.pagina == null || fica.has(i));
}

const hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Mede a cor do texto e a do fundo numa região da imagem da página.
// `px` é o ImageData.data; a região vem em pixels.
export function coresDaRegiao(px, largura, altura, { x0, y0, x1, y1 }, fundoPagina = [255, 255, 255]) {
  const xa = Math.max(0, Math.floor(x0));
  const xb = Math.min(largura - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0));
  const yb = Math.min(altura - 1, Math.ceil(y1));
  if (xb <= xa || yb <= ya) return { cor: null, fundo: null };
  const passo = Math.max(1, Math.round(Math.sqrt(((xb - xa) * (yb - ya)) / 6000)));
  const baldes = new Map();
  const add = (k, r, g, b) => {
    const v = baldes.get(k) || { n: 0, r: 0, g: 0, b: 0 };
    v.n++; v.r += r; v.g += g; v.b += b;
    baldes.set(k, v);
  };
  for (let y = ya; y <= yb; y += passo) {
    for (let x = xa; x <= xb; x += passo) {
      const o = (y * largura + x) * 4;
      const r = px[o]; const g = px[o + 1]; const b = px[o + 2];
      add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4), r, g, b);
    }
  }
  const lista = [...baldes.values()].sort((a, b) => b.n - a.n);
  const media = (v) => [v.r / v.n, v.g / v.n, v.b / v.n];
  const fundo = media(lista[0]);
  // o texto: o grupo de cor mais comum que se afasta bem do fundo
  const tinta = lista.find((v) => dist(media(v), fundo) > 90) || lista.find((v) => dist(media(v), fundo) > 45);
  return {
    cor: tinta ? hex(...media(tinta)) : null,
    fundo: dist(fundo, fundoPagina) > 28 ? hex(...fundo) : null,
  };
}

const mediana = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

// ---------------------------------------------------------------- com o pdf.js

function trechosDaPagina(conteudo, viewport) {
  const out = [];
  for (const i of conteudo.items) {
    if (!i.str || !i.str.trim()) continue;
    const t = pdfjs.Util.transform(viewport.transform, i.transform);
    if (Math.abs(t[1]) > Math.abs(t[0])) continue; // texto em pé (lombada, marca d'água)
    const alt = Math.hypot(t[2], t[3]) || Math.abs(i.height * viewport.scale) || 10;
    out.push({ x: t[4], base: t[5], alt, w: Math.abs(i.width * viewport.scale), s: i.str, fonte: i.fontName });
  }
  return out;
}

function fonteDe(pagina, nome) {
  try {
    if (pagina.commonObjs.has(nome)) return pagina.commonObjs.get(nome);
  } catch { /* fonte ainda não carregada */ }
  return null;
}

function estiloDaFonte(pagina, trechos) {
  // a fonte que mais aparece nos trechos com letra
  const cont = new Map();
  for (const t of trechos) if (/\p{L}/u.test(t.s)) cont.set(t.fonte, (cont.get(t.fonte) || 0) + t.s.length);
  const nome = [...cont.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const f = nome ? fonteDe(pagina, nome) : null;
  const n = String(f?.name || f?.loadedName || '');
  return {
    negrito: Boolean(f?.bold || f?.black || /bold|black|heavy|semibold|demi|negrito/i.test(n)),
    italico: Boolean(f?.italic || /italic|oblique|it$/i.test(n)),
  };
}

async function abrir(arquivo) {
  await prepararPdf();
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  return pdfjs.getDocument({ data: dados }).promise;
}

async function linhasDa(doc, numero) {
  const pagina = await doc.getPage(numero);
  const vp1 = pagina.getViewport({ scale: 1 });
  const conteudo = await pagina.getTextContent();
  const linhas = separarColunas(trechosDaPagina(conteudo, vp1), vp1.width).flatMap((col, c) => {
    const ls = agruparLinhas(col);
    const margem = Math.min(...ls.map((l) => l.x0));
    return ls.map((l, i) => ({ ...l, recuo: l.x0 - margem, novaColuna: c > 0 && i === 0 }));
  });
  return { pagina, vp1, linhas, itens: itensDaFolha(linhas) };
}

async function marcadores(doc) {
  const raiz = await doc.getOutline().catch(() => null);
  if (!raiz?.length) return [];
  const paginaDe = async (item) => {
    try {
      const dest = typeof item.dest === 'string' ? await doc.getDestination(item.dest) : item.dest;
      if (!Array.isArray(dest) || !dest[0]) return null;
      return (await doc.getPageIndex(dest[0])) + 1;
    } catch {
      return null;
    }
  };
  const saida = [];
  const andar = async (itens, nivel) => {
    for (const it of itens) {
      const titulo = limpar(it.title);
      if (titulo) {
        const c = it.color;
        const temCor = c && c.length >= 3 && (c[0] || c[1] || c[2]);
        saida.push({
          titulo, pagina: await paginaDe(it), nivel,
          estilo: { cor: temCor ? hex(c[0], c[1], c[2]) : null, fundo: null, negrito: Boolean(it.bold), italico: Boolean(it.italic), tamanho: 1 },
        });
      }
      if (it.items?.length && nivel < 4) await andar(it.items, nivel + 1);
    }
  };
  await andar(raiz, 1);
  return saida;
}

// Tira a foto da folha e completa cada item com o estilo e a posição na foto.
async function fotografar(folha, itens, indiceFolha, altMediana) {
  const { pagina, vp1 } = folha;
  const escala = Math.min(2.5, Math.max(1, LARGURA_FOTO / vp1.width));
  const vp = pagina.getViewport({ scale: escala });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vp.width);
  canvas.height = Math.round(vp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await pagina.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
  const W = canvas.width;
  const H = canvas.height;
  const px = ctx.getImageData(0, 0, W, H).data;
  const fundoPagina = (() => {
    const c = coresDaRegiao(px, W, H, { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }, [255, 255, 255]);
    return c.fundo ? [1, 3, 5].map((i) => parseInt(c.fundo.slice(i, i + 2), 16)) : [255, 255, 255];
  })();

  const completos = itens.map((it) => {
    const l = it.linha;
    const s = escala;
    const desce = l.alt * 0.28;
    // mede só o miolo das letras: a faixa colorida de uma linha vizinha não pode entrar na conta
    const reg = { x0: l.x0 * s, y0: (l.topo + l.alt * 0.12) * s, x1: l.xTitulo * s, y1: (l.base + l.alt * 0.04) * s };
    const { cor, fundo } = coresDaRegiao(px, W, H, reg, fundoPagina);
    const pad = l.alt * 0.35 * s;
    const caixa = {
      x: Math.max(0, (l.x0 * s - pad) / W),
      y: Math.max(0, (l.topo * s - pad * 0.6) / H),
      w: Math.min(1, ((l.x1 - l.x0) * s + pad * 2) / W),
      h: Math.min(1, ((l.base + desce - l.topo) * s + pad * 1.2) / H),
    };
    const tamanho = altMediana ? Math.round(Math.min(1.8, Math.max(0.75, (l.partes?.[0]?.alt || l.alt) / altMediana)) * 100) / 100 : 1;
    const resto = { ...it };
    delete resto.linha;
    return { ...resto, recuo: (l.partes?.[0]?.recuo ?? l.recuo ?? 0) / vp1.width, folha: indiceFolha, caixa, estilo: { cor, fundo, tamanho, ...estiloDaFonte(pagina, l.trechos) } };
  });

  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', QUALIDADE_FOTO));
  canvas.width = 0; // libera a memória
  return { folha: { pdfPagina: pagina.pageNumber, largura: W, altura: H, blob }, itens: completos };
}

/**
 * Lê o sumário real do PDF.
 * opcoes.paginas = [ini, fim]: a pessoa disse em quais páginas do PDF está o sumário
 * (para livros em que a busca automática não acha, ou escaneados).
 * Devolve { itens, folhas, origem, totalPaginas }. `folhas[i].blob` é a foto da página.
 */
export async function lerSumarioReal(arquivo, { paginas = null, aoProgredir } = {}) {
  const doc = await abrir(arquivo);
  const total = doc.numPages;
  aoProgredir?.('Procurando o índice do PDF…');
  const doIndice = await marcadores(doc);

  // 1. achar as folhas do sumário
  const folhas = [];
  if (paginas) {
    const ini = Math.max(1, Math.min(total, Number(paginas[0]) || 1));
    const fim = Math.max(ini, Math.min(total, Number(paginas[1]) || ini, ini + MAX_FOLHAS - 1));
    for (let p = ini; p <= fim; p++) {
      aoProgredir?.(`Lendo a página ${p} do PDF…`);
      folhas.push(await linhasDa(doc, p));
    }
  } else {
    const limite = Math.min(total, PAGINAS_BUSCA);
    for (let p = 1; p <= limite; p++) {
      aoProgredir?.(`Procurando a página de sumário: ${p} de ${limite}…`);
      const f = await linhasDa(doc, p);
      if (pareceSumario(f.linhas, f.itens, folhas.length > 0)) {
        folhas.push(f);
        if (folhas.length >= MAX_FOLHAS) break;
      } else if (folhas.length) {
        break; // o sumário acabou
      }
    }
  }

  // 2. fotografar e medir o estilo de cada linha
  const brutos = folhas.flatMap((f) => f.itens);
  const altMediana = mediana(brutos.map((it) => it.linha.partes?.[0]?.alt || it.linha.alt));
  const fotos = [];
  let daPagina = [];
  for (let i = 0; i < folhas.length; i++) {
    aoProgredir?.(`Copiando a página ${i + 1} de ${folhas.length} do sumário, com as cores do livro…`);
    const r = await fotografar(folhas[i], folhas[i].itens, i, altMediana);
    fotos.push(r.folha);
    daPagina.push(...r.itens);
  }
  daPagina = sequenciaCrescente(daPagina);

  // nível: numeração ("2.3.1" = 3), senão o recuo e o tamanho da letra
  if (daPagina.some((it) => /^cap[íi]tulo\s/i.test(it.titulo))) {
    // livro dividido em capítulos: o capítulo contém o "1.", que contém o "1.1"
    for (const it of daPagina) {
      const num = /^(\d{1,2}(?:\.\d{1,2})*)[.)\s]/.exec(it.titulo);
      if (/^(cap[íi]tulo|t[íi]tulo|parte|livro)\s/i.test(it.titulo)) it.nivel = 1;
      else it.nivel = num ? Math.min(4, num[1].split('.').length + 1) : 2;
    }
  } else if (daPagina.length) {
    const recuos = [...new Set(daPagina.map((it) => Math.round(it.recuo * 50)))].sort((a, b) => a - b);
    for (const it of daPagina) {
      if (/^\d{1,2}(\.\d{1,2})+/.test(it.titulo)) continue; // nível já veio da numeração
      const r = recuos.indexOf(Math.round(it.recuo * 50));
      const porRecuo = Math.min(4, r + 1);
      it.nivel = it.estilo.tamanho >= 1.15 ? 1 : Math.max(it.nivel === 1 ? 1 : 2, porRecuo);
    }
  }

  daPagina.forEach((it) => delete it.recuo);

  // 3. qual lista usar: a da página do livro (é a que a pessoa vê) ou a do índice do PDF
  const usarPagina = daPagina.length >= Math.max(3, Math.min(5, doIndice.length * 0.5));
  const itens = (usarPagina ? daPagina : doIndice).slice(0, 600);
  const origem = usarPagina ? 'pagina' : (doIndice.length ? 'marcadores' : (fotos.length ? 'foto' : 'nada'));
  await (doc.loadingTask?.destroy?.() ?? doc.cleanup?.());
  return { itens, folhas: fotos, origem, totalPaginas: total };
}
