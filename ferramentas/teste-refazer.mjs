// Confere as regras de refazer questões erradas: node ferramentas/teste-refazer.mjs
import assert from 'node:assert/strict';
import { bancaDesconta, depoisDaTentativa, notaLiquida, paraRefazerHoje, quandoVolta, situacaoRefazer, somarDiasIso } from '../src/lib/refazer.js';

const ts = new Date(2026, 11, 30, 23, 30).getTime();
const errada = ['A', 0, ts, 10];
assert.equal(somarDiasIso('2026-12-31', 1), '2027-01-01');
assert.equal(situacaoRefazer(['A', 1, ts, 1]), null);
assert.equal(situacaoRefazer(errada).prox, '2026-12-31');

// 1 → 7 → 30 dias → sai da lista
let s = depoisDaTentativa(errada, undefined, true, '2026-12-31');
assert.deepEqual([s.cx, s.prox], [1, '2027-01-07']);
s = depoisDaTentativa(errada, s, true, '2027-01-07');
assert.deepEqual([s.cx, s.prox], [2, '2027-02-06']);
const quase = s;
s = depoisDaTentativa(errada, s, true, '2027-02-06');
assert.equal(s.fim, 1);
assert.match(quandoVolta(s), /três revisões/);
// errou no meio: volta ao começo; também depois de já ter saído da lista
assert.deepEqual([depoisDaTentativa(errada, quase, false, '2027-02-06').cx, depoisDaTentativa(errada, quase, false, '2027-02-06').prox], [0, '2027-02-07']);
assert.equal(depoisDaTentativa(errada, s, false, '2027-03-01').fim, undefined);
// acertou antes da hora: não avança
const cedo = depoisDaTentativa(errada, undefined, true, '2026-12-30');
assert.deepEqual([cedo.cx, cedo.prox, cedo.ok], [0, '2026-12-31', 1]);

const qs = [{ uid: 'a', gabarito: 'B' }, { uid: 'b', gabarito: 'B' }, { uid: 'c', gabarito: 'B', anulada: true }, { uid: 'd', gabarito: 'B' }];
const r = { a: errada, b: ['A', 0, ts - 5 * 864e5, 1], c: errada, d: ['B', 1, ts, 1] };
assert.deepEqual(paraRefazerHoje(qs, r, {}, '2026-12-31'), ['b', 'a']);
assert.deepEqual(paraRefazerHoje(qs, r, {}, '2026-12-30'), ['b']);
assert.deepEqual(paraRefazerHoje(qs, r, { b: s }, '2027-12-31'), ['a']);

assert.equal(notaLiquida(18, 6), 12);
assert.equal(notaLiquida(2, 5), -3);
assert.ok(bancaDesconta('Cebraspe') && bancaDesconta('CESPE/CEBRASPE') && !bancaDesconta('FGV') && !bancaDesconta(''));
console.log('✓ refazer: tudo certo');
