// Confere o resumo diário da leitura em voz alta.
// Rodar na pasta do projeto:  node ferramentas/teste-diario.mjs

process.env.TZ = 'America/Rio_Branco';
const { diaLocal, diasDaLeitura, horasMin, lidoEm, lidoPorDia, somarNoDia } = await import('../src/lib/diarioLeitura.js');

let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};

conferir('23h22 no Acre ainda é o mesmo dia', diaLocal('2026-12-04T04:22:00Z'), '2026-12-03');
conferir('leitura antiga conta no dia em que começou', diasDaLeitura({ criado_em: '2026-12-04T04:22:00Z', segundos: 106 }), { '2026-12-03': 106 });
const L = [
  { criado_em: '2026-12-28T14:47:00Z', segundos: 3477 }, { criado_em: '2026-12-28T18:08:00Z', segundos: 617 },
  { criado_em: '2026-12-28T18:49:00Z', segundos: 919 }, { criado_em: '2026-12-28T19:48:00Z', segundos: 4273 },
  { criado_em: '2026-12-26T13:46:00Z', segundos: 3 },
  { criado_em: '2026-12-22T02:28:00Z', segundos: 4186, dias: { '2026-12-21': 3586, '2026-12-22': 600 } },
];
const d = lidoPorDia(L);
conferir('soma por dia, separa a continuada e ignora 3 segundos', d,
  [{ dia: '2026-12-28', seg: 9286, leituras: 4 }, { dia: '2026-12-22', seg: 600, leituras: 1 }, { dia: '2026-12-21', seg: 3586, leituras: 1 }]);
const hoje = new Date('2026-12-28T22:00:00Z');
conferir('7 dias contam o de hoje', lidoEm(d, 7, hoje), 9886);
conferir('8 dias', lidoEm(d, 8, hoje), 13472);
conferir('horas', [9286, 1500, 3600, 59].map(horasMin), ['2h34', '25 min', '1h00', '0 min']);
conferir('soma e devolve silêncio', somarNoDia(somarNoDia({ a: 5 }, 10, 'b'), -6, 'b'), { a: 5, b: 4 });
conferir('nunca fica negativo', somarNoDia({}, -6, 'b'), { b: 0 });
conferir('sem leituras', lidoPorDia([]), []);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
