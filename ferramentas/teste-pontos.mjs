// Confere os pontos da lista ("número um" → I) e a correção do texto durante a pausa.
// Rodar na pasta do projeto:  node ferramentas/teste-pontos.mjs

import { arrumarDitado } from '../src/lib/ditado.js';
import { marcarPonto } from '../src/lib/pontos.js';
import { arrumarTrecho, deixouAberto } from '../src/lib/vozLeitura.js';
import { lerTopico, organizarParagrafos, trechosDoTexto } from '../src/lib/textoLeitura.js';

let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};

// o mesmo caminho da leitura de verdade: cada fala vira um trecho
function ler(falas, comeco = [], passo = 1000) {
  const trechos = [...comeco];
  for (const f of falas) {
    const antes = trechos.slice(-20).map((t) => t.texto).join(' ');
    const r = arrumarDitado(f, undefined, antes);
    trechos.push({ texto: arrumarTrecho(r.texto, { continuacao: deixouAberto(trechos[trechos.length - 1]?.texto) }), em: (trechos.length + 1) * passo });
  }
  return trechos;
}
const pronto = (falas, passo) => organizarParagrafos('', ler(falas, [], passo));

// ---------- números viram romanos, um parágrafo para cada
const LISTA = 'São fundamentos.\n\n__**I**__ – a soberania.\n\n__**II**__ – a cidadania.';
conferir('número um, com o texto na mesma fala', pronto(['são fundamentos', 'número um a soberania', 'número dois a cidadania']), LISTA);
conferir('número 1 em algarismo', pronto(['são fundamentos', 'número 1 a soberania', 'Número 2 a cidadania']), LISTA);
conferir('com pausa depois do número', pronto(['são fundamentos', 'número um', 'a soberania', 'número dois', 'a cidadania']), LISTA);
conferir('com pausa longa', pronto(['são fundamentos', 'número um', 'a soberania', 'número dois', 'a cidadania'], 9000), LISTA);
conferir('tudo numa fala só', pronto(['são fundamentos número um a soberania número dois a cidadania']),
  'São fundamentos\n\n__**I**__ – a soberania\n\n__**II**__ – a cidadania.');
conferir('número quatorze', pronto(['número quatorze a defesa']), '__**XIV**__ – a defesa.');

// ---------- ordinais e letras
conferir('primeiro e segundo com pausa', pronto(['primeiro', 'a soberania', 'segundo', 'a cidadania', 'terceiro a dignidade']),
  '__**Primeiro**__, a soberania.\n\n__**Segundo**__, a cidadania.\n\n__**Terceiro**__, a dignidade.');
conferir('primeiro com vírgula ditada', pronto(['primeiro vírgula a soberania', 'segundo vírgula a cidadania']),
  '__**Primeiro**__, a soberania.\n\n__**Segundo**__, a cidadania.');
conferir('letra a, letra b', pronto(['letra A soberania', 'letra b', 'cidadania']), '__**a)**__ soberania.\n\n__**b)**__ cidadania.');

// ---------- texto comum fica como está
for (const f of ['O número um da lista.', 'A Lei número 8 de 1990.', 'Tópico número 1 conceito.', 'Primeiro turno das eleições.',
  'Segundo a doutrina, vale a regra.', 'Segundo o STF, vale.', 'Número de casos.', 'O primeiro, o segundo e o terceiro.',
  'Em número dois do rol.', 'A súmula vinculante número 11 vale.', 'Número 1.500 do processo.', 'A letra a é bonita.', 'Quarto poder.']) {
  conferir(`intacto: ${f}`, arrumarDitado(f, { autores: false }).texto.includes('__'), false);
}
conferir('alínea citada não vira ponto', arrumarDitado('o artigo 5 inciso 3 letra a da Constituição').texto, 'o artigo 5º inciso III a) da Constituição');
conferir('segundo depois de primeiro, sem pausa', ler(['primeiro a lei', 'segundo a doutrina vale'])[1].texto, 'Segundo a doutrina vale.');
conferir('ponto não é tópico', lerTopico('__**Primeiro**__, dois requisitos'), null);
conferir('desligado não mexe', arrumarDitado('número um a soberania', { pontos: false }).texto, 'número um a soberania');
conferir('arrumar duas vezes dá o mesmo', arrumarDitado(LISTA).texto, LISTA);
conferir('organizar de novo dá o mesmo', organizarParagrafos(LISTA), LISTA);
conferir('tópico, nome e pontos', pronto(['tópico 4.1', 'fundamentos', 'número um', 'a soberania']), 'Tópico 4.1 – Fundamentos\n\n__**I**__ – a soberania.');
conferir('tópico seguido de ponto não vira nome', pronto(['tópico 4.1', 'número um a soberania']), 'Tópico 4.1\n\n__**I**__ – a soberania.');

// ---------- marcar à mão
conferir('marcar número um', marcarPonto('Ver número um, a soberania.', 4, 13).texto, 'Ver __**I**__ – a soberania.');
const m = marcarPonto('Segundo a cidadania.', 0, 7);
conferir('marcar segundo', m.texto, '__**Segundo**__ a cidadania.');
conferir('clicar de novo desmarca', marcarPonto(m.texto, m.ini, m.fim).texto, 'Segundo a cidadania.');

// ---------- corrigir na pausa e continuar
const lido = ler(['tópico 4.1', 'mutação', 'a constituição muda sem mudar o texto', 'papai olha o meu desenho']);
const texto = organizarParagrafos('', lido);
conferir('a conversa entrou', texto.includes('papai olha') || texto.includes('Papai olha'), true);
const limpo = texto.replace(' Papai olha o meu desenho.', '');
const base = trechosDoTexto(limpo, lido, 5000);
conferir('abrir e não mudar dá o mesmo texto', organizarParagrafos('', trechosDoTexto(texto, lido, 5000)), texto);
conferir('apaga e continua no mesmo parágrafo', organizarParagrafos('', ler(['ela é informal'], base)),
  'Tópico 4.1 – Mutação\n\nA constituição muda sem mudar o texto. Ela é informal.');
conferir('frase cortada no meio continua', organizarParagrafos('', ler(['o texto escrito'], trechosDoTexto('A constituição muda sem mudar', [], 5000))),
  'A constituição muda sem mudar o texto escrito.');
conferir('linha em branco no fim abre outro parágrafo', organizarParagrafos('', ler(['ela é informal'], trechosDoTexto('A constituição muda.\n\n', [], 5000))),
  'A constituição muda.\n\nEla é informal.');
conferir('a contagem segue depois da pausa', organizarParagrafos('', ler(['número dois', 'a cidadania'], trechosDoTexto('__**I**__ – a soberania.', [], 5000))),
  '__**I**__ – a soberania.\n\n__**II**__ – a cidadania.');
conferir('apagou tudo', trechosDoTexto('  ', lido), []);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
