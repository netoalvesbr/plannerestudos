// Camada de dados do usuário.
// - Com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY definidos: login e dados na conta (Supabase).
// - Sem eles: "modo local" – tudo fica salvo apenas neste navegador.
// Em ambos os casos, mantém uma cópia local de segurança.
import { createClient } from '@supabase/supabase-js';
import { criarSincronia } from './sincronia.js';
import { ADMIN_EMAILS, SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from '../data/config.js';

// Na página publicada no Claude (que não acessa outros sites) usa o modo do Claude; nos demais lugares, o Supabase.
const naPaginaClaude = typeof window !== 'undefined' && /claudeusercontent|claude\.ai/.test(window.location.hostname);
const URL = import.meta.env.VITE_SUPABASE_URL || SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || SUPABASE_CHAVE_PUBLICA;
export const supabase = URL && KEY && !naPaginaClaude && !import.meta.env.VITE_SEM_SUPABASE ? createClient(URL, KEY) : null;
// 'conta' = Supabase; 'claude' = página publicada no Claude (dados na conta Claude); 'local' = só neste aparelho
let modo = supabase ? 'conta' : 'local';
export const getModo = () => modo;

// ---------- integração com a página publicada no Claude ----------
let cdb = null;
let cuser = null;
let cid = null;
let detectado = null;
const comPrazo = (p, ms = 10000) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

function detectarClaude() {
  if (detectado) return detectado;
  detectado = (async () => {
    if (supabase || !globalThis.claude?.use) return false;
    try {
      const [u, d] = await Promise.all([comPrazo(globalThis.claude.use('user')), comPrazo(globalThis.claude.use('db'))]);
      if (!u || !d) return false;
      const id = await u.id();
      if (!id) return false;
      cdb = d;
      cuser = u;
      cid = id;
      modo = 'claude';
      userId = id;
      return true;
    } catch {
      return false;
    }
  })();
  return detectado;
}

// grava um documento por vez (fila por documento)
const filas = {};
function gravar(docId, corpo) {
  const anterior = filas[docId] || Promise.resolve(true);
  const p = anterior.then(() =>
    cdb
      .doc(`data/users/${cid}/${docId}`)
      .set(corpo)
      .then(() => true)
      .catch((e) => {
        console.warn('Falha ao gravar na conta', e);
        return false;
      }),
  );
  filas[docId] = p;
  return p;
}
// respostas divididas em 16 documentos pelo 1º caractere do uid (limite de tamanho por documento)
const shardDe = (uid) => 'r' + (/^[0-9a-f]/.test(uid) ? uid[0] : 'x');
function gravarShard(respostas, sh) {
  const r = {};
  for (const [u, v] of Object.entries(respostas)) if (shardDe(u) === sh) r[u] = v;
  return gravar(sh, { r });
}

const lsGet = (k, def) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : def;
  } catch {
    return def;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false; /* armazenamento indisponível */
  }
};

let userId = 'local';
const kResp = () => `estudaai:${userId}:respostas`;
const kPrefs = () => `estudaai:${userId}:prefs`;
const kBase = () => `estudaai:${userId}:prefsBase`; // última versão das preferências que a conta confirmou

// ---------- sincronia com a conta ----------
let sinc = null; // preferências da conta aberta (ver sincronia.js)
let sincDe = null;
let semEnviar = new Set(); // respostas que ainda não chegaram à conta
let ouvintes = { aoReceber: null, aoMudarEstado: null };
// aoReceber(origem, prefs): chegou algo de outro aparelho; aoMudarEstado(true/false): está tudo salvo na conta?
export function ouvirSincronia(o) {
  ouvintes = o;
  return () => { ouvintes = { aoReceber: null, aoMudarEstado: null }; };
}

function sincronia() {
  if (sinc && sincDe === userId) return sinc;
  const dono = userId;
  const [chavePrefs, chaveBase] = [kPrefs(), kBase()];
  const prefs = lsGet(chavePrefs, null);
  sincDe = dono;
  semEnviar = new Set();
  sinc = criarSincronia({
    async ler() {
      const { data, error } = await supabase.from('preferencias').select('dados,atualizado').eq('user_id', dono).maybeSingle();
      if (error) throw error;
      // sem linha nenhuma só é normal em conta nova; com a sessão vencida o banco também responde vazio
      if (!data) {
        const { data: s } = await supabase.auth.getSession();
        if (s.session?.user?.id !== dono) throw new Error('sessão vencida');
      }
      return data && { dados: data.dados, versao: data.atualizado };
    },
    async gravar(dados, versao) {
      const linha = { dados, atualizado: new Date().toISOString() };
      const q = versao === null
        ? supabase.from('preferencias').insert({ user_id: dono, ...linha })
        : supabase.from('preferencias').update(linha).eq('user_id', dono).eq('atualizado', versao);
      const { data, error } = await q.select('atualizado');
      if (error?.code === '23505') return null; // outro aparelho criou primeiro
      if (error) throw error;
      return data[0]?.atualizado ?? null;
    },
    guardar(x) {
      lsSet(chavePrefs, x.prefs);
      // sem espaço para a base, é melhor ficar sem ela do que com uma antiga
      if (!lsSet(chaveBase, { base: x.base, primeira: x.primeira })) localStorage.removeItem(chaveBase);
    },
    aoReceber: (origem, novas) => sincDe === dono && ouvintes.aoReceber?.(origem, novas),
  }, { prefs: prefs || {}, ...(prefs ? lsGet(chaveBase, null) || {} : { base: {} }) });
  return sinc;
}

