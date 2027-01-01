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
//  3. O mesmo aviso pode chegar duas vezes, e também pode falhar no meio. Por isso o id do
//     evento só entra em "pagamentos" DEPOIS que o acesso foi liberado: se algo falhar antes,
//     o Asaas manda de novo e o aviso é processado outra vez. Repetir não faz mal, porque a
//     data do plano é calculada pela cobrança e nunca anda para trás.
//  4. A conta do Asaas é usada por mais de um site. Aviso que não é de uma conta do EstudaAí
//     é ignorado e não fica guardado aqui.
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

async function asaas(caminho, opcional = false) {
  const r = await fetch(`${baseAsaas()}${caminho}`, {
    headers: { accept: 'application/json', access_token: env('ASAAS_API_KEY') },
  });
  if (r.status === 404 && opcional) return null;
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

async function exigirOk(r) {
  if (!r.ok) throw new Error(`Supabase respondeu ${r.status}: ${await r.text()}`);
  return r;
}

// Já liberamos o acesso por causa deste aviso? (sem user_id, ele foi gravado mas não concluído)
async function jaProcessado(eventoId) {
  const r = await exigirOk(await supa(`pagamentos?evento_id=eq.${encodeURIComponent(eventoId)}&select=user_id`));
  return !!(await r.json())[0]?.user_id;
}

async function registrarEvento(dados) {
  await exigirOk(await supa('pagamentos?on_conflict=evento_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(dados),
  }));
}

// Nunca encurta o que a pessoa já tem (aviso atrasado, liberação feita à mão pelo administrador).
async function salvarPlano(userId, ate, obs) {
  const r = await exigirOk(await supa(`planos?user_id=eq.${userId}&select=plano,ate`));
  const atual = (await r.json())[0];
  if (atual?.plano === 'ilimitado' || (atual?.plano === 'mensal' && (!atual.ate || new Date(atual.ate) >= new Date(ate)))) return atual.ate;
  await exigirOk(await supa('planos?on_conflict=user_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: userId, plano: 'mensal', ate, obs, atualizado_em: new Date().toISOString() }),
  }));
  return ate;
}

async function salvarAssinatura(userId, campos) {
  await exigirOk(await supa('assinaturas?on_conflict=user_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: userId, ...campos, atualizado_em: new Date().toISOString() }),
  }));
}

// O id que veio no aviso é mesmo de uma conta do EstudaAí? (outro site pode usar ids parecidos)
async function contaExiste(userId) {
  if (!UUID.test(userId)) return false;
  const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users/${userId}`, {
    headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}` },
  });
  if (r.status === 404) return false;
  await exigirOk(r);
  return true;
}

async function donoPor(campo, valor) {
  if (!valor) return '';
  const r = await exigirOk(await supa(`assinaturas?${campo}=eq.${encodeURIComponent(valor)}&select=user_id`));
  return (await r.json())[0]?.user_id || '';
}

// Procura o dono por todos os caminhos: o id que mandamos ao criar o checkout, a assinatura
// já conhecida ou o checkout guardado quando a pessoa clicou em "Assinar agora".
async function donoDe({ referencia, assinaturaId, checkoutId }) {
  if (await contaExiste(String(referencia || ''))) return String(referencia);
  return (await donoPor('assinatura_id', assinaturaId)) || (await donoPor('checkout_id', checkoutId));
}

