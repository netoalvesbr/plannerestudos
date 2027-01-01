// Cria o checkout de assinatura no Asaas para a pessoa que está logada.
// Quem chama é a tela de Planos (src/components/Planos.jsx), ao clicar em "Assinar agora".
//
// Por que isso roda no servidor e não no navegador: a chave do Asaas é secreta. Se ela
// estivesse no site, qualquer pessoa poderia ler o código da página e usar a sua conta.
//
// Como sabemos de quem é o pedido: o site manda o token da sessão do Supabase. Aqui o token
// é conferido com o próprio Supabase e usamos o id que VEM DE LÁ — nunca um id mandado pelo
// navegador. Assim ninguém consegue criar assinatura no nome de outra pessoa.
//
// Variáveis de ambiente (painel da Vercel, nunca no código):
//   ASAAS_API_KEY              — chave de API do Asaas (começa com $aact_)
//   ASAAS_AMBIENTE             — 'producao' (padrão) ou 'sandbox' para testar sem dinheiro real
//   SUPABASE_URL               — https://....supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  — chave de serviço do Supabase (NUNCA no site)

// Precisa ser igual ao PLANO_PRECO do src/data/config.js.
const VALOR_MENSAL = 19.9;
const SITE = 'https://estudaaiconcursos.com.br';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// tira espaços e quebras de linha que às vezes entram ao colar a chave no painel da Vercel
const env = (nome) => (process.env[nome] || '').replace(/\s+/g, '');

const baseAsaas = () =>
  env('ASAAS_AMBIENTE').toLowerCase() === 'sandbox'
    ? 'https://api-sandbox.asaas.com'
    : 'https://api.asaas.com';

// Quem é o dono do token? Pergunta para o Supabase, que é quem sabe.
async function usuarioDoToken(token) {
  const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
    headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return UUID.test(u?.id || '') ? u : null;
}

// Guarda qual checkout pertence a quem, para o aviso de pagamento saber o que liberar.
async function guardarCheckout(userId, checkoutId) {
  await fetch(`${env('SUPABASE_URL')}/rest/v1/assinaturas?on_conflict=user_id`, {
    method: 'POST',
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      user_id: userId,
      checkout_id: checkoutId,
      situacao: 'aguardando pagamento',
      atualizado_em: new Date().toISOString(),
    }),
  });
}

// Já existe uma assinatura cobrando esta pessoa? Evita pagar duas vezes por clicar de novo.
// Se não der para conferir, segue: ninguém fica sem conseguir assinar por causa disso.
async function jaAssina(userId) {
  try {
    const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/assinaturas?user_id=eq.${userId}&select=assinatura_id`, {
      headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}` },
    });
    const id = r.ok ? (await r.json())[0]?.assinatura_id : null;
    if (!/^sub_\w+$/.test(id || '')) return false;
    const a = await fetch(`${baseAsaas()}/v3/subscriptions/${id}`, { headers: { accept: 'application/json', access_token: env('ASAAS_API_KEY') } });
    if (!a.ok) return false;
    const dados = await a.json();
    return dados.status === 'ACTIVE' && !dados.deleted;
  } catch {
    return false;
  }
}

// O Asaas espera a data no formato "AAAA-MM-DD HH:MM:SS".
function quando(data) {
  const d = new Date(data);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Use POST.' });
  }
  for (const nome of ['ASAAS_API_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) {
    if (!env(nome)) return res.status(500).json({ erro: `Falta configurar ${nome} na Vercel.` });
  }

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ erro: 'Entre na sua conta antes de assinar.' });

  const usuario = await usuarioDoToken(token);
  if (!usuario) return res.status(401).json({ erro: 'Sessão expirada. Entre de novo e tente outra vez.' });

  if (await jaAssina(usuario.id)) {
    return res.status(409).json({ erro: 'Você já tem uma assinatura ativa, então não abrimos outra cobrança. Se o acesso não foi liberado, fale com o suporte.' });
  }

  const origem = String(req.headers.origin || '').startsWith('http') ? req.headers.origin : SITE;

  // Cobrança recorrente só no cartão: no Asaas, a repetição automática no Pix é outro
  // produto (Pix Automático) e precisa de habilitação à parte.
  const pedido = {
    billingTypes: ['CREDIT_CARD'],
    chargeTypes: ['RECURRENT'],
    minutesToExpire: 60,
    externalReference: usuario.id, // é por aqui que o aviso de pagamento acha a conta
    callback: {
      successUrl: `${origem}/?assinatura=ok`,
      cancelUrl: `${origem}/?assinatura=cancelada`,
      expiredUrl: `${origem}/?assinatura=expirada`,
    },
    items: [
      {
        name: 'EstudaAí — plano mensal',
        description: 'Assinatura mensal da plataforma EstudaAí',
        quantity: 1,
        value: VALOR_MENSAL,
      },
    ],
    subscription: {
      cycle: 'MONTHLY',
      nextDueDate: quando(Date.now()), // primeira cobrança ao concluir o checkout
    },
  };

  try {
    const r = await fetch(`${baseAsaas()}/v3/checkouts`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        access_token: env('ASAAS_API_KEY'),
      },
      body: JSON.stringify(pedido),
    });
    const dados = await r.json().catch(() => ({}));

    if (!r.ok) {
      // O Asaas devolve o motivo em errors[].description — é o que ajuda a consertar.
      const motivo = dados?.errors?.map((e) => e.description).join(' | ') || `HTTP ${r.status}`;
      // 502: o problema é do outro lado ou da configuração, não do navegador de quem clicou.
      return res.status(502).json({ erro: `Asaas recusou a criação da assinatura: ${motivo}` });
    }

    const link = dados.link || (dados.id ? `https://asaas.com/checkoutSession/show?id=${dados.id}` : '');
    if (!link) return res.status(502).json({ erro: 'O Asaas não devolveu o link do checkout.' });

    if (dados.id) await guardarCheckout(usuario.id, String(dados.id));
    return res.status(200).json({ link });
  } catch (e) {
    return res.status(500).json({ erro: e.message });
  }
}
