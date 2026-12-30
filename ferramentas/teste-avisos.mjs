// Confere a agenda e o envio dos lembretes: node ferramentas/teste-avisos.mjs
// Não manda nada de verdade: o banco e o serviço de avisos são simulados.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import { generateVAPIDKeys } from 'web-push';
import { montarAgenda } from '../src/lib/avisos.js';

const hoje = '2026-12-30';
const ev = [
  { sigla: 'PCAC', titulo: 'Inscrições', data: '2026-12-20', fim: '2027-01-10' },
  { sigla: 'PCAC', titulo: 'Prova objetiva', data: '2027-02-01', prova: true },
  { sigla: 'OAB', titulo: '1ª fase (você não vai fazer)', data: '2027-01-05' },
  { sigla: 'PCAC', titulo: 'Resultado', data: '2027-01-08' },
];
let a = montarAgenda({ eventos: ev, vencimentos: [], hoje });
assert.deepEqual(Object.keys(a), ['2027-01-08', '2027-01-10', '2027-01-25', '2027-01-31', '2027-02-01']); // 08/01: resultado e "termina em 2 dias" juntos
assert.match(a['2027-01-08'].c, /Termina em 2 dias.*Hoje\. PCAC: Resultado|Hoje\. PCAC: Resultado.*Termina em 2 dias/);
assert.match(a['2027-01-31'].c, /^É amanhã/);
a = montarAgenda({ vencimentos: ['2026-12-01', '2027-01-02'], hoje });
assert.equal(Object.keys(a).length, 14); // depois de 14 dias sem abrir, para
assert.match(a['2026-12-31'].c, /^1 item espera/);
assert.match(a['2027-01-02'].c, /^2 itens esperam/);
assert.deepEqual(montarAgenda({ vencimentos: ['2026-12-01'], eventos: ev, quer: { revisao: false, datas: false }, hoje }), {});
assert.ok(Object.values(montarAgenda({ eventos: Array(30).fill(0).map((_, i) => ({ sigla: 'X', titulo: `Prova ${i}`, data: '2027-01-08', prova: true })), hoje })).every((x) => x.c.length <= 170));

// ---------- servidor ----------
const chaves = generateVAPIDKeys();
Object.assign(process.env, { SUPABASE_URL: 'https://banco.teste', SUPABASE_SERVICE_ROLE_KEY: 'x', VAPID_PUBLIC_KEY: chaves.publicKey, VAPID_PRIVATE_KEY: chaves.privateKey, CRON_SECRET: 'segredo-de-teste-123' });
const { default: enviar } = await import('../api/enviar-avisos.js');
const { default: avisos } = await import('../api/avisos.js');
const aparelho = (id, endpoint) => ({ id, endpoint, p256dh: generateVAPIDKeys().publicKey, auth: 'AAAAAAAAAAAAAAAAAAAAAA', aviso: { t: 'T', c: 'C', ir: 'revisao' } });
const lote = [aparelho(1, 'https://fcm.googleapis.com/fcm/send/ok'), aparelho(2, 'https://web.push.apple.com/saiu'), aparelho(3, 'https://interno.exemplo/roubo'), aparelho(4, 'https://fcm.googleapis.com.mal.com/x')];
const mandados = [];
// o aviso é montado e cifrado de verdade; só a saída para a rede é simulada
https.request = (op, cb) => {
  const url = `https://${op.hostname}${op.path || op.pathname}`;
  mandados.push(url);
  assert.ok(op.headers.Authorization && op.headers['Content-Encoding'] === 'aes128gcm');
  const pedido = new EventEmitter();
  pedido.write = () => {};
  pedido.end = () => setImmediate(() => {
    const resp = Object.assign(new EventEmitter(), { statusCode: url.endsWith('saiu') ? 410 : 201, headers: {} });
    cb(resp);
    resp.emit('data', '');
    resp.emit('end');
  });
  return pedido;
};
let pedidos = [];
globalThis.fetch = async (url, o = {}) => {
  pedidos.push([o.method || 'GET', String(url)]);
  const corpo = /avisos_do_dia/.test(url) ? lote : /auth\/v1\/user/.test(url) ? { id: '11111111-1111-4111-8111-111111111111' } : /PATCH/.test(o.method) ? [lote[0]] : null;
  return new Response(corpo ? JSON.stringify(corpo) : '', { status: 200 });
};
const chamar = async (f, req) => {
  const r = { setHeader() {}, status(s) { this.s = s; return this; }, json(j) { this.j = j; return this; } };
  await f({ headers: {}, ...req }, r);
  return r;
};
console.log = ((l) => (...x) => x[0] !== 'lembretes' && l(...x))(console.log);
assert.equal((await chamar(enviar, {})).s, 401);
assert.equal((await chamar(enviar, { headers: { authorization: 'Bearer errado' } })).s, 401);
assert.equal(pedidos.length, 0);
const env = await chamar(enviar, { headers: { authorization: 'Bearer segredo-de-teste-123' } });
assert.deepEqual([env.s, env.j.ok, env.j.saiu, env.j.falhou], [200, 1, 1, 2]);
assert.deepEqual(mandados, [lote[0].endpoint, lote[1].endpoint]); // endereço desconhecido nunca é chamado
assert.ok(pedidos.some(([m, u]) => m === 'DELETE' && u.endsWith('id=eq.2')));
assert.equal((await chamar(avisos, { method: 'GET' })).j.chave, chaves.publicKey);
assert.equal((await chamar(avisos, { method: 'POST', body: { endpoint: 'x' } })).s, 401);
pedidos = [];
assert.equal((await chamar(avisos, { method: 'POST', headers: { authorization: 'Bearer t' }, body: { endpoint: 'https://a/?x=1&user_id=eq.2' } })).s, 200);
assert.ok(pedidos[1][1].includes('user_id=eq.11111111') && pedidos[1][1].includes(encodeURIComponent('&user_id=eq.2')));
delete process.env.CRON_SECRET;
assert.equal((await chamar(enviar, { headers: { authorization: 'Bearer ' } })).s, 401);
delete process.env.VAPID_PRIVATE_KEY;
assert.equal((await chamar(avisos, { method: 'GET' })).j.chave, null);
console.log('✓ lembretes');
