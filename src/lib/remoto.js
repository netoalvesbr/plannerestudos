// Banco compartilhado: editais (PDF) e questões visíveis para todos os usuários.
// A ficha de concurso NÃO é compartilhada: a política do banco mostra a cada pessoa só os
// concursos que ela mesma cadastrou (decisão de 12/12/2026).
// Com Supabase: tabelas "concursos" e "questoes" + pasta "editais". Sem Supabase (modo local): localStorage.
import { supabase } from './store.js';

const LS = 'estudaai:banco-local';
const lerLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LS)) || { concursos: [], questoes: [] };
  } catch {
    return { concursos: [], questoes: [] };
  }
};
const gravarLocal = (b) => {
  try {
    localStorage.setItem(LS, JSON.stringify(b));
  } catch {
    /* sem armazenamento */
  }
};

// ---------- identificador da questão (mesma regra dos geradores em Python) ----------
export async function uidDe(texto) {
  const norm = texto
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]/gu, '');
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(norm));
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);
}

// ---------- conversão linha do banco ⇄ objeto do app ----------
const concursoDoBanco = (r) => ({
  id: r.id,
  sigla: r.sigla,
  nome: r.nome,
  orgao: r.orgao || '',
  banca: r.banca || '',
  edital: r.edital || '',
  editalUrl: r.edital_url || null,
  dataProva: r.data_prova || null,
  formato: r.formato || 'A-E',
  meta: Number(r.meta ?? 0.75),
  fases: r.fases || [],
  cargos: r.cargos || [],
  disciplinas: (r.disciplinas || []).map((d) => ({ grupo: d.bloco || 'Disciplinas', ...d })),
  cronograma: r.cronograma || [],
  prova: r.prova?.blocos ? r.prova : null,
  modelo: r.prova?.modelo || null,
  repescagem: r.prova?.repescagem || null,
  criadoPor: r.criado_por,
  criadoEm: r.criado_em || null,
  remoto: true,
});

const concursoParaBanco = (c) => ({
  sigla: c.sigla,
  nome: c.nome,
  orgao: c.orgao || null,
  banca: c.banca || null,
  edital: c.edital || null,
  edital_url: c.editalUrl || null,
  data_prova: c.dataProva || null,
  formato: c.formato || 'A-E',
  meta: c.meta ?? 0.75,
  fases: c.fases || [],
  cargos: c.cargos || [],
  disciplinas: (c.disciplinas || []).map(({ nome, bloco, fase, area, topicos, cargos }) => ({ nome, bloco: bloco || null, fase: fase || null, area: area || null, topicos: topicos || [], ...(cargos?.length ? { cargos } : {}) })),
  cronograma: c.cronograma || [],
  prova: c.prova?.blocos || c.modelo || c.repescagem ? { ...(c.prova?.blocos ? c.prova : {}), modelo: c.modelo || null, repescagem: c.repescagem || null } : null,
});

export const questaoDoBanco = (r) => ({
  uid: r.uid,
  concursos: r.concurso_id ? [r.concurso_id] : [],
  fase: r.fase || null,
  area: r.area || null,
  cargos: r.cargos || null,
  banca: r.banca || '',
  ano: r.ano || null,
  orgao_prova_original: r.orgao_prova || null,
  origem: r.origem || 'prova_anterior',
  concursoRef: r.concurso_ref || '',
  formato: r.formato || 'A-E',
  bloco: r.bloco || '',
  materia: r.materia,
  assunto: r.assunto || 'Geral',
  dificuldade: r.dificuldade || '',
  enunciado: r.enunciado,
  alternativas: r.alternativas || null,
  gabarito: r.formato === 'discursiva' ? 'OK' : r.gabarito,
  espelho: r.espelho || '',
  anulada: !!r.anulada,
  comentario: r.comentario || '',
  fonte: r.fonte || '',
  criadoPor: r.criado_por,
  criadoEm: r.criado_em || null,
  remoto: true,
});

// ---------- bancos de questões prontos da plataforma ----------
// Lotes inéditos publicados com o site (public/dados), gerados em ferramentas/. Só são baixados por quem
// acompanha o concurso correspondente. Para publicar outro lote, basta acrescentar o arquivo à lista.
const LOTES = [
  { concurso: /receita federal/i, arquivos: ['/dados/questoes-rfb-1.json'] },
  { concurso: /c[âa]mara dos deputados/i, arquivos: ['/dados/questoes-camara-1.json'] },
];
async function questoesDosLotes(concursos) {
  const out = [];
  for (const l of LOTES) {
    const meus = concursos.filter((c) => l.concurso.test(`${c.nome} ${c.orgao}`)).map((c) => c.id);
    if (!meus.length) continue;
    for (const url of l.arquivos) {
      try {
        const r = await fetch(url);
        if (!r.ok) continue;
        const j = await r.json();
        out.push(...j.questoes.map((q) => ({ anulada: false, espelho: '', cargos: null, fase: null, area: null, ano: null, ...q, concursos: meus, banca: j.banca, origem: j.origem, formato: j.formato, concursoRef: j.concursoRef, criadoPor: null, criadoEm: null, remoto: true, lote: j.lote })));
      } catch {
        /* sem o lote, o restante do banco continua funcionando */
      }
    }
  }
  return out;
}

