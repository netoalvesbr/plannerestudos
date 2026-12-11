// 👑 Admin → 📚 Livros e materiais: cadastro do catálogo que aparece na
// tela de leitura em voz alta para todos os usuários.
import { useEffect, useState } from 'react';
import {
  OBRAS_PADRAO, TIPOS_OBRA, excluirObraBanco, obrasDoBanco, salvarObraBanco,
} from '../lib/obras.js';

const VAZIO = { id: null, titulo: '', autor: '', tipo: 'livro' };

export default function ObrasAdmin() {
  const [lista, setLista] = useState([]);
  const [faltaTabela, setFalta] = useState(false);
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const carregar = () => {
    obrasDoBanco()
      .then(({ lista: l, faltaTabela: f }) => { setLista(l); setFalta(f); })
      .catch((e) => setAviso({ ok: false, texto: e.message }));
  };
  useEffect(carregar, []);

  const salvar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) {
      setAviso({ ok: false, texto: 'Escreva o título do livro ou do material.' });
      return;
    }
    setSalvando(true);
    setAviso(null);
    try {
      const linha = await salvarObraBanco(form);
      setLista((v) => [...v.filter((o) => o.id !== linha.id), linha].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')));
      setForm(VAZIO);
      setFalta(false);
      setAviso({ ok: true, texto: `✓ "${linha.titulo}" está no catálogo de todos.` });
    } catch (err) {
      setAviso({ ok: false, texto: err.message });
    }
    setSalvando(false);
  };

  const apagar = async (o) => {
    if (!window.confirm(`Tirar "${o.titulo}" do catálogo? As leituras já guardadas não mudam.`)) return;
    try {
      await excluirObraBanco(o.id);
      setLista((v) => v.filter((x) => x.id !== o.id));
      setAviso({ ok: true, texto: '✓ Tirado do catálogo.' });
    } catch (err) {
      setAviso({ ok: false, texto: err.message });
    }
  };

  return (
    <section>
      <h2>📚 Livros e materiais ({lista.length})</h2>
      <p className="sub peq">
        O que você cadastra aqui aparece na lista da tela 🎙️ Leitura em voz alta para
        todos os usuários. A plataforma já traz {OBRAS_PADRAO.length} materiais prontos
        (Constituição, códigos, leis mais pedidas) — não precisa cadastrar de novo.
      </p>

      {faltaTabela && (
        <p className="aviso" role="alert">
          ✗ O catálogo ainda não existe no banco. Rode <b>supabase/016_obras.sql</b> no
          SQL Editor do Supabase. Até isso, a lista pronta e os livros que cada pessoa
          digita continuam funcionando.
        </p>
      )}

      <form className="card" onSubmit={salvar}>
        <div className="filtros">
          <label className="campo">Título *
            <input
              type="text"
              value={form.titulo}
              onChange={(e) => setForm((v) => ({ ...v, titulo: e.target.value }))}
              placeholder="Ex.: Manual de Direito Constitucional"
            />
          </label>
          <label className="campo">Autor
            <input
              type="text"
              value={form.autor}
              onChange={(e) => setForm((v) => ({ ...v, autor: e.target.value }))}
              placeholder="Ex.: Eduardo dos Santos"
            />
          </label>
          <label className="campo">Tipo
            <select value={form.tipo} onChange={(e) => setForm((v) => ({ ...v, tipo: e.target.value }))}>
              {Object.entries(TIPOS_OBRA).map(([k, t]) => (
                <option key={k} value={k}>{t.icone} {t.rotulo}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="linha">
          <button className="btn pri" type="submit" disabled={salvando}>
            {salvando ? 'Salvando…' : form.id ? '💾 Salvar correção' : '➕ Cadastrar no catálogo'}
          </button>
          {form.id && <button className="btn" type="button" onClick={() => setForm(VAZIO)}>Cancelar</button>}
        </div>
      </form>

      {aviso && (
        <p
          className="aviso"
          role="status"
          style={{ background: aviso.ok ? 'var(--ok-bg)' : 'var(--erro-bg)', color: aviso.ok ? 'var(--ok)' : 'var(--erro)' }}
        >
          {aviso.ok ? aviso.texto : `✗ ${aviso.texto}`}
        </p>
      )}

      {!lista.length && !faltaTabela && <p className="sub">Nenhum material cadastrado por você ainda.</p>}
      {lista.map((o) => (
        <div className="card" key={o.id}>
          <div className="linha entre">
            <b>{(TIPOS_OBRA[o.tipo] || TIPOS_OBRA.outro).icone} {o.titulo}</b>
            <span className="peq sub">{(TIPOS_OBRA[o.tipo] || TIPOS_OBRA.outro).rotulo}</span>
          </div>
          <p className="sub peq" style={{ margin: '2px 0 8px' }}>{o.autor || 'sem autor informado'}</p>
          <div className="linha">
            <button className="btn peq" type="button" onClick={() => setForm({ id: o.id, titulo: o.titulo, autor: o.autor || '', tipo: o.tipo })}>✏️ Corrigir</button>
            <button className="btn peq perigo" type="button" onClick={() => apagar(o)}>Tirar do catálogo</button>
          </div>
        </div>
      ))}
    </section>
  );
}
