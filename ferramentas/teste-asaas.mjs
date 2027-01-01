// Confere o aviso de pagamento com Asaas e banco de mentira (nada sai para a rede): node ferramentas/teste-asaas.mjs
import assert from 'node:assert/strict';

Object.assign(process.env, { ASAAS_API_KEY: 'x', ASAAS_WEBHOOK_TOKEN: 't'.repeat(32), SUPABASE_URL: 'http://banco', SUPABASE_SERVICE_ROLE_KEY: 'k' });
console.error = () => {};
const U = '11111111-1111-4111-8111-111111111111';
const B = {};
const zerar = () => Object.assign(B, { pag: new Map(), ass: null, plano: null, asaasFora: false, bancoFora: null, cobrancas: {}, assinatura: { id: 'sub_1', nextDueDate: '2027-03-01', status: 'ACTIVE' }, criados: 0 });
globalThis.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url));
  const J = (b, s = 200) => new Response(s === 204 ? null : JSON.stringify(b), { status: s });
  const post = o.method === 'POST' ? JSON.parse(o.body) : null;
  if (u.includes('api.asaas.com')) {
    if (B.asaasFora) return J({}, 503);
    if (u.includes('/checkouts')) { B.criados += 1; return J({ id: 'chk_9', link: 'http://pagar' }); }
    if (u.includes('/payments?')) return J({ data: Object.values(B.cobrancas).filter((c) => u.includes(`checkoutSession=${c.checkoutSession}&`)) });
    if (u.includes('/payments/')) { const c = B.cobrancas[u.split('/').pop()]; return c ? J(c) : J({}, 404); }
    return B.assinatura ? J(B.assinatura) : J({}, 404);
  }
  if (B.bancoFora && u.includes(B.bancoFora) && post) return J({}, 503);
  if (u.endsWith('/auth/v1/user')) return J({ id: U });
  if (u.includes('/admin/users/')) return u.endsWith(U) ? J({ id: U }) : J({}, 404);
  if (u.includes('/pagamentos')) {
    if (post) { B.pag.set(post.evento_id, post); return J({}, 201); }
    const e = B.pag.get(/eq\.([^&]+)/.exec(u)[1]);
    return J(e ? [{ user_id: e.user_id }] : []);
  }
  if (u.includes('/planos')) { if (!post) return J(B.plano ? [B.plano] : []); B.plano = post; return J({}, 201); }
  if (u.includes('/assinaturas')) {
    if (post) { B.ass = { ...B.ass, ...post }; return J({}, 201); }
    const [, campo, v] = /(\w+)=eq\.([^&]+)/.exec(u);
    return J(B.ass?.[campo] === v ? [B.ass] : []);
  }
  throw new Error(u);
};
const chamar = async (arquivo, req) => {
  const h = (await import(arquivo)).default;
  let out;
  const res = { setHeader() {}, status(s) { this.s = s; return this; }, json(j) { out = { s: this.s, ...j }; return this; } };
  await h({ method: 'POST', ...req }, res);
  return out;
};
const aviso = (body) => chamar('../api/asaas.js', { headers: { 'asaas-access-token': 't'.repeat(32) }, body });
const paga = (id, mais = {}) => { B.cobrancas[id] = { id, status: 'CONFIRMED', subscription: 'sub_1', checkoutSession: 'chk_1', externalReference: null, confirmedDate: '2027-02-01', ...mais }; };
const evPag = (e, id) => ({ id: e, event: 'PAYMENT_CONFIRMED', payment: { id } });
const checkout = (ref = U) => ({ id: 'e1', event: 'CHECKOUT_PAID', dateCreated: '2027-01-01 10:00:00', checkout: { id: 'chk_1', externalReference: ref, subscription: { cycle: 'MONTHLY', nextDueDate: '2027-01-01' } } });

// 1. o Asaas ou o banco cai no meio: responde erro e o reenvio libera o acesso
zerar(); B.ass = { user_id: U, checkout_id: 'chk_1' }; paga('pay_1');
B.asaasFora = true; assert.equal((await aviso(evPag('e0', 'pay_1'))).s, 500); B.asaasFora = false;
B.bancoFora = '/planos'; assert.equal((await aviso(evPag('e0', 'pay_1'))).s, 500); B.bancoFora = null;
B.bancoFora = '/pagamentos'; assert.equal((await aviso(evPag('e0', 'pay_1'))).s, 500); B.bancoFora = null;
assert.equal((await aviso(evPag('e0', 'pay_1'))).liberado, true);
assert.equal(B.plano.ate.slice(0, 10), '2027-03-04');
assert.equal((await aviso(evPag('e0', 'pay_1'))).repetido, true);

// 2. checkout no formato da documentação: guarda o id verdadeiro da assinatura, e a renovação é reconhecida só por ele
zerar(); paga('pay_1');
assert.equal((await aviso(checkout())).liberado, true);
assert.equal(B.ass.assinatura_id, 'sub_1');
assert.equal(B.plano.ate.slice(0, 10), '2027-02-04');
paga('pay_2', { checkoutSession: null });
assert.equal((await aviso(evPag('e2', 'pay_2'))).liberado, true);
assert.equal(B.plano.ate.slice(0, 10), '2027-03-04');

// 3. aviso atrasado, com a assinatura já removida: não encurta nem dá mês de graça
B.assinatura = null;
await aviso(evPag('e3', 'pay_1'));
assert.equal(B.plano.ate.slice(0, 10), '2027-03-04');
// liberação manual sem prazo não é trocada por uma data
B.assinatura = { nextDueDate: '2027-04-01' }; B.plano = { user_id: U, plano: 'ilimitado', ate: null };
await aviso(evPag('e4', 'pay_2'));
assert.equal(B.plano.plano, 'ilimitado');

// 4. cobrança e checkout de outro site na mesma conta do Asaas: não libera nem guarda
zerar(); paga('pay_x', { subscription: 'sub_x', checkoutSession: null });
assert.ok((await aviso(evPag('e5', 'pay_x'))).ignorado);
assert.ok((await aviso(checkout('99999999-9999-4999-8999-999999999999'))).ignorado);
assert.equal(B.pag.size, 0); assert.equal(B.plano, null);

// 5. cobrança não paga não libera; token errado é recusado
zerar(); paga('pay_1', { status: 'PENDING', externalReference: U });
assert.equal((await aviso(evPag('e6', 'pay_1'))).liberado, false);
assert.equal((await chamar('../api/asaas.js', { headers: {}, body: {} })).s, 401);

// 6. quem já tem assinatura ativa não abre outra; quem cancelou pode voltar
const assinar = () => chamar('../api/assinar.js', { headers: { authorization: 'Bearer z' } });
zerar(); B.ass = { user_id: U, assinatura_id: 'sub_1' };
assert.equal((await assinar()).s, 409); assert.equal(B.criados, 0);
B.assinatura.status = 'INACTIVE';
assert.equal((await assinar()).link, 'http://pagar');
console.log('✓ avisos de pagamento');
