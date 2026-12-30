// 🔔 Ligar e desligar os lembretes neste aparelho (Web Push) e mandar a agenda para o servidor.
import { supabase } from './store.js';
import { emModoApp, tipoAparelho } from './appCelular.js';

const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// 'sem-conta' | 'instalar' (iPhone fora do app) | 'sem-suporte' | 'bloqueado' | 'pode'
export function situacaoAvisos() {
  if (!supabase) return 'sem-conta';
  // no iPhone o aviso só existe com o site na Tela de Início (iOS 16.4 ou mais novo)
  if (tipoAparelho() === 'iphone' && !emModoApp()) return 'instalar';
  if (!temPush()) return 'sem-suporte';
  return Notification.permission === 'denied' ? 'bloqueado' : 'pode';
}

async function registro() {
  const r = await navigator.serviceWorker.getRegistration('/');
  if (!r) throw new Error('O aplicativo ainda está terminando de carregar. Recarregue a página e tente de novo.');
  return navigator.serviceWorker.ready;
}
export async function inscricaoDaqui() {
  if (!supabase || !temPush()) return null;
  const r = await navigator.serviceWorker.getRegistration('/');
  return (await r?.pushManager.getSubscription()) || null;
}

const chaveEmBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function chavePublica() {
  const r = await fetch('/api/avisos').catch(() => null);
  const d = r?.ok ? await r.json().catch(() => null) : null;
  if (!d?.chave) throw new Error('Os lembretes ainda não foram ativados no servidor. Tente mais tarde.');
  return d.chave;
}

async function rpc(nome, dados) {
  const { data, error } = await supabase.rpc(nome, dados);
  if (error) throw new Error(/Could not find|does not exist/i.test(error.message) ? 'Os lembretes ainda não foram ativados no banco de dados.' : error.message);
  return data;
}

// Precisa ser chamado direto pelo toque no botão: o iPhone só mostra a pergunta assim.
export async function ligarAvisos(agenda) {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') throw new Error('O aparelho não deu permissão para mostrar avisos.');
  const [r, chave] = await Promise.all([registro(), chavePublica()]);
  const nova = () => r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(chave) });
  let s;
  try {
    s = await nova();
  } catch {
    // havia uma inscrição antiga com outra chave
    await (await r.pushManager.getSubscription())?.unsubscribe();
    s = await nova();
  }
  const { endpoint, keys } = s.toJSON();
  try {
    await rpc('salvar_aviso', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_aparelho: tipoAparelho(), p_agenda: agenda });
  } catch (e) {
    await s.unsubscribe().catch(() => {});
    throw e;
  }
  return s;
}

export async function desligarAvisos() {
  const s = await inscricaoDaqui();
  if (!s) return;
  await rpc('apagar_aviso', { p_endpoint: s.endpoint });
  await s.unsubscribe();
}

// ao sair da conta, este aparelho para de receber os avisos dela; nunca impede a saída
export const esquecerAparelho = () => Promise.race([desligarAvisos().catch(() => {}), new Promise((ok) => { setTimeout(ok, 3000); })]);

// a agenda vale para todos os aparelhos da pessoa: estudar no computador atualiza o celular
export const enviarAgenda = (agenda) => rpc('atualizar_agenda_avisos', { p_agenda: agenda });

export async function avisoDeTeste() {
  const s = await inscricaoDaqui();
  const { data } = await supabase.auth.getSession();
  const r = await fetch('/api/avisos', {
    method: 'POST',
    headers: { Authorization: `Bearer ${data?.session?.access_token || ''}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: s?.endpoint }),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'Não consegui mandar o aviso de teste.');
}