// avisa a tela e, se algo não subiu, tenta de novo sozinho (30 s, depois 1, 2, 4 e 5 min; e ao voltar a internet)
let espera = 0;
let relogio = null;
function conferirEstado() {
  const ok = !!sinc?.emDia() && !semEnviar.size;
  ouvintes.aoMudarEstado?.(ok);
  clearTimeout(relogio);
  if (ok) espera = 0;
  else {
    espera = Math.min(espera ? espera * 2 : 30000, 300000);
    relogio = setTimeout(enviarPendentes, espera);
  }
  return ok;
}
export async function enviarPendentes() {
  if (!supabase || !sinc || sincDe !== userId) return;
  const dono = userId;
  const todas = lsGet(kResp(), {});
  const pares = [...semEnviar].filter((u) => todas[u]).map((u) => [u, todas[u]]);
  try {
    for (let i = 0; i < pares.length; i += 500) await enviarRespostas(pares.slice(i, i + 500));
    pares.forEach(([u]) => semEnviar.delete(u));
  } catch (e) {
    console.warn('Respostas ainda não enviadas', e);
  }
  await sinc.enviar();
  if (dono === userId) conferirEstado();
}
if (supabase) window.addEventListener('online', () => { espera = 0; enviarPendentes(); });

// ---------- sessão ----------
export async function obterUsuario() {
  if (!supabase) {
    if (await detectarClaude()) {
      const me = await cuser.me();
      const nome = me.name || lsGet('estudaai:local:nome', null);
      return nome ? { id: cid, nome, email: null } : null;
    }
    const nome = lsGet('estudaai:local:nome', null);
    return nome ? { id: 'local', nome, email: null } : null;
  }
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  userId = u.id;
  const nome = u.user_metadata?.nome || u.user_metadata?.full_name || u.user_metadata?.name || (u.email || '').split('@')[0];
  return { id: u.id, nome, email: u.email, admin: ADMIN_EMAILS.includes((u.email || '').toLowerCase()) };
}

export function aoMudarSessao(cb) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((evento) => {
    if (evento === 'PASSWORD_RECOVERY') cb('recuperar');
    else if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') setTimeout(() => cb(), 0);
  });
  return () => data.subscription.unsubscribe();
}

export async function entrarLocal(nome) {
  lsSet('estudaai:local:nome', nome.trim());
}

const traduzir = (e) => {
  const m = (e?.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Este e-mail já tem conta. Use "Entrar".';
  if (m.includes('password should be')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('email not confirmed')) return 'Confirme o seu e-mail pelo link que enviamos antes de entrar.';
  if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (m.includes('invalid') && m.includes('email')) return 'E-mail inválido.';
  return e?.message || 'Erro desconhecido.';
};

export async function entrarComSenha(email, senha) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(traduzir(error));
}

// devolve true se já entrou; false se precisa confirmar o e-mail
export async function criarConta(nome, email, senha) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { nome }, emailRedirectTo: window.location.origin },
  });
  if (error) throw new Error(traduzir(error));
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('Este e-mail já tem conta. Use "Entrar".');
  }
  return !!data.session;
}

export async function entrarComProvedor(provedor) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: provedor,
    options: { redirectTo: window.location.origin, ...(provedor === 'azure' ? { scopes: 'email' } : {}) },
  });
  if (error) throw new Error(traduzir(error));
}

export async function recuperarSenha(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) throw new Error(traduzir(error));
}

export async function definirNovaSenha(senha) {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) throw new Error(traduzir(error));
}

export async function sair() {
  if (supabase) await (await import('./avisosAparelho.js')).esquecerAparelho();
  if (supabase) {
    if (sinc && !conferirEstado()) await comPrazo(enviarPendentes(), 5000); // última chance antes de sair
    clearTimeout(relogio);
    await supabase.auth.signOut();
  }
  else if (modo === 'claude') return;
  else localStorage.removeItem('estudaai:local:nome');
}

