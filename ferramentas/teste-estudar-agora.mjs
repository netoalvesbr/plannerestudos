// Confere o caminho "Estudar agora" e a voz: node ferramentas/teste-estudar-agora.mjs
import assert from 'node:assert/strict';
import aulaPenal from '../src/data/estudos/lei-penal-no-tempo.js';
import { aulasDaSessao, proximoBloco, questoesDaSessao, resumoDaAula } from '../src/lib/estudarAgora.js';
import { comHoraDeInicio, configPadrao, gerarCronograma, gerarRevisoes } from '../src/lib/cronograma.js';
import { emTrechos, filaDaAula, textoFalado } from '../src/lib/ouvir.js';

const s = { data: '2026-12-20', ini: '19:00', disciplina: 'Direito Penal', tema: 'Aplicação da lei penal; Crimes contra a pessoa', itens: ['Aplicação da lei penal', 'Crimes contra a pessoa'], tipo: 'estudo' };
assert.equal(aulasDaSessao([aulaPenal], s).length, 1);
assert.equal(aulasDaSessao([aulaPenal], { ...s, itens: ['Crimes contra o patrimônio'] }).length, 0);
assert.equal(aulasDaSessao([aulaPenal], { ...s, disciplina: 'Informática' }).length, 0);
assert.equal(aulasDaSessao([aulaPenal], { ...s, itens: ['Visão geral da disciplina e questões'] }).length, 1);
assert.equal(resumoDaAula(aulaPenal.conteudo).length, 1);

const qs = [
  { uid: 'a', materia: 'Direito Penal', assunto: 'Tentativa' },
  { uid: 'b', materia: 'Direito Penal', assunto: 'Aplicação da lei penal no espaço' },
  { uid: 'c', materia: 'Informática', assunto: 'Aplicação da lei penal' },
  { uid: 'd', materia: 'Direito Penal', assunto: 'Aplicação da lei penal' },
  { uid: 'e', materia: 'Direito Penal', assunto: 'Aplicação da lei penal', anulada: true },
];
assert.deepEqual(questoesDaSessao(qs, { d: ['A', 1, 1, 1] }, s), { uids: ['b', 'a'], doTema: 1 });

// revisões: sem data de conclusão, contam do dia planejado; com data, do dia em que concluiu
const cfg = { revisoes: [1, 7, 30], fim: '2027-01-15' };
const datas = (f) => gerarRevisoes([s], cfg, f).map((r) => r.data);
assert.deepEqual(datas({}), ['2026-12-21', '2026-12-27']);
assert.deepEqual(datas({ '2026-12-20#19:00': 1 }), ['2026-12-21', '2026-12-27']); // marcado antes da novidade: não muda
assert.deepEqual(datas({ '2026-12-20#19:00': '2026-12-31' }), ['2027-01-01', '2027-01-07']);

const b = (data) => ({ ...s, data });
const lista = [b('2026-12-29'), b('2026-12-30'), b('2026-12-31'), b('2027-01-02')];
assert.equal(proximoBloco(lista, {}, '2026-12-31').data, '2026-12-31');
assert.equal(proximoBloco(lista, { '2026-12-31#19:00': 1 }, '2026-12-31').data, '2026-12-30');

// o bloco de hoje não some depois da hora, e o primeiro dia fica igual depois de criado
const hoje = new Date().toLocaleDateString('sv-SE');
const dia = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE');
const base = { ...configPadrao(dia(40)), dias: [0, 1, 2, 3, 4, 5, 6], janelas: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, ['00:00', '23:00']])) };
const dis = [{ nome: 'X', topicos: ['1', '2', '3'] }];
const deHoje = (c) => gerarCronograma(c, dis).filter((x) => x.data === hoje).length;
assert.equal(deHoje({ ...base, inicio: dia(-3) }), 23);
assert.equal(deHoje({ ...base, inicio: hoje, inicioMin: 600 }), 13);
assert.equal(comHoraDeInicio({ inicio: hoje }, { inicio: hoje, inicioMin: 5 }).inicioMin, 5);
assert.equal(comHoraDeInicio({ inicio: dia(2), inicioMin: 5 }).inicioMin, undefined);

assert.equal(textoFalado('**Art. 5º, XL** da CF'), 'artigo 5º, inciso 40 da Constituição Federal');
assert.equal(textoFalado('art. 2º, § 1º, do CP'), 'artigo 2º, parágrafo 1º, do Código Penal');
const longo = 'palavra '.repeat(80).trim();
assert.ok(emTrechos(longo).every((t) => t.length <= 180));
assert.equal(emTrechos(longo).join(' '), longo);
const fila = filaDaAula([{ titulo: '1. Regra', itens: ['Texto.', { tipo: 'pergunta', titulo: '', linhas: ['Pode?', '---', 'Sim.'] }] }], { pergunta: 'Pergunta' });
assert.deepEqual(fila.map((f) => f.texto), ['Regra.', 'Texto.', 'Pergunta.', 'Pode?', 'Resposta.', 'Sim.']);
console.log('✓ estudar agora');

// aulas da plataforma: índice igual ao arquivo, caixas fechadas e um resumo em cada uma
const { AULAS_BASE } = await import('../src/data/estudos/index.js');
for (const a of AULAS_BASE) {
  const x = (await a.carregar()).default;
  assert.deepEqual([x.id, x.materia, x.topico], [a.id, a.materia, a.topico]);
  assert.equal(resumoDaAula(x.conteudo).length, 1, a.id);
  assert.equal((x.conteudo.match(/^:::\w/gm) || []).length, (x.conteudo.match(/^:::$/gm) || []).length, a.id);
  const bloco = { disciplina: a.materia, tema: a.topico, itens: [a.topico] };
  assert.equal(aulasDaSessao(AULAS_BASE, bloco)[0].id, a.id);
}
console.log(`✓ ${AULAS_BASE.length} aulas prontas`);