// ---------- leitura ----------
export async function carregarBanco() {
  if (!supabase) {
    const b = lerLocal();
    const locais = b.concursos.map(concursoDoBanco);
    return { concursos: locais, questoes: [...b.questoes.map(questaoDoBanco), ...(await questoesDosLotes(locais))] };
  }
  const { data: cs, error: e1 } = await supabase.from('concursos').select('*').order('criado_em');
  if (e1) throw e1;
  const qs = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from('questoes').select('*').order('criado_em').range(de, de + 999);
    if (error) throw error;
    qs.push(...data);
    if (data.length < 1000) break;
  }
  const concursos = cs.map(concursoDoBanco);
  return { concursos, questoes: [...qs.map(questaoDoBanco), ...(await questoesDosLotes(concursos))] };
}

// ---------- concursos ----------
export async function enviarEdital(arquivo) {
  if (!arquivo || !supabase) return null;
  const nome = `${crypto.randomUUID()}/${arquivo.name.normalize('NFKD').replace(/[^\w.-]+/g, '_')}`;
  const { error } = await supabase.storage.from('editais').upload(nome, arquivo, { contentType: 'application/pdf' });
  if (error) throw new Error('Não foi possível enviar o PDF do edital: ' + error.message);
  return supabase.storage.from('editais').getPublicUrl(nome).data.publicUrl;
}

