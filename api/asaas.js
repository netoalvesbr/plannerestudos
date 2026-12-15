// Endereço que o Asaas chama sozinho quando um checkout é pago ou uma cobrança da
// assinatura é confirmada. Roda no servidor da Vercel, não no navegador.
//
// Três cuidados que valem ouro, todos herdados da integração anterior:
//
//  1. Só aceitamos o aviso se ele trouxer o nosso token no cabeçalho asaas-access-token.
//     Esse token é inventado por você e cadastrado no painel do Asaas — NUNCA é a chave
//     de API (a própria documentação deles pede isso).
//  2. Nada do que chega no aviso é levado a sério sobre dinheiro. O aviso diz "olhe a
//     cobrança tal"; quem responde se ela foi paga é a API do Asaas, consultada aqui.
//  3. O mesmo aviso pode chegar duas vezes. Por isso gravamos o id do evento como chave
//     primária em "pagamentos": se já estiver lá, não fazemos nada de novo.
//
// Cancelamento NÃO corta o acesso na hora: quem pagou o mês tem direito ao mês, como está
// nos Termos de Uso. A data gravada em "planos" expira sozinha.
//
// Variáveis de ambiente (painel da Vercel, nunca no código):
//   ASAAS_API_KEY              — chave de API do Asaas
//   ASAAS_WEBHOOK_TOKEN        — token que você cadastra no webhook do Asaas (32+ caracteres)
//   ASAAS_AMBIENTE             — 'producao' (padrão) ou 'sandbox'
//   SUPABASE_URL               — https://....supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  — chave de serviço do Supabase

import crypto from 'node:crypto';

const DIAS_CARENCIA = 3; // atraso na cobrança não derruba o acesso no mesmo dia
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGOU = ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'];

const env = (nome) => (process.env[nome] || '').replace(/\s+/g, '');

const baseAsaas = () =>
  env('ASAAS_AMBIENTE').toLowerCase() === 'sandbox'
    ? 'https://api-sandbox.asaas.com'
    : 'https://api.asaas.com';

// Comparação que não entrega o token pelo tempo de resposta.
function tokenConfere(req) {
  const esperado = env('ASAAS_WEBHOOK_TOKEN');
  const veio = String(req.headers['asaas-access-token'] || '');
  if (!esperado || !veio) return false;
  const a = Buffer.from(esperado);
  const b = Buffer.from(veio);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function asaas(caminho) {
  const r = await fetch(`${baseAsaas()}${caminho}`, {
    headers: { accept: 'application/json', access_token: env('ASAAS_API_KEY') },
  });
  if (!r.ok) throw new Error(`Asaas respondeu ${r.status} em ${caminho}`);
  return r.json();
}

async function supa(caminho, opcoes = {}) {
  return fetch(`${env('SUPABASE_URL')}/rest/v1/${caminho}`, {
    ...opcoes,
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json',
      ...(opcoes.headers || {}),
    },
  });
}

// Registra o aviso. Devolve false se esse evento já tinha sido processado antes.
async function registrarEvento(dados) {
  const r = await supa('pagamentos', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(dados),
  });
  if (r.status === 409) return false; // chave primária repetida = aviso duplicado
  if (!r.ok) throw new Error(`Supabase respondeu ${r.status}: ${await r.text()}`);
  return true;
}

async function salvarPlano(userId, ate, obs) {
  const r = await supa('planos?on_conflict=user_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      user_id: userId,
      plano: 'mensal',
      ate,
      obs,
      atualizado_em: new Date().toISOString(),
    }),
  });
  if (!r.ok) throw new Error(`Supabase respondeu ${r.status}: ${await r.text()}`);
}

async function salvarAssinatura(userId, campos) {
  await supa('assinaturas?on_conflict=user_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: userId, ...campos, atualizado_em: new Date().toISOString() }),
  });
}

// Quando o aviso não traz o id da pessoa, procuramos pela assinatura ou pelo checkout
// que guardamos na hora em que ela clicou em "Assinar agora".
async function donoDe({ assinaturaId, checkoutId }) {
  const campo = assinaturaId ? 'assinatura_id' : 'checkout_id';
  const valor = assinaturaId || checkoutId;
  if (!valor) return '';
  const r = await supa(`assinaturas?${campo}=eq.${encodeURIComponent(valor)}&select=user_id`);
  if (!r.ok) return '';
  const linhas = await r.json().catch(() => []);
  return linhas[0]?.user_id || '';
}