// ---------- dados ----------
// respostas: { uid: [letra, acertou(0/1), timestamp, segundos] }
export async function carregarDados() {
  let respostas = lsGet(kResp(), {});
  let prefs = lsGet(kPrefs(), {});
  let somenteLocal = modo === 'local';
  if (modo === 'claude') {
    try {
      const snap = await comPrazo(cdb.collection(`data/users/${cid}`).get());
      if (!snap) throw new Error('sem resposta');
      const daConta = {};
      let prefsConta = null;
      for (const d of snap.docs) {
        const corpo = d.data() || {};
        if (d.id === 'prefs') prefsConta = corpo.p;
        else if (d.id.startsWith('r')) Object.assign(daConta, corpo.r || {});
      }
      const pendentes = Object.keys(respostas).filter((u) => !daConta[u]);
      respostas = { ...respostas, ...daConta };
      if (prefsConta) prefs = { ...prefs, ...prefsConta };
      for (const sh of new Set(pendentes.map(shardDe))) {
        if (!(await gravarShard(respostas, sh))) somenteLocal = true;
      }
      lsSet(kResp(), respostas);
      lsSet(kPrefs(), prefs);
    } catch (e) {
      console.warn('Falha ao carregar da conta', e);
      somenteLocal = true;
    }
  }
  if (supabase) {
    const lidas = sincronia().buscar();
    try {
      // o banco devolve no máximo 1000 linhas por consulta: lê as respostas em páginas
      const lerRespostas = async () => {
        const todas = [];
        for (let de = 0; ; de += 1000) {
          const { data, error } = await supabase.from('respostas').select('uid,letra,acertou,ts,segundos').order('uid').range(de, de + 999);
          if (error) throw error;
          todas.push(...data);
          if (data.length < 1000) return todas;
        }
      };
      const linhas = await lerRespostas();
      const daConta = {};
      for (const x of linhas) daConta[x.uid] = [x.letra, x.acertou ? 1 : 0, Number(x.ts), x.segundos || 0];
      // mescla: o que estiver só no aparelho (ex.: respondido offline) sobe para a conta
      const pendentes = Object.entries({ ...lsGet(kResp(), {}), ...respostas }).filter(([uid]) => !daConta[uid]);
      respostas = { ...respostas, ...Object.fromEntries(pendentes), ...daConta };
      lsSet(kResp(), respostas);
      pendentes.forEach(([uid]) => semEnviar.add(uid));
      for (let i = 0; i < pendentes.length; i += 500) {
        await enviarRespostas(pendentes.slice(i, i + 500));
        pendentes.slice(i, i + 500).forEach(([uid]) => semEnviar.delete(uid));
      }
    } catch (e) {
      console.warn('Falha ao carregar da conta', e);
      somenteLocal = true;
    }
    if (!(await lidas)) somenteLocal = true;
    prefs = sinc.atuais();
    conferirEstado();
  }
  return { respostas, prefs, somenteLocal };
}

async function enviarRespostas(pares) {
  const linhas = pares.map(([uid, [letra, acertou, ts, segundos]]) => ({
    user_id: userId,
    uid,
    letra,
    acertou: !!acertou,
    ts,
    segundos,
  }));
  const { error } = await supabase.from('respostas').upsert(linhas);
  if (error) throw error;
}

// devolve true se salvou na conta; false se ficou só no aparelho
export async function salvarResposta(respostas, uid) {
  lsSet(kResp(), respostas);
  if (modo === 'claude') return gravarShard(respostas, shardDe(uid));
  if (!supabase) return false;
  try {
    await enviarRespostas([[uid, respostas[uid]]]);
    return true;
  } catch (e) {
    console.warn('Resposta salva só localmente', e);
    semEnviar.add(uid);
    conferirEstado();
    return false;
  }
}

export async function salvarPrefs(prefs) {
  if (supabase) {
    const ok = await sincronia().salvar(prefs);
    conferirEstado();
    return ok;
  }
  lsSet(kPrefs(), prefs);
  if (modo === 'claude') return gravar('prefs', { p: prefs });
  return false;
}

export async function zerarRespostas(respostas, uids) {
  lsSet(kResp(), respostas);
  if (modo === 'claude') {
    for (const sh of new Set(uids.map(shardDe))) await gravarShard(respostas, sh);
    return;
  }
  if (!supabase) return;
  try {
    for (let i = 0; i < uids.length; i += 200) {
      await supabase.from('respostas').delete().in('uid', uids.slice(i, i + 200));
    }
  } catch (e) {
    console.warn('Falha ao zerar na conta', e);
  }
}

export function historicoComoTexto(respostas, prefs) {
  return JSON.stringify({ versao: 1, exportado: new Date().toISOString(), respostas, prefs }, null, 2);
}
