// Confere quem recebe os treinos pagos da OAB (banco de mentira): node ferramentas/teste-oab-treinos.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import h from '../api/oab-treinos.js';

console.error = () => {};
const B = { completo: false, oab2: null, fora: '' };
globalThis.fetch = async (u, o) => {
  const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (B.fora && u.includes(B.fora)) return J({}, 500);
  if (u.includes('/auth/')) return J({}, o.headers.Authorization === 'Bearer boa' ? 200 : 403);
  return J(u.includes('plano_completo') ? B.completo : [{ oab2: B.oab2 }]);
};
const pedir = async (token) => {
  let out;
  await h({ method: 'GET', headers: token ? { authorization: `Bearer ${token}` } : {} }, { setHeader() {}, status(s) { this.s = s; return this; }, json(j) { out = { s: this.s, j }; } });
  return out;
};
const abertos = (r) => r.j.filter((t) => t.steps.length).map((t) => Number(t.n));
assert.equal((await pedir()).s, 401);
assert.equal((await pedir('falsa')).s, 401);
let r = await pedir('boa');
assert.equal(r.j.length, 70);
assert.deepEqual(abertos(r), [1, 2, 3]);
assert.ok(!JSON.stringify(r.j[9]).includes('EXCEL')); // trancado não leva nada do conteúdo
B.oab2 = { t: { 12: { pk: ['x'] }, 20: {} }, salvos: [{ n: 8 }] };
assert.deepEqual(abertos(await pedir('boa')), [1, 2, 3, 8, 12]);
B.completo = true; assert.equal(abertos(await pedir('boa')).length, 70);
B.fora = 'plano_completo'; assert.equal((await pedir('boa')).s, 503);
assert.ok(!existsSync(new URL('../public/dados/oab2fase-treinos.json', import.meta.url)));
console.log('✓ treinos da OAB protegidos');