export async function salvarConcurso(dados, arquivoPdf, id = null) {
  const url = await enviarEdital(arquivoPdf);
  const linha = concursoParaBanco({ ...dados, editalUrl: url || dados.editalUrl });
  if (!supabase) {
    const b = lerLocal();
    if (id) b.concursos = b.concursos.map((c) => (c.id === id ? { ...c, ...linha } : c));
    else b.concursos.push({ ...linha, id: crypto.randomUUID(), criado_por: 'local' });
    gravarLocal(b);
    return id || b.concursos.at(-1).id;
  }
  if (id) {
    const { error } = await supabase.from('concursos').update({ ...linha, atualizado: new Date().toISOString() }).eq('id', id);
    if (error) throw new Error(error.message);
    return id;
  }
  const { data, error } = await supabase.from('concursos').insert(linha).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function excluirConcurso(id) {
  if (!supabase) {
    const b = lerLocal();
    b.concursos = b.concursos.filter((c) => c.id !== id);
    gravarLocal(b);
    return;
  }
  const { error } = await supabase.from('concursos').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- questões ----------
// lista: objetos do app (com uid). Devolve quantas eram novas e quantas já existiam no banco.
export async function salvarQuestoes(lista) {
  const linhas = lista.map((q) => ({
    uid: q.uid,
    concurso_id: q.concursoId || null,
    concurso_ref: q.concursoRef || null,
    fase: q.fase || null,
    area: q.area || null,
    banca: q.banca || null,
    ano: q.ano ? Number(q.ano) : null,
    orgao_prova: q.orgao || null,
    origem: q.origem || 'prova_anterior',
    formato: q.formato,
    bloco: q.bloco || null,
    materia: q.materia,
    assunto: q.assunto || null,
    enunciado: q.enunciado,
    alternativas: q.formato === 'discursiva' || q.formato === 'CE' ? null : q.alternativas,
    gabarito: q.anulada ? null : q.formato === 'discursiva' ? null : q.gabarito,
    espelho: q.espelho || null,
    anulada: !!q.anulada,
    fonte: q.fonte || null,
    ...(q.comentario ? { comentario: q.comentario } : {}),
  }));
  if (!supabase) {
    const b = lerLocal();
    const existentes = new Set(b.questoes.map((x) => x.uid));
    const novas = linhas.filter((l) => !existentes.has(l.uid));
    b.questoes.push(...novas.map((n) => ({ ...n, criado_por: 'local', criado_em: new Date().toISOString() })));
    gravarLocal(b);
    return { novas: novas.length, repetidas: linhas.length - novas.length };
  }
  // descobre quais já existem para informar ao usuário
  const uids = linhas.map((l) => l.uid);
  const existentes = new Set();
  for (let i = 0; i < uids.length; i += 200) {
    const { data, error } = await supabase.from('questoes').select('uid').in('uid', uids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    data.forEach((d) => existentes.add(d.uid));
  }
  const novas = linhas.filter((l) => !existentes.has(l.uid));
  for (let i = 0; i < novas.length; i += 200) {
    const { error } = await supabase.from('questoes').upsert(novas.slice(i, i + 200), { onConflict: 'uid', ignoreDuplicates: true });
    if (error) throw erroDePlano(error, 'Importar provas');
  }
  return { novas: novas.length, repetidas: linhas.length - novas.length };
}

// exclui várias questões de uma vez (um lote importado). Só apaga as que a pessoa criou (ou todas, se for administrador).
export async function excluirQuestoes(uids) {
  if (!supabase) {
    const b = lerLocal();
    const fora = new Set(uids);
    b.questoes = b.questoes.filter((q) => !fora.has(q.uid));
    gravarLocal(b);
    return uids.length;
  }
  let n = 0;
  for (let i = 0; i < uids.length; i += 100) {
    const { data, error } = await supabase.from('questoes').delete().in('uid', uids.slice(i, i + 100)).select('uid');
    if (error) throw new Error(error.message);
    n += data?.length || 0;
  }
  return n;
}

export async function excluirQuestao(uid) {
  if (!supabase) {
    const b = lerLocal();
    b.questoes = b.questoes.filter((q) => q.uid !== uid);
    gravarLocal(b);
    return;
  }
  const { error } = await supabase.from('questoes').delete().eq('uid', uid);
  if (error) throw new Error(error.message);
}

// ---------- biblioteca compartilhada de editais verticalizados ----------
const LSV = 'estudaai:verticalizados-local';
export async function listarVerticalizados() {
  if (!supabase) {
    try {
      return JSON.parse(localStorage.getItem(LSV)) || [];
    } catch {
      return [];
    }
  }
  const { data, error } = await supabase.from('verticalizados').select('*').order('criado_em', { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return data;
}

export async function compartilharVerticalizado({ titulo, descricao, disciplinas, autorNome }) {
  const linha = { titulo, descricao: descricao || null, disciplinas, autor_nome: autorNome || null };
  if (!supabase) {
    const l = await listarVerticalizados();
    l.unshift({ ...linha, id: crypto.randomUUID(), criado_por: 'local', criado_em: new Date().toISOString() });
    localStorage.setItem(LSV, JSON.stringify(l));
    return;
  }
  const { error } = await supabase.from('verticalizados').insert(linha);
  if (error) throw new Error(error.message);
}

export async function excluirVerticalizado(id) {
  if (!supabase) {
    const l = (await listarVerticalizados()).filter((v) => v.id !== id);
    localStorage.setItem(LSV, JSON.stringify(l));
    return;
  }
  const { error } = await supabase.from('verticalizados').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- acessos e painel do administrador ----------
// registra 1 acesso por abertura do site (por aba), sem atrapalhar se a tabela ainda não existir
export async function registrarAcesso() {
  if (!supabase) return;
  try {
    if (sessionStorage.getItem('estudaai.acesso')) return;
    sessionStorage.setItem('estudaai.acesso', '1');
    const movel = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    await supabase.from('acessos').insert({ aparelho: movel ? 'celular' : 'computador' });
  } catch {
    /* ignora */
  }
}

export async function dadosAdmin(dias = 90) {
  if (!supabase) throw new Error('O painel de acessos só funciona com contas (modo online).');
  const { data: usuarios, error: e1 } = await supabase.rpc('admin_usuarios');
  if (e1) throw new Error(/admin_usuarios|function/i.test(e1.message) ? 'O registro de acessos ainda não foi ativado no banco de dados.' : e1.message);
  const desde = new Date(Date.now() - dias * 86400000).toISOString();
  const acessos = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from('acessos').select('user_id, em, aparelho').gte('em', desde).order('em').range(de, de + 999);
    if (error) throw new Error(error.message);
    acessos.push(...data);
    if (data.length < 1000) break;
  }
  return { usuarios: usuarios || [], acessos };
}

// ---------- leis: jurisprudência/doutrina por artigo ----------
const LS_ANOT = 'estudaai.anotacoesLei';
export async function anotacoesDaLei(lei) {
  if (!supabase) {
    try {
      return (JSON.parse(localStorage.getItem(LS_ANOT)) || []).filter((a) => a.lei === lei);
    } catch {
      return [];
    }
  }
  const { data, error } = await supabase.from('anotacoes_lei').select('*').eq('lei', lei).order('criado_em');
  if (error) throw new Error(/anotacoes_lei/.test(error.message) ? 'A jurisprudência por artigo ainda não foi ativada no banco de dados.' : error.message);
  return data;
}
export async function salvarAnotacoes(lista) {
  lista = lista.map((a) => ({ ...a, url: /^https?:\/\//i.test((a.url || '').trim()) ? a.url.trim() : null }));
  if (!supabase) {
    const todas = JSON.parse(localStorage.getItem(LS_ANOT) || '[]');
    const novas = lista.map((a) => ({ ...a, id: crypto.randomUUID(), criado_por: 'local', criado_em: new Date().toISOString() }));
    localStorage.setItem(LS_ANOT, JSON.stringify([...todas, ...novas]));
    return novas;
  }
  const { data, error } = await supabase.from('anotacoes_lei').insert(lista).select('*');
  if (error) throw new Error(error.message);
  return data;
}
export async function excluirAnotacao(id) {
  if (!supabase) {
    const todas = JSON.parse(localStorage.getItem(LS_ANOT) || '[]');
    localStorage.setItem(LS_ANOT, JSON.stringify(todas.filter((a) => a.id !== id)));
    return;
  }
  const { error } = await supabase.from('anotacoes_lei').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- PDFs interativos ----------
const LS_EST = 'estudaai.estudos';
export async function listarEstudos(materia) {
  if (!supabase) {
    try {
      return (JSON.parse(localStorage.getItem(LS_EST)) || []).filter((e) => !materia || e.materia === materia);
    } catch {
      return [];
    }
  }
  let q = supabase.from('estudos_interativos').select('id, materia, topico, concurso_ref, criado_por, criado_em');
  if (materia) q = q.eq('materia', materia);
  const { data, error } = await q.order('criado_em');
  if (error) throw new Error(/estudos_interativos/.test(error.message) ? 'Os PDFs interativos ainda não foram ativados no banco de dados.' : error.message);
  return data;
}
export async function lerEstudo(id) {
  if (!supabase) return (JSON.parse(localStorage.getItem(LS_EST)) || []).find((e) => e.id === id);
  const { data, error } = await supabase.from('estudos_interativos').select('*').eq('id', id).single();
  if (error) throw new Error(error.message);
  return data;
}
export async function salvarEstudo(e) {
  if (!supabase) {
    const todos = JSON.parse(localStorage.getItem(LS_EST) || '[]');
    const novo = { ...e, id: crypto.randomUUID(), criado_por: 'local', criado_em: new Date().toISOString() };
    localStorage.setItem(LS_EST, JSON.stringify([...todos, novo]));
    return novo;
  }
  const { data, error } = await supabase.from('estudos_interativos').insert(e).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}
export async function excluirEstudo(id) {
  if (!supabase) {
    localStorage.setItem(LS_EST, JSON.stringify((JSON.parse(localStorage.getItem(LS_EST)) || []).filter((e) => e.id !== id)));
    return;
  }
  const { error } = await supabase.from('estudos_interativos').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- texto das leis ----------
const LS_LEIS = 'estudaai.leisTexto';
const lerLeisLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_LEIS)) || {};
  } catch {
    return {};
  }
};
export async function textoLei(id) {
  if (!supabase) return lerLeisLocal()[id] || null;
  const { data, error } = await supabase.from('leis_texto').select('dados, atualizado').eq('id', id).maybeSingle();
  if (error) throw new Error(/leis_texto/.test(error.message) ? 'O banco de leis ainda não foi ativado.' : error.message);
  return data;
}
export async function statusLeis() {
  if (!supabase) return Object.entries(lerLeisLocal()).map(([id, v]) => ({ id, atualizado: v.atualizado, fonte: v.fonte, meta: v.dados?.meta }));
  const { data, error } = await supabase.from('leis_texto').select('id, atualizado, fonte, meta:dados->meta');
  if (error) throw new Error(/leis_texto/.test(error.message) ? 'O banco de leis ainda não foi ativado no banco de dados.' : error.message);
  return data;
}
export async function salvarTextoLei(id, dados, fonte) {
  if (!supabase) {
    try {
      localStorage.setItem(LS_LEIS, JSON.stringify({ ...lerLeisLocal(), [id]: { dados, fonte, atualizado: new Date().toISOString() } }));
    } catch {
      throw new Error('Sem espaço no navegador para guardar esta lei no modo local.');
    }
    return;
  }
  const { error } = await supabase.from('leis_texto').upsert({ id, dados, fonte, atualizado: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

// ---------- biblioteca compartilhada ----------
const LS_BIB = 'estudaai.biblioteca';
const bibLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_BIB)) || [];
  } catch {
    return [];
  }
};
export async function listarBiblioteca(categoria) {
  if (!supabase) return bibLocal().filter((x) => !categoria || x.categoria === categoria);
  let q = supabase.from('biblioteca').select('*').order('criado_em', { ascending: false });
  if (categoria) q = q.eq('categoria', categoria);
  const { data, error } = await q;
  if (error) throw new Error(/biblioteca/.test(error.message) ? 'A biblioteca ainda não foi ativada no banco de dados.' : error.message);
  return data;
}
export async function contarBiblioteca() {
  const lista = await listarBiblioteca();
  const n = {};
  for (const x of lista) n[x.categoria] = (n[x.categoria] || 0) + 1;
  return n;
}
const limparNome = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').slice(-80);
export async function enviarArquivo(dados, arquivo, aoProgredir) {
  if (!supabase) {
    if (arquivo.size > 2 * 1024 * 1024) throw new Error('No modo sem conta, só arquivos de até 2 MB.');
    const url = await new Promise((ok, erro) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = () => erro(fr.error);
      fr.readAsDataURL(arquivo);
    });
    const item = { ...dados, id: crypto.randomUUID(), arquivo: url, nome_arquivo: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, criado_por: 'local', criado_em: new Date().toISOString(), downloads: 0 };
    try {
      localStorage.setItem(LS_BIB, JSON.stringify([item, ...bibLocal()]));
    } catch {
      throw new Error('Sem espaço no navegador para este arquivo no modo sem conta.');
    }
    return item;
  }
  const { data: u } = await supabase.auth.getUser();
  const caminho = `${u.user.id}/${Date.now()}-${limparNome(arquivo.name)}`;
  aoProgredir?.('Enviando o arquivo…');
  const { error: e1 } = await supabase.storage.from('biblioteca').upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
  if (recusaDoPlano(e1)) throw erroDePlano(e1, 'Enviar arquivos para a biblioteca');
  if (e1) throw new Error(/mime|type/i.test(e1.message) ? 'Tipo de arquivo não aceito. Envie PDF, imagem (JPG/PNG) ou Word.' : /size|large/i.test(e1.message) ? 'Arquivo grande demais (máximo 25 MB).' : e1.message);
  const { data, error } = await supabase
    .from('biblioteca')
    .insert({ ...dados, arquivo: caminho, nome_arquivo: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, autor_nome: u.user.user_metadata?.nome || u.user.user_metadata?.full_name || u.user.user_metadata?.name || '' })
    .select('*')
    .single();
  if (error) {
    await supabase.storage.from('biblioteca').remove([caminho]);
    throw new Error(error.message);
  }
  return data;
}
export async function linkArquivo(item, baixar = false) {
  if (!supabase) return item.arquivo;
  const { data, error } = await supabase.storage.from('biblioteca').createSignedUrl(item.arquivo, 3600, baixar ? { download: item.nome_arquivo || true } : undefined);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
export async function excluirArquivo(item) {
  if (!supabase) {
    localStorage.setItem(LS_BIB, JSON.stringify(bibLocal().filter((x) => x.id !== item.id)));
    return;
  }
  const { error } = await supabase.from('biblioteca').delete().eq('id', item.id);
  if (error) throw new Error(error.message);
  await supabase.storage.from('biblioteca').remove([item.arquivo]);
}

// baixa o arquivo da biblioteca como File (para gerar questões a partir dele)
export async function baixarArquivoBiblioteca(item) {
  const url = supabase ? (await supabase.storage.from('biblioteca').createSignedUrl(item.arquivo, 600)).data?.signedUrl : item.arquivo;
  if (!url) throw new Error('Não foi possível abrir o arquivo.');
  const blob = await (await fetch(url)).blob();
  return new File([blob], item.nome_arquivo || `${item.titulo}.pdf`, { type: item.tipo || blob.type || 'application/pdf' });
}
export async function mudarPrivacidade(item, privado) {
  if (!supabase) {
    localStorage.setItem(LS_BIB, JSON.stringify(bibLocal().map((x) => (x.id === item.id ? { ...x, privado } : x))));
    return;
  }
  const { error } = await supabase.from('biblioteca').update({ privado }).eq('id', item.id);
  if (error) throw new Error(/privado/.test(error.message) ? 'A opção de arquivo privado ainda não foi ativada no banco de dados.' : error.message);
}

// ---------- planos (quem tem acesso liberado) ----------
// Quem define o plano é o administrador. A pessoa só consegue ler o próprio (ver 009_planos.sql).
// O banco recusa gravar o que é só do plano completo (020_plano_gratuito.sql). Troca o texto
// técnico em inglês por uma explicação.
const recusaDoPlano = (e) => /row-level security/i.test(e?.message || '');
const erroDePlano = (e, recurso) => new Error(recusaDoPlano(e) ? `${recurso} faz parte do plano completo. Veja em 💎 Planos.` : e.message);

export async function planosDosUsuarios() {
  if (!supabase) return {};
  const { data, error } = await supabase.from('planos').select('user_id, plano, ate, obs, atualizado_em');
  if (error) {
    if (/planos/i.test(error.message)) return { _faltaTabela: true };
    throw new Error(error.message);
  }
  return Object.fromEntries((data || []).map((p) => [p.user_id, p]));
}

export async function definirPlano(userId, plano, { ate = null, obs = null } = {}) {
  if (!supabase) throw new Error('Os planos só funcionam com contas (modo online).');
  const linha = { user_id: userId, plano, ate: plano === 'ilimitado' ? null : ate, obs, atualizado_em: new Date().toISOString() };
  const { error } = await supabase.from('planos').upsert(linha, { onConflict: 'user_id' });
  if (error) throw new Error(/planos/i.test(error.message) ? 'A tabela de planos ainda não foi criada no banco (009_planos.sql).' : error.message);
  return linha;
}

export async function meuPlano() {
  if (!supabase) return { plano: 'ilimitado', ativo: true };
  const { data, error } = await supabase.rpc('meu_plano');
  if (error) return { plano: 'teste', ativo: true, indefinido: true };
  return data?.[0] || { plano: 'teste', ativo: true };
}

// ---------- opiniões, problemas e sugestões de melhoria ----------
// Em modo local (sem conta) guardamos no próprio aparelho para a pessoa não perder o que escreveu.
const LS_SUG = 'estudaai_sugestoes';
const sugLocal = () => { try { return JSON.parse(localStorage.getItem(LS_SUG) || '[]'); } catch { return []; } };

const semTabelaSug = (msg) => /sugestoes|does not exist|schema cache/i.test(msg || '');

export async function enviarSugestao({ tipo = 'sugestao', texto, nota = null, tela = null, nome = null, email = null }) {
  const limpo = String(texto || '').trim();
  if (limpo.length < 5) throw new Error('Escreva um pouco mais para eu entender o seu recado.');
  if (limpo.length > 4000) throw new Error('O texto ficou muito longo. Resuma em até 4.000 caracteres.');
  const linha = { tipo, texto: limpo, nota, tela, nome, email, criado_em: new Date().toISOString() };
  if (!supabase) {
    localStorage.setItem(LS_SUG, JSON.stringify([{ id: `local-${Date.now()}`, situacao: 'nova', ...linha }, ...sugLocal()]));
    return { ...linha, local: true };
  }
  const { data: { user } = {} } = await supabase.auth.getUser();
  if (!user) throw new Error('Entre na sua conta para enviar.');
  const { data, error } = await supabase
    .from('sugestoes')
    .insert({ ...linha, user_id: user.id, nome: nome || user.user_metadata?.name || null, email: email || user.email || null })
    .select()
    .single();
  if (error) throw new Error(semTabelaSug(error.message) ? 'A caixa de sugestões ainda não foi criada no banco (010_sugestoes.sql).' : error.message);
  return data;
}

export async function minhasSugestoes() {
  if (!supabase) return sugLocal();
  const { data, error } = await supabase.from('sugestoes').select('*').order('criado_em', { ascending: false });
  if (error) {
    if (semTabelaSug(error.message)) return [];
    throw new Error(error.message);
  }
  return data || [];
}

// administrador: lê tudo (a RLS é quem garante) e muda a situação
export async function todasSugestoes() {
  if (!supabase) return sugLocal();
  const { data, error } = await supabase.from('sugestoes').select('*').order('criado_em', { ascending: false }).limit(300);
  if (error) {
    if (semTabelaSug(error.message)) return { _faltaTabela: true, lista: [] };
    throw new Error(error.message);
  }
  return { lista: data || [] };
}

export async function mudarSituacaoSugestao(id, situacao) {
  if (!supabase) throw new Error('Só funciona com conta (modo online).');
  const { error } = await supabase.from('sugestoes').update({ situacao }).eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- leituras em voz alta ----------
// O texto lido é pessoal: a RLS (011_leituras.sql) deixa cada pessoa ver só as suas,
// e o administrador NÃO tem acesso. Sem conta, fica guardado só no aparelho.
const LS_LEIT = 'estudaai_leituras';
const leitLocal = () => { try { return JSON.parse(localStorage.getItem(LS_LEIT) || '[]'); } catch { return []; } };

const semTabelaLeit = (msg) => /leituras|does not exist|schema cache/i.test(msg || '');

// título e capítulo só vão quando quem chama fala deles: corrigir o texto não os apaga
const divisaoEscolhida = (d) => (d.titulo === undefined && d.capitulo === undefined ? {}
  : { titulo: d.titulo || null, capitulo: d.capitulo || null });
// quanto foi lido em cada dia (022_leituras_dias.sql); quem não fala dele não o apaga
const diasLidos = (d) => (d.dias === undefined ? {} : { dias: d.dias });
// Banco ainda sem as colunas novas (021 e 022): a leitura é guardada sem elas.
const COLUNAS_NOVAS = { 'titulo|capitulo': ['titulo', 'capitulo'], dias: ['dias'] };
async function gravarSemColunaNova(gravar, linha) {
  let r = await gravar(linha);
  for (const [nome, colunas] of Object.entries(COLUNAS_NOVAS)) {
    if (!r.error || !new RegExp(`\\b(${nome})\\b`, 'i').test(r.error.message || '')) continue;
    linha = Object.fromEntries(Object.entries(linha).filter(([c]) => !colunas.includes(c)));
    r = await gravar(linha);
  }
  return r;
}

export async function salvarLeitura(dados) {
  const linha = {
    concurso_id: dados.concursoId || null,
    materia: dados.materia || null,
    assunto: dados.assunto || null,
    obra: dados.obra || null,
    ...divisaoEscolhida(dados),
    pagina_ini: dados.paginaIni || null,
    pagina_fim: dados.paginaFim || null,
    texto: dados.texto || '',
    palavras: dados.palavras || 0,
    segundos: dados.segundos || 0,
    ...diasLidos(dados),
    idioma: dados.idioma || 'pt-BR',
    criado_em: new Date().toISOString(),
  };
  if (!supabase) {
    // Sem conta não há onde guardar o áudio (o navegador não aguenta arquivos grandes),
    // então guardamos só o texto. Quem chama oferece o download do áudio.
    const nova = { id: `local-${Date.now()}`, ...linha };
    localStorage.setItem(LS_LEIT, JSON.stringify([nova, ...leitLocal()].slice(0, 100)));
    return nova;
  }
  const { data: { user } = {} } = await supabase.auth.getUser();
  if (!user) throw new Error('Entre na sua conta para guardar a leitura.');

  // o áudio vai primeiro: se o envio falhar, não deixamos um registro apontando para o vazio
  let caminho = null;
  if (dados.audio?.blob) {
    const nome = `${user.id}/${Date.now()}.${dados.audio.ext || 'webm'}`;
    const { error: eUp } = await supabase.storage
      .from('leituras')
      .upload(nome, dados.audio.blob, { contentType: dados.audio.mime, upsert: false });
    if (eUp) {
      if (/bucket|not found/i.test(eUp.message)) throw new Error('O espaço do áudio ainda não foi criado no banco (012_leitura_audio.sql).');
      if (/size|large|exceeded/i.test(eUp.message)) throw new Error('O áudio ficou grande demais para ser guardado. Faça leituras mais curtas.');
      throw new Error(`Não foi possível enviar o áudio: ${eUp.message}`);
    }
    caminho = nome;
    linha.audio = nome;
    linha.audio_bytes = dados.audio.bytes || dados.audio.blob.size;
    linha.audio_tipo = dados.audio.mime || null;
  }

  const inserir = (l) => supabase.from('leituras').insert({ ...l, user_id: user.id }).select().single();
  const { data, error } = await gravarSemColunaNova(inserir, linha);
  if (error) {
    if (caminho) await supabase.storage.from('leituras').remove([caminho]);
    if (recusaDoPlano(error)) throw erroDePlano(error, 'Guardar leituras');
    throw new Error(semTabelaLeit(error.message) ? 'O registro de leituras ainda não foi criado no banco (011_leituras.sql).' : error.message);
  }
  return data;
}

// Atualiza uma leitura já começada — é o que o salvamento automático usa enquanto a
// pessoa ainda está lendo, para não criar um registro novo a cada 30 segundos.
export async function atualizarLeitura(id, dados) {
  const campos = {
    materia: dados.materia || null,
    assunto: dados.assunto || null,
    obra: dados.obra || null,
    ...divisaoEscolhida(dados),
    pagina_ini: dados.paginaIni || null,
    pagina_fim: dados.paginaFim || null,
    texto: dados.texto || '',
    palavras: dados.palavras || 0,
    segundos: dados.segundos || 0,
    ...diasLidos(dados),
  };
  if (!supabase || String(id).startsWith('local-')) {
    const lista = leitLocal().map((l) => (l.id === id ? { ...l, ...campos } : l));
    localStorage.setItem(LS_LEIT, JSON.stringify(lista));
    return;
  }
  const gravar = (c) => supabase.from('leituras').update(c).eq('id', id);
  const { error } = await gravarSemColunaNova(gravar, campos);
  if (error) throw new Error(error.message);
}

// Envia o áudio depois que a leitura já existe no banco (o texto foi sendo salvo
// durante a leitura; o áudio só fica pronto quando a pessoa termina).
export async function anexarAudioLeitura(id, audio) {
  if (!supabase || !audio?.blob) return null;
  const { data: { user } = {} } = await supabase.auth.getUser();
  if (!user) throw new Error('Entre na sua conta para guardar o áudio.');
  const nome = `${user.id}/${Date.now()}.${audio.ext || 'webm'}`;
  const { error: eUp } = await supabase.storage
    .from('leituras')
    .upload(nome, audio.blob, { contentType: audio.mime, upsert: false });
  if (eUp) {
    if (/bucket|not found/i.test(eUp.message)) throw new Error('O espaço do áudio ainda não foi criado no banco (012_leitura_audio.sql).');
    if (/size|large|exceeded/i.test(eUp.message)) throw new Error('O áudio ficou grande demais para ser guardado. Faça leituras mais curtas.');
    throw new Error(`Não foi possível enviar o áudio: ${eUp.message}`);
  }
  const { error } = await supabase.from('leituras')
    .update({ audio: nome, audio_bytes: audio.bytes || audio.blob.size, audio_tipo: audio.mime || null })
    .eq('id', id);
  if (error) {
    await supabase.storage.from('leituras').remove([nome]);
    throw new Error(error.message);
  }
  return nome;
}

export async function minhasLeituras({ limite = 50 } = {}) {
  if (!supabase) return leitLocal().slice(0, limite);
  const { data, error } = await supabase.from('leituras').select('*').order('criado_em', { ascending: false }).limit(limite);
  if (error) {
    if (semTabelaLeit(error.message)) return [];
    throw new Error(error.message);
  }
  return data || [];
}

export async function excluirLeitura(id, caminhoAudio = null) {
  if (!supabase || String(id).startsWith('local-')) {
    localStorage.setItem(LS_LEIT, JSON.stringify(leitLocal().filter((l) => l.id !== id)));
    return;
  }
  const { error } = await supabase.from('leituras').delete().eq('id', id);
  if (error) throw new Error(error.message);
  if (caminhoAudio) await supabase.storage.from('leituras').remove([caminhoAudio]);
}

// endereço temporário para tocar ou baixar o áudio de uma leitura (vale 2 horas)
export async function linkAudioLeitura(caminho, baixar = false) {
  if (!supabase || !caminho) return null;
  const { data, error } = await supabase.storage
    .from('leituras')
    .createSignedUrl(caminho, 7200, baixar ? { download: true } : undefined);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

// ---------- áudio das leituras: fica no aparelho, não na nuvem ----------
// Desde dez/2026 o áudio é baixado para o aparelho quando a leitura é guardada e NÃO é enviado
// para o Supabase: na conta fica só o registro (matéria, assunto, obra, páginas, tempo e texto).
// As funções abaixo servem para as leituras antigas, que ainda têm áudio guardado na nuvem.

/** Leituras antigas que ainda têm áudio na nuvem (todas, não só as últimas da lista). */
export async function leiturasComAudio() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('leituras')
    .select('id, materia, assunto, criado_em, audio, audio_bytes')
    .not('audio', 'is', null)
    .order('criado_em');
  if (error) throw new Error(error.message);
  return data || [];
}

/** Baixa da nuvem o arquivo de áudio de uma leitura antiga (devolve o arquivo em si). */
export async function baixarAudioLeitura(caminho) {
  if (!supabase || !caminho) throw new Error('Áudio não encontrado.');
  const { data, error } = await supabase.storage.from('leituras').download(caminho);
  if (error || !data) throw new Error(error?.message || 'Não foi possível baixar o áudio.');
  return data;
}

/** Tira o áudio da nuvem e deixa só o registro da leitura (texto, tempo, páginas). */
export async function retirarAudioLeitura(id, caminho) {
  if (!supabase || !caminho) return;
  const { error: e1 } = await supabase.storage.from('leituras').remove([caminho]);
  if (e1) throw new Error(e1.message);
  const { error } = await supabase.from('leituras').update({ audio: null, audio_bytes: null, audio_tipo: null }).eq('id', id);
  if (error) throw new Error(error.message);
}

// quanto espaço as suas leituras já ocupam
export async function espacoDasLeituras() {
  if (!supabase) return 0;
  const { data, error } = await supabase.from('leituras').select('audio_bytes');
  if (error) return 0;
  return (data || []).reduce((a, l) => a + (l.audio_bytes || 0), 0);
}

/**
 * Leituras além das `pular` mais recentes: quantas são e quantas palavras somam.
 * Serve para a tela calcular o espaço ocupado sem baixar de novo o texto de todas elas.
 */
export async function resumoLeiturasAnteriores(pular = 0) {
  const total = { quantidade: 0, palavras: 0 };
  if (!supabase) {
    leitLocal().slice(pular).forEach((l) => { total.quantidade += 1; total.palavras += l.palavras || 0; });
    return total;
  }
  const LOTE = 1000; // o Supabase devolve no máximo 1.000 linhas por consulta
  for (let de = pular; ; de += LOTE) {
    const { data, error } = await supabase.from('leituras').select('palavras')
      .order('criado_em', { ascending: false }).order('id').range(de, de + LOTE - 1);
    if (error) throw new Error(error.message);
    (data || []).forEach((l) => { total.quantidade += 1; total.palavras += l.palavras || 0; });
    if ((data || []).length < LOTE) return total;
  }
}

/** O tempo de todas as leituras, sem o texto: é o que o resumo diário soma. */
export async function temposDasLeituras() {
  if (!supabase) return leitLocal();
  const LOTE = 1000;
  const todas = [];
  let campos = 'criado_em, segundos, dias';
  for (;;) {
    const { data, error } = await supabase.from('leituras').select(campos)
      .order('criado_em', { ascending: false }).order('id').range(todas.length, todas.length + LOTE - 1);
    if (error && campos.includes('dias') && /\bdias\b/.test(error.message)) {
      campos = 'criado_em, segundos'; // banco ainda sem a 022
      continue;
    }
    if (error) throw new Error(error.message);
    todas.push(...(data || []));
    if ((data || []).length < LOTE) return todas;
  }
}

// ---------- fotos das páginas de sumário (📑 Sumário do livro, na leitura em voz alta) ----------
// A lista de itens fica nas preferências (pequena, vai junto com a conta). As fotos das páginas
// do sumário são maiores: com conta vão para o balde privado "sumarios" (014_sumarios.sql);
// sem conta, ou se o balde ainda não existir, ficam guardadas neste aparelho (IndexedDB).
const IDB_NOME = 'estudaai-sumarios';
function idb() {
  return new Promise((ok, falha) => {
    if (typeof indexedDB === 'undefined') return falha(new Error('Este navegador não guarda arquivos.'));
    const r = indexedDB.open(IDB_NOME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });
}
async function idbFazer(modo, fn) {
  const db = await idb();
  return new Promise((ok, falha) => {
    const tx = db.transaction('fotos', modo);
    const req = fn(tx.objectStore('fotos'));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = () => falha(tx.error);
  });
}

const semBaldeSum = (msg) => /bucket|not found|does not exist/i.test(msg || '');

/** Guarda as fotos e devolve as referências: [{ onde: 'nuvem'|'aparelho', caminho }]. */
export async function salvarFotosSumario(blobs) {
  const marca = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let user = null;
  if (supabase) user = (await supabase.auth.getUser()).data?.user || null;
  if (user) {
    const refs = [];
    let falhou = null;
    for (let i = 0; i < blobs.length; i++) {
      const caminho = `${user.id}/${marca}-${i + 1}.jpg`;
      const { error } = await supabase.storage.from('sumarios').upload(caminho, blobs[i], { contentType: 'image/jpeg', upsert: false });
      if (error) {
        falhou = error;
        break;
      }
      refs.push({ onde: 'nuvem', caminho });
    }
    if (!falhou) return { refs, aviso: null };
    if (refs.length) await supabase.storage.from('sumarios').remove(refs.map((r) => r.caminho));
    if (recusaDoPlano(falhou)) throw erroDePlano(falhou, 'O sumário do livro');
    if (!semBaldeSum(falhou.message)) throw new Error(`Não foi possível enviar as páginas do sumário: ${falhou.message}`);
    // balde ainda não criado: guarda no aparelho para não perder o trabalho
    const locais = await fotosNoAparelho(blobs, marca);
    return { refs: locais, aviso: 'As páginas do sumário ficaram só neste aparelho: o espaço delas ainda não foi criado no banco (014_sumarios.sql).' };
  }
  return { refs: await fotosNoAparelho(blobs, marca), aviso: null };
}

async function fotosNoAparelho(blobs, marca) {
  const refs = blobs.map((_, i) => ({ onde: 'aparelho', caminho: `${marca}-${i + 1}` }));
  await idbFazer('readwrite', (st) => {
    blobs.forEach((b, i) => st.put(b, refs[i].caminho));
    return null;
  });
  return refs;
}

/** Endereço para mostrar a foto. Com conta vale 2 horas; no aparelho, até fechar a página. */
export async function linkFotoSumario(ref) {
  if (!ref) return null;
  if (ref.onde === 'nuvem') {
    if (!supabase) return null;
    const { data, error } = await supabase.storage.from('sumarios').createSignedUrl(ref.caminho, 7200);
    if (error) throw new Error(error.message);
    return data.signedUrl;
  }
  const blob = await idbFazer('readonly', (st) => st.get(ref.caminho));
  return blob ? URL.createObjectURL(blob) : null;
}

export async function apagarFotosSumario(refs = []) {
  const nuvem = refs.filter((r) => r.onde === 'nuvem').map((r) => r.caminho);
  const aparelho = refs.filter((r) => r.onde === 'aparelho').map((r) => r.caminho);
  if (nuvem.length && supabase) await supabase.storage.from('sumarios').remove(nuvem);
  if (aparelho.length) {
    await idbFazer('readwrite', (st) => {
      aparelho.forEach((c) => st.delete(c));
      return null;
    }).catch(() => {});
  }
}