// Até quando o acesso vale: a próxima cobrança mais a carência. Sem saber a próxima, um mês
// depois do pagamento (e não de hoje: o aviso pode chegar dias depois).
function valeAte(proxima, pagoEm) {
  const dia = (x) => { const d = x ? new Date(String(x).replace(' ', 'T')) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };
  let base = dia(proxima);
  if (!base) {
    base = dia(pagoEm) || new Date();
    base.setMonth(base.getMonth() + 1);
  }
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

  const registro = (userId, situacao, assinaturaId) => registrarEvento({
    evento_id: eventoId,
    evento,
    checkout_id: checkout?.id || cobranca?.checkoutSession || null,
    assinatura_id: assinaturaId || null,
    cobranca_id: cobranca?.id || null,
    valor: cobranca?.value ?? checkout?.value ?? null,
    situacao: situacao || null,
    dados: corpo,
    user_id: userId,
  });

  try {
    if (await jaProcessado(eventoId)) return res.status(200).json({ ok: true, repetido: true });

    // --- checkout pago: é a primeira cobrança, e traz o id da pessoa ---------------------
    if (evento === 'CHECKOUT_PAID') {
      const userId = await donoDe({ referencia: checkout?.externalReference, checkoutId: checkout?.id });
      if (!userId) return res.status(200).json({ ok: true, ignorado: 'checkout que não é do EstudaAí' });

      // libera primeiro; a renovação atualiza a data depois
      const ate = await salvarPlano(userId, valeAte(null, corpo.dateCreated), `Asaas · checkout ${checkout?.id || ''}`);

      // O aviso do checkout não traz o id da assinatura: ele está na cobrança que o checkout gerou.
      let assinaturaId = null;
      if (checkout?.id) {
        const lista = await asaas(`/v3/payments?checkoutSession=${encodeURIComponent(checkout.id)}&limit=10`);
        assinaturaId = lista?.data?.find((c) => c.subscription)?.subscription || null;
      }
      await salvarAssinatura(userId, {
        checkout_id: checkout?.id || null,
        ...(assinaturaId ? { assinatura_id: String(assinaturaId) } : {}),
        situacao: 'ativa',
      });
      await registro(userId, checkout?.status, assinaturaId);
      return res.status(200).json({ ok: true, liberado: true, ate });
    }

    // --- cobrança da assinatura (a primeira e as renovações) -------------------------------
    if (evento.startsWith('PAYMENT_')) {
      if (!cobranca?.id) return res.status(200).json({ ok: true, ignorado: 'aviso sem cobrança' });

      // Não acreditamos no aviso: perguntamos ao Asaas como está a cobrança de verdade.
      const real = await asaas(`/v3/payments/${encodeURIComponent(cobranca.id)}`, true);
      if (!real) return res.status(200).json({ ok: true, ignorado: 'cobrança não existe mais' });
      if (!PAGOU.includes(String(real.status))) {
        return res.status(200).json({ ok: true, liberado: false, situacao: real.status });
      }

      // A assinatura diz quando vem a próxima; sem ela (removida), vale um mês do pagamento.
      const assinaturaId = real.subscription ? String(real.subscription) : '';
      const assinatura = assinaturaId ? await asaas(`/v3/subscriptions/${encodeURIComponent(assinaturaId)}`, true) : null;
      const userId = await donoDe({
        referencia: real.externalReference || assinatura?.externalReference,
        assinaturaId,
        checkoutId: real.checkoutSession || assinatura?.checkoutSession,
      });
      if (!userId) return res.status(200).json({ ok: true, ignorado: 'cobrança que não é do EstudaAí' });

      const ate = await salvarPlano(
        userId,
        valeAte(assinatura?.deleted ? null : assinatura?.nextDueDate, real.confirmedDate || real.paymentDate || real.dueDate),
        `Asaas · cobrança ${real.id}`,
      );
      if (assinaturaId) await salvarAssinatura(userId, { assinatura_id: assinaturaId, situacao: 'ativa' });
      await registro(userId, real.status, assinaturaId);
      return res.status(200).json({ ok: true, liberado: true, ate });
    }

    // Outros eventos (checkout criado, expirado, assinatura alterada) não mudam o acesso.
    return res.status(200).json({ ok: true, ignorado: evento });
  } catch (e) {
    // 500 faz o Asaas tentar de novo mais tarde, que é o que queremos numa falha nossa.
    console.error('Aviso do Asaas não processado', evento, eventoId, e.message);
    return res.status(500).json({ erro: e.message });
  }
}
