// Lembretes no celular: entrega a chave pública (GET) e manda um aviso de teste (POST) para o
// aparelho de quem está logado. O envio de todo dia fica em api/enviar-avisos.js.
import { banco, configurado, entregar, env } from './_push.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ chave: configurado() ? env('VAPID_PUBLIC_KEY') : null });
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use GET ou POST.' });
  if (!configurado()) return res.status(503).json({ erro: 'Os lembretes ainda não foram ativados no servidor.' });
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
  if (!token) return res.status(401).json({ erro: 'Sua sessão expirou. Entre de novo.' });
  if (!endpoint) return res.status(400).json({ erro: 'Ligue os lembretes neste aparelho primeiro.' });
  try {
    const u = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${token}` } });
    const id = u.ok ? (await u.json())?.id : null;
    if (!UUID.test(id || '')) return res.status(401).json({ erro: 'Sua sessão expirou. Entre de novo.' });
    // só o aparelho da própria conta, e no máximo um teste a cada 30 segundos
    const agora = new Date();
    const antes = new Date(agora - 30000).toISOString();
    const [aparelho] = await banco(
      `avisos_aparelhos?user_id=eq.${id}&endpoint=eq.${encodeURIComponent(endpoint)}&or=(teste_em.is.null,teste_em.lt.${antes})&select=id,endpoint,p256dh,auth`,
      { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ teste_em: agora.toISOString() }) },
    );
    if (!aparelho) return res.status(429).json({ erro: 'Espere 30 segundos e tente de novo. Se não funcionar, desligue e ligue os lembretes.' });
    const r = await entregar(aparelho, { t: 'Lembretes ligados', c: 'É assim que o EstudaAí vai avisar você.', ir: 'revisao' });
    if (r !== 'ok') return res.status(502).json({ erro: r === 'saiu' ? 'Este aparelho parou de aceitar avisos. Desligue e ligue de novo.' : 'O serviço de avisos do aparelho não respondeu. Tente mais tarde.' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('aviso de teste:', e.message);
    return res.status(502).json({ erro: 'Não consegui mandar o aviso agora. Tente mais tarde.' });
  }
}
