// Entrega os treinos da 2ª fase da OAB. Antes o arquivo ficava aberto em public/ e qualquer
// pessoa podia baixar os 70 treinos pelo endereço, mesmo sem conta.
//
// Quem decide se a conta tem o plano completo é o banco (função plano_completo), consultado com
// a sessão da própria pessoa. No gratuito vão inteiros só os primeiros treinos e os que ela já
// tinha começado; os outros vão vazios, só para a lista mostrar o cadeado.
//
// Não precisa de nenhuma variável secreta: usa o endereço e a chave pública do site.
import { readFileSync } from 'node:fs';
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from '../src/data/config.js';
import { TREINOS_OAB_GRATIS } from '../src/data/planos.js';

let guardados = null;
const treinos = () => (guardados ||= JSON.parse(readFileSync(new URL('../conteudo/oab2fase-treinos.json', import.meta.url), 'utf8')));

const comResposta = (s) => !!(s?.pk?.length || Object.keys(s?.st || {}).length || Object.keys(s?.q || {}).length);
const trancado = (n) => ({ n, trancado: true, peca: '', origem: '', enun: [], esp: [], qs: [], anexo: [], steps: [] });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ erro: 'Use GET.' });
  }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ erro: 'Entre na sua conta para abrir os treinos.' });

  const supa = (caminho, opcoes) => fetch(`${SUPABASE_URL}${caminho}`, {
    ...opcoes,
    headers: { apikey: SUPABASE_CHAVE_PUBLICA, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  try {
    const u = await supa('/auth/v1/user');
    if (u.status === 401 || u.status === 403) return res.status(401).json({ erro: 'Sessão expirada. Entre de novo e tente outra vez.' });
    if (!u.ok) throw new Error(`conta: ${u.status}`);

    const p = await supa('/rest/v1/rpc/plano_completo', { method: 'POST', body: '{}' });
    if (!p.ok) throw new Error(`plano: ${p.status}`);
    if ((await p.json()) === true) return res.status(200).json(treinos());

    const d = await supa('/rest/v1/preferencias?select=oab2:dados->oab2');
    if (!d.ok) throw new Error(`preferências: ${d.status}`);
    const E = (await d.json())[0]?.oab2 || {};
    const abertos = new Set((Array.isArray(E.salvos) ? E.salvos : []).map((x) => Number(x.n)));
    for (const [n, s] of Object.entries(E.t || {})) if (comResposta(s)) abertos.add(Number(n));
    return res.status(200).json(treinos().map((t) => (t.n <= TREINOS_OAB_GRATIS || abertos.has(Number(t.n)) ? t : trancado(t.n))));
  } catch (e) {
    console.error('Treinos da OAB não entregues', e.message);
    return res.status(503).json({ erro: 'Não foi possível conferir o seu plano agora. Tente de novo em instantes.' });
  }
}
