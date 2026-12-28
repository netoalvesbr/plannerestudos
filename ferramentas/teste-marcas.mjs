// Confere as marcas do texto lido (tópico, autor, amarelo, sublinhado) e o nome do tópico
// dito depois de uma pausa.
// Rodar na pasta do projeto:  node ferramentas/teste-marcas.mjs

import { marcarTopico, marcarTrecho, pedacosDoTexto, semMarcas } from '../src/lib/marcas.js';
import { corrigirRepeticoes, juntarTrechosDeTopico, lerTopico, organizarParagrafos } from '../src/lib/textoLeitura.js';
import { arrumarDitado } from '../src/lib/ditado.js';

let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};
const sel = (texto, trecho, f, tipo) => {
  const i = texto.indexOf(trecho);
  return f(texto, i, i + trecho.length, tipo);
};

// ---------- tópico com pausa
const longa = 'A interpretação conforme a Constituição é a técnica pela qual o intérprete escolhe o sentido compatível com ela.';
conferir('nome dito depois da pausa volta para o tópico',
  organizarParagrafos(`Tópico 4.1.\n\nInterpretação conforme a Constituição.\n\n${longa}`),
  `Tópico 4.1 – Interpretação conforme a Constituição\n\n${longa}`);
conferir('nome e texto no mesmo parágrafo', organizarParagrafos(`Tópico 4.1\n\nInterpretação conforme. ${longa}`), `Tópico 4.1 – Interpretação conforme\n\n${longa}`);
conferir('frase comprida não vira nome', organizarParagrafos(`Tópico 4.1\n\n${longa}`), `Tópico 4.1\n\n${longa}`);
conferir('dois tópicos seguidos', organizarParagrafos('Tópico 4\n\nTópico 4.1'), 'Tópico 4\n\nTópico 4.1');
const tr = [{ texto: 'Tópico 4.1.', em: 1000 }, { texto: 'Interpretação conforme a Constituição.', em: 9000 }, { texto: longa, em: 15000 }];
conferir('com a hora de cada fala', organizarParagrafos('', tr), `Tópico 4.1 – Interpretação conforme a Constituição\n\n${longa}`);
conferir('trechos ao vivo', juntarTrechosDeTopico(tr).map((t) => t.texto), ['Tópico 4.1 – Interpretação conforme a Constituição.', longa]);

// ---------- marcar tópico
const T = `Texto anterior.\n\nTópico 4.1\n\nInterpretação conforme a Constituição a interpretação conforme é uma técnica.`;
conferir('seleção vira o nome do tópico de cima', sel(T, 'Interpretação conforme a Constituição', marcarTopico).texto,
  'Texto anterior.\n\n# Tópico 4.1 – Interpretação conforme a Constituição\n\nA interpretação conforme é uma técnica.');
conferir('dois parágrafos selecionados viram um título', sel('Tópico 4.1.\n\nPoder constituinte.\n\nTexto.', 'Tópico 4.1.\n\nPoder constituinte.', marcarTopico).texto,
  '# Tópico 4.1 – Poder constituinte\n\nTexto.');
conferir('cursor sem seleção: o parágrafo inteiro', marcarTopico('Antes.\n\nMutação constitucional.\n\nDepois.', 12, 12).texto, 'Antes.\n\n# Mutação constitucional\n\nDepois.');
const m1 = marcarTopico('Mutação constitucional', 0, 0);
conferir('marcar de novo desmarca', marcarTopico(m1.texto, m1.ini, m1.fim).texto, 'Mutação constitucional');
conferir('título sem número sobrevive ao reabrir o editor', organizarParagrafos('# Mutação constitucional\n\nTexto.'), '# Mutação constitucional\n\nTexto.');
conferir('"Um conceito" não vira número', lerTopico('# Um conceito aberto').titulo, 'Um conceito aberto');
conferir('título comprido marcado à mão não é cortado', lerTopico(`# ${longa}`).resto, null);
conferir('# numa linha sem espaço em branco', organizarParagrafos('Texto.\n# Título\nMais texto.'), 'Texto.\n\n# Título\n\nMais texto.');

// ---------- amarelo, sublinhado, autor
const P = 'O poder constituinte é inicial, segundo Fulano de Tal.';
const am = sel(P, 'poder constituinte', marcarTrecho, 'amarelo');
conferir('grifa', am.texto, 'O ==poder constituinte== é inicial, segundo Fulano de Tal.');
conferir('grifar de novo tira', marcarTrecho(am.texto, am.ini, am.fim, 'amarelo').texto === P || sel(am.texto, 'poder constituinte', marcarTrecho, 'amarelo').texto === P, true);
conferir('metade da palavra vale a palavra', sel(P, 'nstitui', marcarTrecho, 'sublinhado').texto, 'O poder __constituinte__ é inicial, segundo Fulano de Tal.');
conferir('marca autor', sel(P, 'Fulano de Tal', marcarTrecho, 'autor').texto, 'O poder constituinte é inicial, segundo **Fulano de Tal**.');
const dois = sel(am.texto, 'constituinte== é inicial', marcarTrecho, 'sublinhado').texto;
conferir('marcas que se cruzam ficam encaixadas', dois, 'O ==poder __constituinte__==__ é inicial__, segundo Fulano de Tal.');
conferir('e aparecem certas', pedacosDoTexto(dois).filter((x) => x.sublinhado).map((x) => x.texto).join(''), 'constituinte é inicial');
conferir('tirar marcas', marcarTrecho(dois, 0, dois.length, 'limpar').texto, P);
conferir('dois parágrafos, cada um com a sua marca', marcarTrecho('Um a.\n\nDois b.', 0, 14, 'amarelo').texto, '==Um a.==\n\n==Dois b.==');
conferir('sinal solto é texto', pedacosDoTexto('a == b').map((x) => x.texto).join(''), 'a == b');
conferir('copiar sai limpo', semMarcas('# Título\n\n==a __b__== **c**'), 'Título\n\na b c');

// ---------- as marcas sobrevivem aos outros botões do editor
conferir('arrumar o ditado', arrumarDitado('veja o ==inciso 40 do artigo 5== hoje').texto, 'veja o ==inciso XL do artigo 5º== hoje');
conferir('autor dentro do grifo', arrumarDitado('para ==Pinto Ferreira== a norma').texto, 'para ==**Pinto Ferreira**== a norma');
conferir('tirar repetições', corrigirRepeticoes('O ==direito de de defesa== vale.').texto, 'O ==direito de defesa== vale.');
const muitas = `==${Array.from({ length: 8 }, (_, i) => `Frase número ${i} com algum texto.`).join(' ')}==`;
const org = organizarParagrafos(muitas);
conferir('grifo que atravessa parágrafos continua inteiro', org.split('\n\n').every((p) => pedacosDoTexto(p).every((x) => x.amarelo)), true);
conferir('organizar duas vezes dá o mesmo', organizarParagrafos(org), org);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
