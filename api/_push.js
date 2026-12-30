// Peças comuns dos lembretes (o "_" no nome diz à Vercel que isto não é uma rota).
//
// Variáveis de ambiente (painel da Vercel, nunca no código):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY — par de chaves que identifica o EstudaAí nos avisos.
//     Não troque depois de publicado: os aparelhos já ligados parariam de receber.
//   CRON_SECRET — senha que a Vercel usa para chamar o envio diário
import { sendNotification } from 'web-push';

export const env = (n) => (process.env[n] || '').replace(/\s+/g, '');
const SITE = 'https://estudaaiconcursos.com.br';
const SERVICOS = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)\//;

export const configurado = () => ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'].every(env);

export async function banco(caminho, opcoes = {}) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${caminho}`, {
    ...opcoes,
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json',
      ...(opcoes.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`Banco respondeu ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// 'ok' | 'saiu' (o aparelho não aceita mais avisos: apagamos) | 'falhou'
export async function entregar(aparelho, aviso) {
  if (!SERVICOS.test(aparelho.endpoint)) return 'falhou';
  try {
    await sendNotification(
      { endpoint: aparelho.endpoint, keys: { p256dh: aparelho.p256dh, auth: aparelho.auth } },
      JSON.stringify(aviso),
      { vapidDetails: { subject: SITE, publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY') }, TTL: 43200, timeout: 10000 },
    );
    return 'ok';
  } catch (e) {
    if (e.statusCode !== 404 && e.statusCode !== 410) return 'falhou';
    await banco(`avisos_aparelhos?id=eq.${Number(aparelho.id)}`, { method: 'DELETE' }).catch(() => {});
    return 'saiu';
  }
}
