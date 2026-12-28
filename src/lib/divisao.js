// 🗂 Em que título e capítulo do livro está cada leitura, com base no sumário.
//
// "TÍTULO I – TEORIA DA CONSTITUIÇÃO" e "CAPÍTULO VI – HERMENÊUTICA CONSTITUCIONAL" do
// sumário viram as divisões. Para descobrir a de uma leitura, comparamos os tópicos lidos
// ("Tópico 4.2.5 – Método normativo-estruturante") com os do sumário: o número sozinho não
// basta, porque todo capítulo recomeça do 1.

import { deRomano, distancia, emRomano, lerNumeroFalado } from './ditado.js';
import { semMarcas } from './marcas.js';
import { lerTopico, organizarParagrafos, paragrafosDe } from './textoLeitura.js';

const DIVISAO = /^(t[íi]tulo|cap[íi]tulo|cap\.)\s+([IVXLC]+|\d{1,2}|\p{L}+)(?![\p{L}\d])[\s.:–—-]*(.*)$/iu;
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const semLigacao = new Set(['para', 'pelo', 'pela', 'como', 'entre', 'sobre', 'topico', 'capitulo', 'titulo']);
const palavrasDe = (t) => norm(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !semLigacao.has(w));

/** "HERMENÊUTICA CONSTITUCIONAL" → "Hermenêutica constitucional" */
const semGritar = (t) => (t && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t);

/** Lê "CAPÍTULO VI – HERMENÊUTICA": { tipo, numero, nome, rotulo } ou null. */
export function lerDivisao(texto) {
  const m = DIVISAO.exec(String(texto || '').trim());
  if (!m) return null;
  const numero = /^\d+$/.test(m[2]) ? Number(m[2]) : (deRomano(m[2]) || lerNumeroFalado([m[2]], 0)?.valor);
  if (!numero) return null;
  const tipo = /^t/i.test(m[1]) ? 'titulo' : 'capitulo';
  const nome = semGritar(m[3].replace(/[\s.·–—-]+$/, ''));
  return { tipo, numero, nome, rotulo: `${tipo === 'titulo' ? 'Título' : 'Capítulo'} ${emRomano(numero)}${nome ? ` – ${nome}` : ''}` };
}

/** Capítulos do sumário, em ordem: [{ titulo, capitulo, numero, pagina, de, ate }] (índices dos itens). */
export function capitulosDo(itens) {
  const caps = [];
  let titulo = '';
  (itens || []).forEach((it, i) => {
    const d = lerDivisao(it.titulo);
    if (!d) return;
    if (caps.length && caps[caps.length - 1].ate == null) caps[caps.length - 1].ate = i;
    if (d.tipo === 'titulo') titulo = d.rotulo;
    else caps.push({ titulo, capitulo: d.rotulo, numero: d.numero, pagina: it.pagina ?? null, de: i, ate: null });
  });
  if (caps.length && caps[caps.length - 1].ate == null) caps[caps.length - 1].ate = itens.length;
  return caps;
}

/** O capítulo em que está o item `i` do sumário. */
export const capituloDoItem = (itens, i) => capitulosDo(itens).find((c) => c.de <= i && i < c.ate) || null;

/** O sumário antigo juntava as duas colunas da página numa linha só ("... 49 6.4. Constituição")? */
export const colunasMisturadas = (itens) => (itens || []).filter((it) => /[.·]{4,}\s*\d{1,4}\s+\S/.test(it.titulo)).length >= 3;

const parecidas = (a, b) => a === b || (Math.min(a.length, b.length) >= 6 && distancia(a, b) <= 2);
const NUMERADO = /^(\d{1,2}(?:\.\d{1,2})*)\.?\s+(.+)$/;

/**
 * Descobre o capítulo de uma leitura. `pagina` (a inicial) decide sozinha; sem ela, valem o
 * "Capítulo 6" dito em voz alta e os tópicos lidos. Devolve o capítulo (com `pontos`, a
 * certeza) ou null.
 */
