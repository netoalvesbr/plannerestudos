// Confere a regra que decide o que é nome de autor na leitura em voz alta.
// Rodar na pasta do projeto:  node ferramentas/teste-autores.mjs
//
// Os cinco primeiros casos são trechos reais de uma leitura de 16/12/2026, em que a regra
// antiga marcava AIDS, Eddie, Heidi, Qual e Lemos como autores. Os quatro últimos garantem
// que os nomes de verdade continuam sendo reconhecidos.

import { destacarAutores } from '../src/lib/ditado.js';

const casos = [
  ['própria existência para AIDS e outros', 'AIDS não pode virar autor'],
  ['do mais para Eddie o conceito', 'Eddie sozinho não vira autor'],
  ['o todo. Para Heidi a norma', 'Heidi sozinha não vira autor'],
  ['maneira fundamental para Qual seria', 'Qual não vira autor'],
  ['como assunto conforme Lemos ensina', 'Lemos sozinho não vira autor'],
  ['segundo Jean-Jacques Rousseau o contrato', 'Rousseau continua sendo autor'],
  ['na visão de Pedro Lenza a norma', 'nome de dois termos continua'],
  ['segundo Kelsen a norma fundamental', 'nome curto conhecido continua'],
  ['conforme Pinto Ferreira ensina', 'nome da lista continua'],
];
let erros = 0;
for (const [frase, oque] of casos) {
  const r = destacarAutores(frase);
  const marcados = [...r.texto.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);
  const esperaMarca = /continua/.test(oque);
  const ok = esperaMarca ? marcados.length > 0 : marcados.length === 0;
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${oque.padEnd(38)} | marcou: ${marcados.join(', ') || '(nada)'}`);
}
console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
