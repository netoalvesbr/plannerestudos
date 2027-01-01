// Confere que nada do aluno se perde ao salvar na conta: node ferramentas/teste-sincronia.mjs
import assert from 'node:assert/strict';
import { criarSincronia, igual, mesclar } from '../src/lib/sincronia.js';

console.warn = () => {};
// conta de mentira, com internet que cai
const novaConta = (dados) => ({ dados, v: dados ? 1 : 0, lerFalha: false, gravarFalha: false, gravacoes: 0 });
const copia = (x) => JSON.parse(JSON.stringify(x));
function aparelho(conta, guardado = null) {
  const a = { ls: guardado, recebeu: [] };
  a.s = criarSincronia({
    async ler() {
      if (conta.lerFalha) throw new Error('sem internet');
      return conta.dados && { dados: copia(conta.dados), versao: conta.v };
    },
    async gravar(d, v) {
      if (conta.gravarFalha) throw new Error('sem internet');
      if ((v ?? 0) !== conta.v) return null;
      conta.dados = copia(d); conta.v += 1; conta.gravacoes += 1;
      return conta.v;
    },
    guardar: (x) => { a.ls = copia(x); },
    aoReceber: (o, n) => a.recebeu.push(n),
  }, guardado || { prefs: {}, base: {} });
  return a;
}
const cheia = () => ({ tema: 'claro', seguindo: ['rfb', 'cd'], cronogramas: { cd: { cfg: { h: 2 }, feitos: { a: 1 } } } });

// 1. aparelho novo, a leitura falha e a pessoa troca o tema: a conta NÃO é apagada
{
  const c = novaConta(cheia()); c.lerFalha = true;
  const a = aparelho(c);
  assert.equal(await a.s.buscar(), false);
  assert.equal(await a.s.salvar({ tema: 'escuro' }), false);
  assert.deepEqual(c.dados, cheia());
  assert.equal(a.s.emDia(), false);
  c.lerFalha = false;
  assert.equal(await a.s.enviar(), true);
  assert.deepEqual(c.dados, { ...cheia(), tema: 'escuro' });
  assert.ok(igual(a.recebeu.at(-1), c.dados)); // a tela recebe o que faltava
}
// 2. marcou sem conexão e recarregou a página: a marcação sobe depois
{
  const c = novaConta(cheia());
  const a = aparelho(c); await a.s.buscar();
  c.gravarFalha = true;
  const p = copia(a.s.atuais()); p.cronogramas.cd.feitos.b = 1;
  assert.equal(await a.s.salvar(p), false);
  c.gravarFalha = false;
  const b = aparelho(c, a.ls);
  assert.equal(await b.s.buscar(), true);
  assert.deepEqual(c.dados.cronogramas.cd.feitos, { a: 1, b: 1 });
}
// 3. celular e computador abertos ao mesmo tempo: um não apaga o que o outro fez
{
  const c = novaConta(cheia());
  const a = aparelho(c); const b = aparelho(c);
  await a.s.buscar(); await b.s.buscar();
  const pa = copia(a.s.atuais()); pa.cronogramas.cd.feitos.x = 1; await a.s.salvar(pa);
  const pb = copia(b.s.atuais()); pb.cronogramas.cd.feitos.y = 1; delete pb.cronogramas.cd.feitos.a; pb.seguindo = ['cd']; await b.s.salvar(pb);
  assert.deepEqual(c.dados.cronogramas.cd.feitos, { x: 1, y: 1 }); // o "a" foi desmarcado de propósito
  assert.deepEqual(c.dados.seguindo, ['cd']);
}
// 4. quem já usava (cópia antiga no aparelho, sem base): a conta vale mais e nada some
{
  const c = novaConta(cheia());
  const a = aparelho(c, { prefs: { tema: 'escuro', soAqui: 1 } });
  c.lerFalha = true; await a.s.buscar();
  await a.s.salvar({ ...a.s.atuais(), notas: { q: 'oi' } });
  c.lerFalha = false;
  const b = aparelho(c, a.ls); await b.s.buscar();
  assert.deepEqual(c.dados, { ...cheia(), soAqui: 1, notas: { q: 'oi' } });
}
// 5. conta nova, e mudanças seguidas enquanto grava
{
  const c = novaConta(null);
  const a = aparelho(c); await a.s.buscar();
  assert.equal(c.gravacoes, 0);
  const r = await Promise.all([1, 2, 3].map((n) => a.s.salvar({ n })));
  assert.deepEqual(r, [true, true, true]);
  assert.deepEqual(c.dados, { n: 3 });
  const antes = c.gravacoes; await a.s.buscar();
  assert.equal(c.gravacoes, antes); // só conferir não grava de novo
}
// 6. detalhes da junção
assert.deepEqual(mesclar({ tempos: { d: { X: 60 } } }, { tempos: { d: { X: 90 } } }, { tempos: { d: { X: 100 } } }), { tempos: { d: { X: 130 } } });
assert.deepEqual(mesclar({ l: [{ h: 1 }] }, { l: [{ h: 1 }, { h: 2 }] }, { l: [{ h: 1 }, { h: 3 }] }), { l: [{ h: 1 }, { h: 3 }, { h: 2 }] });
assert.ok(igual({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 }));
console.log('✓ sincronia com a conta');
