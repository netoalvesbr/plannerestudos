// Conta uma visita ao site (painel 🌎 Visitas ao site do administrador).
// Roda no servidor da Vercel. A região vem dos cabeçalhos que a própria Vercel coloca em cada
// pedido (x-vercel-ip-country, x-vercel-ip-country-region, x-vercel-ip-city). O IP em si não é
// guardado em lugar nenhum.
//
// Usa as mesmas variáveis de ambiente do Mercado Pago (já configuradas na Vercel):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

// tira espaços e quebras de linha que às vezes entram ao colar a chave no painel da Vercel
const env = (n) => (process.env[n] || '').replace(/\s+/g, '');
const ROBO = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|pingdom|uptime|monitor/i;
const VISITANTE = /^[a-z0-9-]{8,40}$/i;

const corta = (s, n) => (s == null ? null : String(s).slice(0, n) || null);

function dispositivo(ua) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'celular';
  return 'computador';
}

// De onde a pessoa veio: primeiro o ?utm_source= do link, depois o site anterior.
export function origemDe(referencia, utm, nossoHost) {
  if (utm) {
    const u = String(utm).trim();
    return NOMES_UTM[u.toLowerCase()] || corta(u.charAt(0).toUpperCase() + u.slice(1), 40);
  }
  let host = '';
  try {
    host = new URL(referencia).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'Direto';
  }
  if (!host || host === nossoHost?.replace(/^www\./, '')) return 'Direto';
  const nomes = [
    [/(^|\.)google\./, 'Google'], [/bing\.com$/, 'Bing'], [/yahoo\./, 'Yahoo'], [/duckduckgo/, 'DuckDuckGo'],
    [/instagram\.com$/, 'Instagram'], [/facebook\.com$|fb\.me$/, 'Facebook'], [/whatsapp|wa\.me$/, 'WhatsApp'],
    [/youtube\.com$|youtu\.be$/, 'YouTube'], [/t\.co$|twitter\.com$|x\.com$/, 'X (Twitter)'], [/tiktok\.com$/, 'TikTok'],
    [/linkedin\.com$|lnkd\.in$/, 'LinkedIn'], [/t\.me$|telegram/, 'Telegram'], [/chatgpt\.com$|openai\.com$/, 'ChatGPT'],
    [/claude\.ai$/, 'Claude'],
  ];
  for (const [re, nome] of nomes) if (re.test(host)) return nome;
  return corta(host, 60);
}

const NOMES_UTM = { whatsapp: 'WhatsApp', zap: 'WhatsApp', wpp: 'WhatsApp', instagram: 'Instagram', insta: 'Instagram', ig: 'Instagram',
  facebook: 'Facebook', fb: 'Facebook', google: 'Google', youtube: 'YouTube', tiktok: 'TikTok', telegram: 'Telegram', email: 'E-mail' };

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ erro: 'Use POST.' });
    return;
  }
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || ROBO.test(ua)) {
    res.status(204).end();
    return;
  }
  if (!env('SUPABASE_URL') || !env('SUPABASE_SERVICE_ROLE_KEY')) {
    res.status(503).json({ erro: 'Contador de visitas sem configuração no servidor.' });
    return;
  }
  let corpo = req.body || {};
  if (typeof corpo === 'string') {
    try { corpo = JSON.parse(corpo); } catch { corpo = {}; }
  }
  const visitante = VISITANTE.test(corpo.visitante || '') ? corpo.visitante : null;
  if (!visitante) {
    res.status(400).json({ erro: 'Visita sem identificação.' });
    return;
  }
  let cidade = req.headers['x-vercel-ip-city'] || null;
  try { cidade = cidade ? decodeURIComponent(cidade) : null; } catch { /* fica como veio */ }

  const linha = {
    visitante,
    nova: Boolean(corpo.nova),
    pagina: corta(corpo.pagina, 120),
    origem: origemDe(corpo.referencia || '', corpo.utm || '', req.headers.host || ''),
    pais: corta(req.headers['x-vercel-ip-country'], 4),
    estado: corta(req.headers['x-vercel-ip-country-region'], 8),
    cidade: corta(cidade, 80),
    dispositivo: dispositivo(ua),
    logado: Boolean(corpo.logado),
  };
  try {
    const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/visitas`, {
      method: 'POST',
      headers: {
        apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
        Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(linha),
    });
    if (!r.ok) {
      res.status(502).json({ erro: `Banco respondeu ${r.status}` });
      return;
    }
    res.status(204).end();
  } catch (e) {
    res.status(502).json({ erro: e.message });
  }
}
