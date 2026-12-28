// 🖍️ Marcas que a pessoa põe no texto lido: tópico, autor, amarelo e sublinhado.
//
// Elas ficam guardadas dentro do próprio texto, como já acontecia com o negrito dos autores:
//   # Título          → tópico (um parágrafo só dele)
//   **Nome**          → autor, em negrito
//   ==trecho==        → grifado de amarelo
//   __trecho__        → sublinhado
// Assim nada muda no banco de dados, e o texto continua legível em qualquer lugar.

const SINAIS = [['==', 'amarelo'], ['__', 'sublinhado'], ['**', 'negrito']]; // de fora para dentro
const CAMPO = { amarelo: 'amarelo', sublinhado: 'sublinhado', autor: 'negrito' };
const ehEspaco = (c) => /\s/.test(c);
const vazias = () => ({ amarelo: false, sublinhado: false, negrito: false });

/** Lê um parágrafo e devolve cada letra com as marcas que valem para ela. */
function lerLetras(par) {
  const letras = [];
  const ligado = vazias();
  for (let i = 0; i < par.length;) {
    const sinal = SINAIS.find(([s]) => par.startsWith(s, i));
    // sinal sem par ("==" solto) é texto comum
    if (sinal && (ligado[sinal[1]] || par.indexOf(sinal[0], i + 2) > i + 2)) {
      ligado[sinal[1]] = !ligado[sinal[1]];
      i += 2;
      continue;
    }
    letras.push({ c: par[i], pos: i, ...ligado });
    i += 1;
  }
  return letras;
}

/** O caminho de volta: letras marcadas → texto com os sinais, sempre bem encaixados. */
function escreverLetras(letras) {
  let fora = '';
  let abertas = [];
  const ajustar = (quer) => {
    const manter = abertas.findIndex((s) => !quer.includes(s));
    const fecha = manter < 0 ? [] : abertas.slice(manter);
    abertas = manter < 0 ? abertas : abertas.slice(0, manter);
    // uma marca de fora que começa agora obriga a reabrir as de dentro
    const falta = quer.filter((s) => !abertas.includes(s));
    const ordem = SINAIS.map(([s]) => s);
    const desordem = abertas.findIndex((s) => falta.some((f) => ordem.indexOf(f) < ordem.indexOf(s)));
    if (desordem >= 0) {
      fecha.unshift(...abertas.slice(desordem));
      abertas = abertas.slice(0, desordem);
    }
    fora += fecha.reverse().join('');
    for (const s of quer) {
      if (abertas.includes(s)) continue;
      fora += s;
      abertas = [...abertas, s];
    }
  };
  for (const l of letras) {
    ajustar(SINAIS.filter(([, campo]) => l[campo]).map(([s]) => s));
    fora += l.c;
  }
  ajustar([]);
  return fora;
}

/** Pedaços de um parágrafo para mostrar: [{ texto, negrito, amarelo, sublinhado }]. */
export function pedacosDoTexto(par) {
  const pedacos = [];
  for (const { c, pos: _, ...m } of lerLetras(String(par || ''))) {
    const u = pedacos[pedacos.length - 1];
    if (u && u.negrito === m.negrito && u.amarelo === m.amarelo && u.sublinhado === m.sublinhado) u.texto += c;
    else pedacos.push({ texto: c, ...m });
  }
  return pedacos;
}

