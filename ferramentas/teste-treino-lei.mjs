// Confere o treino de lei seca: node ferramentas/teste-treino-lei.mjs [lei.json ...]
// (cada arquivo opcional é a lista "itens" de uma lei, como fica na tabela leis_texto)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artigosParaTreinar, contarTreinosHoje, depoisDoTreino, leisParaTreinarHoje, MAX_LACUNAS, montarTreino } from '../src/lib/treinoLei.js';
import { separarNotas } from '../src/lib/leiParser.js';

const art = (id, ...linhas) => ({ tipo: 'artigo', id, rotulo: id, linhas });
const certas = (a, r) => montarTreino('x', a, r)?.lacunas.map((l) => l.certa) || [];

function conferir(lei, a, rodada) {
  const t = montarTreino(lei, a, rodada);
  if (!t) return null;
  assert.ok(t.lacunas.length >= 1 && t.lacunas.length <= MAX_LACUNAS);
  for (const l of t.lacunas) {
    assert.equal(l.opcoes.filter((o) => o === l.certa).length, 1, `${lei} ${a.id}: a certa aparece uma vez`);
    assert.equal(new Set(l.opcoes.map((o) => o.toLowerCase())).size, l.opcoes.length, `${lei} ${a.id}: opções diferentes`);
    assert.ok(l.opcoes.length >= 2 && !l.opcoes.some((o) => /undefined|NaN/.test(o)), `${lei} ${a.id}: ${l.opcoes}`);
  }
  // remontando com as respostas certas, o texto volta a ser exatamente o da lei
  a.linhas.forEach((linha, i) => {
    const txt = t.linhas[i].partes.map((p) => (typeof p === 'number' ? t.lacunas[p].certa : p)).join('');
    assert.equal(txt, linha.startsWith('#') ? linha.slice(1) : separarNotas(linha).texto, `${lei} ${a.id} linha ${i}`);
  });
  return t;
}

assert.deepEqual(certas(art('a', 'Pena - reclusão, de 1 (um) a 4 (quatro) anos, e multa.')), ['reclusão', 'de 1 (um) a 4 (quatro) anos']);
assert.deepEqual(certas(art('b', 'O prazo é de 30 (trinta) dias, salvo motivo justificado.')), ['30 (trinta) dias', 'salvo']);
assert.deepEqual(certas(art('c', 'No prazo de vinte e quatro horas, o juiz decidirá.')), ['vinte e quatro horas']);
assert.deepEqual(certas(art('d', 'Multa de 2% (dois por cento) do valor.')), ['2% (dois por cento)']);
// número de lei, data e remissão não viram lacuna
assert.equal(montarTreino('x', art('e', 'Nos termos do art. 30 da Lei nº 8.112, de 11 de dezembro de 1990.')), null);
assert.equal(montarTreino('x', art('f', 'O salário mínimo e o ato de ofício.')), null);
// revogado, vetado, questionado no STF e artigo que altera outra lei ficam de fora
assert.equal(montarTreino('x', art('g', '§ 1º O prazo é de 30 dias. (Revogado pela Lei nº 1, de 2020)')), null);
assert.equal(montarTreino('x', art('h', 'O prazo é de 30 dias. (Vide ADI 1234)')), null);
assert.equal(montarTreino('x', art('i', 'O art. 5º passa a vigorar com a seguinte redação:', 'O prazo é de 30 dias.')), null);
// duas versões do mesmo parágrafo: nenhuma é treinada; incisos iguais em parágrafos diferentes, sim
assert.equal(montarTreino('x', art('j', 'Regra.', '§ 1º O prazo é de 30 dias.', '§ 1o O prazo é de 60 dias.')), null);
assert.equal(certas(art('k', '§ 1º Casos:', 'I - 30 dias;', '§ 2º Casos:', 'I - 60 dias.')).length, 2);
assert.deepEqual(artigosParaTreinar('x', [art('art5', 'Em 30 dias.'), art('art5_2', 'Em 60 dias.'), art('art6', 'Em 90 dias.')]).map((a) => a.id), ['art6']);
// a mesma rodada dá sempre o mesmo exercício
assert.deepEqual(montarTreino('x', art('b', 'Em 30 dias, salvo caso.'), 2), montarTreino('x', art('b', 'Em 30 dias, salvo caso.'), 2));

// volta em 1, 7 e 30 dias
const H = '2026-12-30';
let r = depoisDoTreino(undefined, false, H);
assert.deepEqual([r.cx, r.prox], [0, '2026-12-31']);
r = depoisDoTreino(r, true, '2026-12-31');
assert.deepEqual([r.cx, r.prox], [1, '2027-01-07']);
assert.equal(depoisDoTreino(r, true, '2027-01-01').prox, '2027-01-07'); // antes da hora não avança
r = depoisDoTreino(r, true, '2027-01-07');
assert.equal(r.prox, '2027-02-06');
assert.equal(depoisDoTreino(r, true, '2027-02-06').fim, 1);
assert.equal(depoisDoTreino(undefined, true, H).prox, '2027-01-06');
const tl = { cp: { a: { prox: H }, b: { prox: '2026-12-01' }, c: { prox: '2027-01-01' } }, cf: { z: { prox: '2026-01-01', fim: 1 } } };
assert.deepEqual(leisParaTreinarHoje(tl, H).map((x) => [x.lei, x.arts]), [['cp', ['b', 'a']]]);
assert.equal(contarTreinosHoje(tl, H), 2);

for (const arq of process.argv.slice(2)) {
  const itens = JSON.parse(readFileSync(arq, 'utf8')).filter((i) => i.tipo === 'artigo');
  const bons = artigosParaTreinar(arq, itens);
  let n = 0;
  for (const a of bons) for (const rod of [0, 1, 2]) n += conferir(arq, a, rod).lacunas.length;
  console.log(`✓ ${arq}: ${bons.length} de ${itens.length} artigos, ${n} lacunas conferidas`);
}
console.log('✓ treino de lei seca');