// Até quando o acesso vale: a próxima cobrança mais a carência.
function valeAte(proxima) {
  const base = proxima ? new Date(proxima) : new Date();
  if (!proxima) base.setMonth(base.getMonth() + 1);
  base.setDate(base.getDate() + DIAS_CARENCIA);
  return base.toISOString();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Use POST.' });
  }
  for (const nome of ['ASAAS_API_KEY', 'ASAAS_WEBHOOK_TOKEN', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) {
    if (!env(nome)) return res.status(500).json({ erro: `Falta configurar ${nome} na Vercel.` });
  }
  if (!tokenConfere(req)) return res.status(401).json({ erro: 'Token do aviso não confere.' });

  const corpo = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const evento = String(corpo.event || '');
  const eventoId = String(corpo.id || '');
  if (!evento || !eventoId) return res.status(200).json({ ok: true, ignorado: 'aviso sem evento ou id' });

  const checkout = corpo.checkout || null;
  const cobranca = corpo.payment || null;

  try {
    const novo = await registrarEvento({
      evento_id: eventoId,
      evento,
      checkout_id: checkout?.id || cobranca?.checkoutSession || null,
      assinatura_id: cobranca?.subscription || checkout?.subscription?.id || null,
      cobranca_id: cobranca?.id || null,
      valor: cobranca?.value ?? checkout?.value ?? null,
      situacao: cobranca?.status || checkout?.status || null,
      dados: corpo,
    });
    if (!novo) return res.status(200).json({ ok: true, repetido: true });

    // --- checkout pago: é a primeira cobrança, e traz o id da pessoa ---------------------
    if (evento === 'CHECKOUT_PAID') {
      const userId = String(checkout?.externalReference || '');
      if (!UUID.test(userId)) {
        return res.status(200).json({ ok: true, ignorado: 'checkout sem externalReference válido' });
      }
      const assinaturaId = checkout?.subscription?.id || checkout?.subscription || null;
      await salvarAssinatura(userId, {
        checkout_id: checkout?.id || null,
        assinatura_id: assinaturaId ? String(assinaturaId) : null,
        situacao: 'ativa',
      });
      const ate = valeAte(null); // um mês a partir de agora; a renovação atualiza depois
      await salvarPlano(userId, ate, `Asaas · checkout ${checkout?.id || ''}`);
      await supa(`pagamentos?evento_id=eq.${encodeURIComponent(eventoId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: userId }),
      });
      return res.status(200).json({ ok: true, liberado: true, ate });
    }

    // --- cobrança da renovação -----------------------------------------------------------
    if (evento.startsWith('PAYMENT_')) {
      if (!cobranca?.id) return res.status(200).json({ ok: true, ignorado: 'aviso sem cobrança' });

      // Não acreditamos no aviso: perguntamos ao Asaas como está a cobrança de verdade.
      const real = await asaas(`/v3/payments/${cobranca.id}`);
      if (!PAGOU.includes(String(real.status))) {
        return res.status(200).json({ ok: true, liberado: false, situacao: real.status });
      }

      let userId = String(real.externalReference || '');
      if (!UUID.test(userId)) {
        userId = await donoDe({
          assinaturaId: real.subscription ? String(real.subscription) : '',
          checkoutId: checkout?.id || '',
        });
      }
      if (!UUID.test(userId)) {
        return res.status(200).json({ ok: true, ignorado: 'não achei de quem é esta cobrança' });
      }

      // A assinatura diz quando vem a próxima; sem isso, vale um mês.
      let proxima = null;
      if (real.subscription) {
        try {
          proxima = (await asaas(`/v3/subscriptions/${real.subscription}`))?.nextDueDate || null;
        } catch {
          proxima = null; // a assinatura pode ter sido removida; seguimos com um mês
        }
      }
      const ate = valeAte(proxima);
      await salvarPlano(userId, ate, `Asaas · cobrança ${real.id}`);
      if (real.subscription) {
        await salvarAssinatura(userId, { assinatura_id: String(real.subscription), situacao: 'ativa' });
      }
      await supa(`pagamentos?evento_id=eq.${encodeURIComponent(eventoId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: userId, situacao: real.status }),
      });
      return res.status(200).json({ ok: true, liberado: true, ate });
    }

    // Outros eventos (checkout criado, expirado, assinatura alterada) ficam só registrados.
    return res.status(200).json({ ok: true, registrado: evento });
  } catch (e) {
    // 500 faz o Asaas tentar de novo mais tarde, que é o que queremos numa falha nossa.
    return res.status(500).json({ erro: e.message });
  }
}