/** Tira todas as marcas, para copiar o texto puro. */
export const semMarcas = (texto) => String(texto || '').split('\n')
  .map((linha) => lerLetras(linha.replace(/^\s*#+\s*/, '')).map((l) => l.c).join('')).join('\n');

// ------------------------------------------------------------------ proteção
// As correções automáticas trabalham palavra por palavra. Um sinal colado na palavra
// ("==inciso") atrapalharia, então ele vira uma "palavra" à parte e depois volta.
const TROCAS = [['==', '\uE000', '\uE001'], ['__', '\uE002', '\uE003']];
export function comMarcasProtegidas(texto, corrigir) {
  let t = String(texto || '');
  for (const [s, abre, fecha] of TROCAS) {
    t = t.replace(new RegExp(`${s}((?:(?!${s}|\\n\\s*\\n)[\\s\\S])+)${s}`, 'g'), `${abre} $1 ${fecha}`);
  }
  const r = corrigir(t);
  let fim = r.texto;
  for (const [s, abre, fecha] of TROCAS) {
    fim = fim.replace(new RegExp(`${abre}\\s*`, 'g'), s).replace(new RegExp(`\\s*${fecha}`, 'g'), s);
  }
  return { ...r, texto: fim };
}

/** Um parágrafo marcado foi dividido em dois? Cada parte recebe a sua marca inteira. */
export function repartirMarcas(pars) {
  const total = pars.join('\n');
  const abertos = SINAIS.map(([s]) => s).filter((s) => (total.split(s).length - 1) % 2 === 0);
  const ligado = new Set();
  return pars.map((par) => {
    let t = [...ligado].join('') + par;
    for (const s of abertos) {
      if ((par.split(s).length - 1) % 2) ligado[ligado.has(s) ? 'delete' : 'add'](s);
    }
    t += [...ligado].reverse().join('');
    return t;
  });
}

// ------------------------------------------------------------------ marcar pela seleção
/** Parágrafos do texto com a posição de cada um. */
function paragrafosEm(texto) {
  const lista = [];
  const corte = /\n\s*\n/g;
  let ini = 0;
  for (let m = corte.exec(texto); m; m = corte.exec(texto)) {
    lista.push({ ini, fim: m.index });
    ini = m.index + m[0].length;
  }
  lista.push({ ini, fim: texto.length });
  return lista;
}

/**
 * Marca (ou desmarca, se já estava) o trecho selecionado.
 * `tipo`: 'amarelo' | 'sublinhado' | 'autor' | 'limpar'.
 * Devolve { texto, ini, fim, marcou } ou null quando não há nada selecionado.
 */
export function marcarTrecho(texto, ini, fim, tipo) {
  const alvos = [];
  for (const p of paragrafosEm(texto)) {
    if (p.fim <= ini || p.ini >= fim) continue;
    const bruto = texto.slice(p.ini, p.fim);
    const titulo = /^\s*#+\s*/.exec(bruto)?.[0] || '';
    const letras = lerLetras(bruto.slice(titulo.length));
    const base = p.ini + titulo.length;
    let a = letras.findIndex((l) => base + l.pos >= ini);
    let b = letras.length - 1;
    while (b >= 0 && base + letras[b].pos >= fim) b -= 1;
    if (a < 0 || b < a) {
      if (tipo === 'limpar' && titulo) alvos.push({ p, titulo, letras, a: 0, b: -1 });
      continue;
    }
    while (a <= b && ehEspaco(letras[a].c)) a += 1;
    while (b >= a && ehEspaco(letras[b].c)) b -= 1;
    if (b < a) continue;
    // pegou metade de uma palavra: vale a palavra inteira
    const dePalavra = (l) => /[\p{L}\p{N}]/u.test(l?.c || '');
    while (a > 0 && dePalavra(letras[a]) && dePalavra(letras[a - 1])) a -= 1;
    while (b < letras.length - 1 && dePalavra(letras[b]) && dePalavra(letras[b + 1])) b += 1;
    alvos.push({ p, titulo, letras, a, b });
  }
  if (!alvos.length) return null;

  const campo = CAMPO[tipo];
  const jaTinha = campo && alvos.every(({ letras, a, b }) => letras.slice(a, b + 1).every((l) => l[campo] || ehEspaco(l.c)));
  let fora = '';
  let ate = 0;
  let novoIni = null;
  let novoFim = 0;
  for (const { p, titulo, letras, a, b } of alvos) {
    for (let i = a; i <= b; i++) {
      if (campo) letras[i][campo] = !jaTinha;
      else Object.assign(letras[i], vazias());
    }
    fora += texto.slice(ate, p.ini);
    fora += tipo === 'limpar' ? '' : titulo;
    const escrito = escreverLetras(letras);
    // a seleção continua no mesmo trecho, para o segundo clique na marca desfazer
    const pos = lerLetras(escrito);
    if (novoIni == null) novoIni = fora.length + (pos[a]?.pos ?? 0);
    novoFim = fora.length + (b >= 0 ? pos[b].pos + 1 : escrito.length);
    fora += escrito;
    ate = p.fim;
  }
  return { texto: fora + texto.slice(ate), ini: novoIni, fim: novoFim, marcou: Boolean(campo) && !jaTinha };
}

const SO_ROTULO = /^#*\s*(?:(?:t[óo]pico|subt[óo]pico|item|cap[íi]tulo|se[çc][ãa]o|t[íi]tulo|parte|unidade|m[óo]dulo)\s+[\d.,]+|\d+(?:\.\d+)+)[\s.:–-]*$/i;
const semFim = (t) => t.replace(/[\s.,;:–-]+$/, '').trim();
const maiuscula = (t) => t.replace(/^([^\p{L}\p{N}]*)(\p{Ll})/u, (_, a, l) => a + l.toUpperCase());

/**
 * Transforma o trecho selecionado em título de tópico, num parágrafo só dele. Sem seleção,
 * vale o parágrafo onde está o cursor. Se logo antes houver um "Tópico 4.1" sem nome, o
 * trecho vira o nome dele. Num tópico já marcado, desmarca.
 */
export function marcarTopico(texto, ini, fim) {
  const pars = paragrafosEm(texto);
  const tocados = pars.filter((p) => p.ini <= Math.max(ini, fim - 1) && p.fim >= ini);
  if (!tocados.length) return null;
  const primeiro = tocados[0];
  const ultimo = tocados[tocados.length - 1];
  const inteiro = texto.slice(primeiro.ini, primeiro.fim);
  if (tocados.length === 1 && /^\s*#/.test(inteiro)) {
    const limpo = inteiro.replace(/^\s*#+\s*/, '');
    return { texto: texto.slice(0, primeiro.ini) + limpo + texto.slice(primeiro.fim), ini: primeiro.ini, fim: primeiro.ini + limpo.length, marcou: false };
  }
  let a = ini;
  let b = fim;
  if (a === b) {
    a = primeiro.ini;
    b = primeiro.fim;
  }
  while (a > primeiro.ini && !ehEspaco(texto[a - 1])) a -= 1;
  while (b < ultimo.fim && !ehEspaco(texto[b]) && !ehEspaco(texto[b - 1])) b += 1;

  const partes = texto.slice(a, b).split(/\n\s*\n/).map((t) => semFim(semMarcas(t).replace(/\s+/g, ' '))).filter(Boolean);
  if (!partes.length) return null;
  let antes = texto.slice(0, a).trimEnd();
  // "Tópico 4.1" ficou sozinho no parágrafo de cima: este é o nome dele
  const pAntes = paragrafosEm(antes).pop();
  const acima = antes.slice(pAntes.ini);
  if (SO_ROTULO.test(acima) && !SO_ROTULO.test(partes[0])) {
    partes.unshift(semFim(acima.replace(/^\s*#+\s*/, '')));
    antes = antes.slice(0, pAntes.ini).trimEnd();
  }
  const titulo = SO_ROTULO.test(partes[0]) && partes.length > 1
    ? `${partes[0]} – ${maiuscula(partes.slice(1).join(' '))}`
    : maiuscula(partes.join(' '));
  const depois = maiuscula(texto.slice(b).replace(/^[\s.,;:–-]+/, ''));
  const inicio = antes ? `${antes}\n\n` : '';
  const linha = `# ${titulo}`;
  return {
    texto: [inicio + linha, depois].filter(Boolean).join('\n\n'),
    ini: inicio.length, fim: inicio.length + linha.length, marcou: true,
  };
}