export function acharCapitulo(itens, { texto = '', pagina = null } = {}) {
  const caps = capitulosDo(itens);
  if (!caps.length) return null;
  const pag = Number(pagina);
  if (pag > 0) {
    const c = caps.filter((x) => x.pagina != null && x.pagina <= pag).pop();
    if (c) return { ...c, pontos: 3 };
  }
  const pars = /\n\s*\n/.test(texto) ? paragrafosDe(texto) : paragrafosDe(organizarParagrafos(texto));
  const pontos = new Map();
  const somar = (c, n) => pontos.set(c, (pontos.get(c) || 0) + n);
  for (const par of pars) {
    const t = lerTopico(semMarcas(par));
    if (!t?.rotulo) continue;
    const dita = lerDivisao(t.rotulo);
    if (dita?.tipo === 'capitulo') {
      const c = caps.find((x) => x.numero === dita.numero);
      if (c) somar(c, 2);
      continue;
    }
    const numero = /[\d.]+$/.exec(t.rotulo)?.[0];
    const lidas = palavrasDe(t.titulo);
    if (!numero || !lidas.length) continue;
    for (const c of caps) {
      let melhor = 0;
      for (const it of itens.slice(c.de + 1, c.ate)) {
        const m = NUMERADO.exec(it.titulo);
        if (!m || m[1] !== numero) continue;
        const doLivro = palavrasDe(m[2]);
        const iguais = doLivro.filter((w) => lidas.some((x) => parecidas(x, w))).length;
        melhor = Math.max(melhor, doLivro.length ? iguais / doLivro.length : 0);
      }
      if (melhor >= 0.5) somar(c, melhor);
    }
  }
  const [c, n] = [...pontos.entries()].sort((a, b) => b[1] - a[1])[0] || [];
  return c && n >= 0.6 ? { ...c, pontos: n } : null;
}

const chaveObra = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Título e capítulo de uma leitura guardada: o que a pessoa escolheu ou o que o sumário diz.
 * Devolve { obra, titulo, capitulo, automatico } ou null.
 */
export function divisaoDaLeitura(l, sumarios = {}) {
  if (l.titulo || l.capitulo) return { obra: l.obra || '', titulo: l.titulo || '', capitulo: l.capitulo || '', automatico: false };
  const dados = { texto: l.texto, pagina: l.pagina_ini };
  const proprio = sumarios[chaveObra(l.obra)];
  const achado = proprio && acharCapitulo(proprio.itens, dados);
  if (achado) return { obra: l.obra, titulo: achado.titulo, capitulo: achado.capitulo, automatico: true };
  if (proprio && capitulosDo(proprio.itens).length) return null;
  // o mesmo livro com outro nome na lista: só com certeza alta, e nunca pela página
  let melhor = null;
  for (const s of Object.values(sumarios)) {
    const c = s?.itens && acharCapitulo(s.itens, { texto: l.texto });
    if (c && c.pontos >= 1.2 && (!melhor || c.pontos > melhor.pontos)) melhor = { ...c, obra: s.obra };
  }
  return melhor && { obra: melhor.obra, titulo: melhor.titulo, capitulo: melhor.capitulo, automatico: true };
}

/**
 * Separa as leituras por capítulo, o mais recente primeiro. Quem não tem capítulo fica num
 * grupo à parte, no fim. Devolve [{ chave, titulo, capitulo, leituras }].
 */
export function agruparLeituras(leituras, sumarios) {
  const grupos = new Map();
  const sem = { chave: 'sem', titulo: '', capitulo: '', leituras: [] };
  for (const l of leituras) {
    const d = divisaoDaLeitura(l, sumarios);
    if (!d) {
      sem.leituras.push(l);
      continue;
    }
    // "Capítulo 6" escrito à mão e "Capítulo VI – Hermenêutica" do sumário são o mesmo
    const num = (t) => lerDivisao(t)?.numero ?? norm(t);
    const chave = `${num(d.titulo)}|${num(d.capitulo)}|${norm(l.materia)}`;
    const g = grupos.get(chave) || { chave, titulo: '', capitulo: '', leituras: [] };
    if (d.titulo.length > g.titulo.length) g.titulo = d.titulo;
    if (d.capitulo.length > g.capitulo.length) g.capitulo = d.capitulo;
    g.leituras.push(l);
    grupos.set(chave, g);
  }
  return [...grupos.values(), ...(sem.leituras.length ? [sem] : [])];
}
