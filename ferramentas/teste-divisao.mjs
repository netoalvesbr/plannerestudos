// Confere a divisão por título e capítulo, o sumário em duas colunas e o apagar de tópico.
// Rodar na pasta do projeto:  node ferramentas/teste-divisao.mjs

import { registerHooks } from 'node:module';

// sumarioPdf.js importa o pdf.js, que só existe no navegador; aqui testamos a parte sem ele
registerHooks({
  resolve: (nome, ctx, seguir) => (nome === 'pdfjs-dist' || nome.endsWith('/pdf.js')
    ? { url: 'data:text/javascript,export const prepararPdf=()=>{};export const Util={}', shortCircuit: true } : seguir(nome, ctx)),
});
const { agruparLinhas, emendarTexto, itensDaFolha, separarColunas } = await import('../src/lib/sumarioPdf.js');
const { acharCapitulo, agruparLeituras, capitulosDo, colunasMisturadas, lerDivisao } = await import('../src/lib/divisao.js');
const { semTopico } = await import('../src/lib/textoLeitura.js');
const { faixaDe } = await import('../src/lib/sumario.js');

let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};

// ---------- página de sumário com duas colunas (largura 600)
const pontos = ' ..................... ';
const coluna = (x0, linhas) => linhas.map(([t, recuo = 0], i) => ({ x: x0 + recuo, w: 225 - recuo, base: 100 + i * 14, alt: 10, s: t }));
const ESQ = [
  ['TÍTULO I', 90], ['TEORIA DA CONSTITUIÇÃO', 50],
  [`CAPÍTULO V – NORMAS CONSTITUCIO-`], [`NAIS${pontos}233`], [`1. Conceito${pontos}233`],
  [`9.3. Classificação de José Afonso da Silva${pontos}272`, 10], [`10. Retroatividade das normas${pontos}283`],
  ['CAPÍTULO VI – HERMENÊUTICA CONSTI-'], [`TUCIONAL${pontos}289`], [`1. Breve panorama histórico${pontos}289`],
];
const DIR = [
  [`4.1. Princípios de interpretação${pontos}310`, 10], [`4.2.2. Método tópico-problemático (tópica)${pontos}329`, 20],
  [`4.2.5. Método normativo-estruturante${pontos}333`, 20], [`9. Quadro Sinóptico${pontos}386`],
  [`CAPÍTULO VII – HISTÓRICO DAS CONSTITUIÇÕES${pontos}391`], [`1. A Constituição de 1824${pontos}393`],
  ['TÍTULO II', 90], ['DIREITOS FUNDAMENTAIS', 50], [`CAPÍTULO VIII – TEORIA GERAL${pontos}437`], [`1. Origem${pontos}437`],
];
const pagina = [...coluna(60, ESQ), ...coluna(320, DIR)];
const cols = separarColunas(pagina, 600);
conferir('acha as duas colunas', cols.length, 2);
const itens = cols.flatMap((c) => itensDaFolha(agruparLinhas(c)));
conferir('títulos sem página entram', itens.filter((i) => i.pagina == null).map((i) => i.titulo), ['TÍTULO I TEORIA DA CONSTITUIÇÃO', 'TÍTULO II DIREITOS FUNDAMENTAIS']);
conferir('capítulos', capitulosDo(itens).map((c) => [c.titulo, c.capitulo, c.pagina]), [
  ['Título I – Teoria da constituição', 'Capítulo V – Normas constitucionais', 233],
  ['Título I – Teoria da constituição', 'Capítulo VI – Hermenêutica constitucional', 289],
  ['Título I – Teoria da constituição', 'Capítulo VII – Histórico das constituições', 391],
  ['Título II – Direitos fundamentais', 'Capítulo VIII – Teoria geral', 437],
]);
const umaCol = Array.from({ length: 12 }, (_, i) => [
  { x: 60, w: 200, base: 100 + i * 14, alt: 10, s: `${i + 1}. Assunto do livro` }, { x: 265, w: 240, base: 100 + i * 14, alt: 10, s: '..............' },
  { x: 510, w: 20, base: 100 + i * 14, alt: 10, s: `${10 + i}` }]).flat();
