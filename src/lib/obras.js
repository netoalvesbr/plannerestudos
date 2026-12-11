// 📚 Catálogo de livros e materiais usado na leitura em voz alta.
//
// São três fontes, somadas nesta ordem:
//   1. OBRAS_PADRAO — a lista que já vem na plataforma (src/data/obras.js);
//   2. tabela "obras" do Supabase — o que o administrador cadastra no painel 👑 Admin
//      (vale para todos os usuários; precisa do arquivo supabase/016_obras.sql rodado);
//   3. prefs.obras — o que cada pessoa digita para si mesma na tela de leitura.
//
// Se a tabela ainda não existir no banco, nada quebra: a lista pronta e as obras da
// própria pessoa continuam funcionando.
import { supabase } from './store.js';
import { OBRAS_PADRAO, TIPOS_OBRA } from '../data/obras.js';

export { OBRAS_PADRAO, TIPOS_OBRA };
export { nomeObra } from '../data/obras.js';

const semTabela = (msg) => /obras|does not exist|schema cache/i.test(msg || '');

/** Obras cadastradas pelo administrador (vazio se a tabela não existir ainda). */
export async function obrasDoBanco() {
  if (!supabase) return { lista: [], faltaTabela: false };
  const { data, error } = await supabase.from('obras').select('id, titulo, autor, tipo').order('titulo');
  if (error) {
    if (semTabela(error.message)) return { lista: [], faltaTabela: true };
    throw new Error(error.message);
  }
  return { lista: (data || []).map((o) => ({ ...o, origem: 'banco' })), faltaTabela: false };
}

/** Cadastra (ou corrige) uma obra do catálogo compartilhado. Só administrador. */
export async function salvarObraBanco({ id, titulo, autor, tipo }) {
  if (!supabase) throw new Error('Para cadastrar no catálogo de todos é preciso estar logado na conta.');
  const linha = { titulo: titulo.trim(), autor: (autor || '').trim() || null, tipo: tipo || 'livro' };
  const q = id
    ? supabase.from('obras').update(linha).eq('id', id).select().single()
    : supabase.from('obras').insert(linha).select().single();
  const { data, error } = await q;
  if (error) {
    throw new Error(semTabela(error.message)
      ? 'O catálogo de livros ainda não existe no banco. Rode supabase/016_obras.sql no SQL Editor do Supabase.'
      : error.message);
  }
  return { ...data, origem: 'banco' };
}

/** Apaga uma obra do catálogo compartilhado. Só administrador. */
export async function excluirObraBanco(id) {
  if (!supabase) throw new Error('Sem conta não dá para mexer no catálogo de todos.');
  const { error } = await supabase.from('obras').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

const chave = (o) => `${(o.titulo || '').trim().toLowerCase()}|${(o.autor || '').trim().toLowerCase()}`;

/**
 * Junta as três fontes, sem repetir (o cadastro do administrador tem preferência
 * sobre a lista pronta, e as obras da pessoa vêm por último).
 */
export function juntarObras(doBanco = [], minhas = []) {
  const fora = new Set();
  const saida = [];
  const por = (o) => {
    const k = chave(o);
    if (!o.titulo || fora.has(k)) return;
    fora.add(k);
    saida.push(o);
  };
  doBanco.forEach(por);
  OBRAS_PADRAO.forEach((o) => por({ ...o, origem: 'padrao' }));
  minhas.forEach((o) => por({ ...o, origem: 'minha' }));
  return saida;
}

/** Acrescenta uma obra digitada pela pessoa à lista dela (prefs.obras). */
export function comMinhaObra(minhas = [], { titulo, autor, tipo }) {
  const nova = {
    id: `m-${Date.now().toString(36)}`,
    titulo: (titulo || '').trim(),
    autor: (autor || '').trim(),
    tipo: tipo || 'livro',
  };
  if (!nova.titulo) return minhas;
  const k = chave(nova);
  if (minhas.some((o) => chave(o) === k)) return minhas;
  return [...minhas, nova];
}
