// 🗂 Escolha do título e do capítulo do livro. Com sumário salvo, é uma lista; sem ele, a
// pessoa escreve.
import { capitulosDo } from '../lib/divisao.js';

export default function CampoCapitulo({ itens, titulo, capitulo, aoMudar }) {
  const caps = capitulosDo(itens);
  if (!caps.length) {
    return (
      <>
        <label className="campo">Título do livro
          <input type="text" value={titulo} onChange={(e) => aoMudar({ titulo: e.target.value, capitulo })} placeholder="Ex.: Título I" />
        </label>
        <label className="campo">Capítulo
          <input type="text" value={capitulo} onChange={(e) => aoMudar({ titulo, capitulo: e.target.value })} placeholder="Ex.: Capítulo VI – Hermenêutica" />
        </label>
      </>
    );
  }
  const atual = caps.findIndex((c) => c.capitulo === capitulo && c.titulo === titulo);
  const titulos = [...new Set(caps.map((c) => c.titulo))];
  const opcoes = (t) => caps.map((c, i) => (c.titulo === t ? <option key={i} value={i}>{c.capitulo}</option> : null));
  return (
    <label className="campo">Título e capítulo
      <select value={atual >= 0 ? atual : (capitulo ? 'outro' : '')}
        onChange={(e) => {
          const c = caps[e.target.value];
          aoMudar(c ? { titulo: c.titulo, capitulo: c.capitulo } : { titulo: '', capitulo: '' });
        }}>
        <option value="">Identificar pelo sumário</option>
        {atual < 0 && capitulo && <option value="outro">{[titulo, capitulo].filter(Boolean).join(' › ')}</option>}
        {titulos.map((t) => (t ? <optgroup key={t} label={t}>{opcoes(t)}</optgroup> : opcoes(t)))}
      </select>
    </label>
  );
}
