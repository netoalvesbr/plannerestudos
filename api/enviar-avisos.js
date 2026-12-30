// Envio diário dos lembretes. Quem chama é o agendador da Vercel (crons no vercel.json), às
// 12h UTC: entre 7h e 8h no Acre, entre 9h e 10h em Brasília. Sem a senha CRON_SECRET, recusa.
import { timingSafeEqual } from 'node:crypto';
import { banco, configurado, entregar, env } from './_push.js';

const POR_VEZ = 200;
const LIMITE_MS = 45000;
export const config = { maxDuration: 60 };

const senhaCerta = (recebida) => {
  const [a, b] = [Buffer.from(recebida || ''), Buffer.from(`Bearer ${env('CRON_SECRET')}`)];
  return env('CRON_SECRET').length >= 16 && a.length === b.length && timingSafeEqual(a, b);
};

export default async function handler(req, res) {
  if (!senhaCerta(req.headers.authorization)) return res.status(401).json({ erro: 'Não autorizado.' });
  if (!configurado()) return res.status(503).json({ erro: 'Lembretes sem configuração no servidor.' });
  const inicio = Date.now();
  const dia = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Rio_Branco' });
  const conta = { ok: 0, saiu: 0, falhou: 0 };
  try {
    for (;;) {
      const lote = await banco('rpc/avisos_do_dia', { method: 'POST', body: JSON.stringify({ p_dia: dia, p_limite: POR_VEZ }) });
      for (let i = 0; i < lote.length; i += 25) {
        for (const r of await Promise.all(lote.slice(i, i + 25).map((a) => entregar(a, a.aviso)))) conta[r]++;
      }
      if (lote.length < POR_VEZ || Date.now() - inicio > LIMITE_MS) break;
    }
    console.log('lembretes', dia, conta);
    return res.status(200).json({ dia, ...conta });
  } catch (e) {
    console.error('lembretes', dia, conta, e.message);
    return res.status(502).json({ erro: e.message, ...conta });
  }
}