conferir('uma coluna só continua inteira', separarColunas(umaCol, 600).length, 1);
conferir('uma coluna: itens', itensDaFolha(agruparLinhas(umaCol)).length, 12);
conferir('hífen de quebra', [emendarTexto('CONSTI-', 'TUCIONAL'), emendarTexto('Aplica-', 'ção'), emendarTexto('HISTÓRICO-', '-EVOLUTIVO'), emendarTexto('de', 'fato')],
  ['CONSTITUCIONAL', 'Aplicação', 'HISTÓRICO-EVOLUTIVO', 'de fato']);
conferir('sumário misturado é percebido', colunasMisturadas(['CAPÍTULO I ....... 49 6.4. Dúctil', '1. Conceito ...... 49 7. Estrutura', 'a ..... 80 b'].map((titulo) => ({ titulo }))), true);
conferir('sumário bom não é acusado', colunasMisturadas(itens), false);
conferir('página do capítulo', faixaDe(itens, itens.findIndex((i) => /VI –/.test(i.titulo))).ini, '289');

// ---------- descobrir o capítulo da leitura
const cap = (dados) => acharCapitulo(itens, dados)?.numero ?? null;
conferir('pelos tópicos lidos', cap({ texto: 'Tópico 4.2.2 método tópico problemático a tópica é uma técnica.\n\nTópico 4.2.5 – Método normativo estruturante\n\nTexto.' }), 6);
conferir('por outro capítulo', cap({ texto: 'Tópico 9.3 – Classificação das normas constitucionais de José Afonso da Silva\n\nTexto.' }), 5);
conferir('texto corrido do salvamento automático', cap({ texto: 'Fim do tópico. Tópico 4.2.5 método normativo estruturante. O método parte da concepção de que a norma.' }), 6);
conferir('dito em voz alta', cap({ texto: 'Capítulo 6\n\nHermenêutica constitucional.' }), 6);
conferir('pela página', cap({ texto: 'Sem tópico.', pagina: '395' }), 7);
conferir('número igual com nome diferente não basta', cap({ texto: 'Tópico 4.1 – Regime dos servidores\n\nTexto.' }), null);
conferir('ler "Capítulo 6"', lerDivisao('Capítulo 6').rotulo, 'Capítulo VI');
conferir('ler "capítulo sexto"', lerDivisao('capítulo sexto').numero, 6);
conferir('"Título de crédito" não é divisão', lerDivisao('Título de crédito'), null);

const S = { livro: { obra: 'Livro', itens } };
const L = (id, extra) => ({ id, obra: 'Livro', materia: 'Direito Constitucional', texto: '', ...extra });
const g = agruparLeituras([
  L(1, { texto: 'Tópico 4.2.5 – Método normativo estruturante\n\nA.' }), L(2, { titulo: 'Título 1', capitulo: 'Capítulo 6' }),
  L(3, { texto: 'Conversa.' }), L(4, { texto: 'Tópico 9.3 – Classificação de José Afonso da Silva\n\nB.' }),
  L(5, { obra: 'Outro nome', texto: 'Tópico 4.2.2 – Método tópico problemático\n\nTópico 4.2.5 – Método normativo estruturante' }),
], S);
conferir('agrupa, junta o escrito à mão e o do sumário', g.map((x) => [x.capitulo, x.leituras.map((l) => l.id)]),
  [['Capítulo VI – Hermenêutica constitucional', [1, 2, 5]], ['Capítulo V – Normas constitucionais', [4]], ['', [3]]]);

// ---------- apagar um tópico
const T = 'Início.\n\nTópico 4.2.4 – Método científico\n\nA.\n\nB.\n\nTópico 4 – O cheiro da comida\n\nTópico 4.2.5 – Método normativo\n\nC.';
conferir('apaga o tópico sem texto', semTopico(T, 1), { texto: T.replace('Tópico 4 – O cheiro da comida\n\n', ''), titulo: 'Tópico 4 – O cheiro da comida', palavras: 0 });
conferir('apaga o tópico com o texto', semTopico(T, 0).texto, 'Início.\n\nTópico 4 – O cheiro da comida\n\nTópico 4.2.5 – Método normativo\n\nC.');
conferir('apaga o último', semTopico(T, 2).texto.endsWith('comida'), true);
conferir('não existe', semTopico(T, 9), null);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
