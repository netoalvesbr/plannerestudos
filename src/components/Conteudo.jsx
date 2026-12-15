import { useMemo, useState } from 'react';
import { getConcurso } from '../data/concursos.js';
import { disciplinasDo } from '../lib/dados.js';
import { chaveVert, sugerirVerticalizado } from './EditalVerticalizado.jsx';

// 📋 Conteúdo programático: navegar pelo que o edital de cada concurso pede,
// matéria por matéria, e marcar o que você já estudou/assistiu.
// É o MESMO progresso do edital verticalizado da ficha do concurso (nada em duplicado),
// mas aqui fica numa tela própria, sem passar pelo cronograma.

const hojeIso = () => new Date().toLocaleDateString('sv-SE');
const fmtDia = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : null);

export default function Conteudo({ ctx }) {
  const { prefs, setPrefs, concurso: ativo } = ctx;
  const seguindo = prefs.seguindo || [];
  const [cid, setCid] = useState((!ativo?.todos && ativo?.id) || seguindo[0] || null);
  const [busca, setBusca] = useState('');
  const [so, setSo] = useState('todos'); // todos | falta | feito
  const [abertas, setAbertas] = useState({});

  const concurso = getConcurso(cid) || null;
  const pc = (concurso && prefs.concursos?.[concurso.id]) || {};
  const nCargos = concurso?.cargos?.length || 0;
  const cargo = nCargos > 1 ? pc.cargo || 'ambos' : concurso?.cargos?.[0]?.id || 'ambos';
  const faseObj = concurso?.fases?.find((f) => f.id === pc.fase) || null;
  const fase = faseObj?.id || null;
  const area = faseObj?.areas?.length ? pc.area || null : null;
  const precisaArea = !!faseObj?.areas?.length && !area;

  const chave = concurso ? chaveVert(concurso.id, fase, area) : null;
  const vert = (chave && prefs.verticalizados?.[chave]) || null;

  // lista de matérias e tópicos: o edital verticalizado do usuário ou, se ele ainda
  // não montou um, o conteúdo programático cadastrado no concurso
  const disciplinas = useMemo(() => {
    if (!concurso) return [];
    if (vert) return vert.disciplinas || [];
    try {
      return disciplinasDo(concurso.id, cargo, fase, area).map((d) => ({ nome: d.nome, bloco: d.bloco, topicos: d.topicos || [] }));
    } catch {
      return [];
    }
  }, [concurso, vert, cargo, fase, area]);

  const feitos = vert?.feitos || {};
  const totalTopicos = disciplinas.reduce((s, d) => s + (d.topicos?.length || 0), 0);
  const okTopicos = disciplinas.reduce((s, d) => s + (d.topicos || []).filter((_, i) => feitos[`${d.nome}#${i}`]).length, 0);
  const pct = totalTopicos ? Math.round((okTopicos / totalTopicos) * 100) : 0;

  // grava no edital verticalizado; se ainda não existe, monta um a partir do edital
  const salvarFeitos = (novos) => {
    const base = vert || { origem: 'sugerido', disciplinas: sugerirVerticalizado(concurso, cargo, fase, area) };
    setPrefs({ verticalizados: { ...(prefs.verticalizados || {}), [chave]: { ...base, feitos: novos } } });
  };
  const marcar = (k) => {
    const n = { ...feitos };
    if (n[k]) delete n[k];
    else n[k] = hojeIso(); // guarda o dia em que você marcou
    salvarFeitos(n);
  };
  const marcarMateria = (d, valor) => {
    const n = { ...feitos };
    (d.topicos || []).forEach((_, i) => {
      const k = `${d.nome}#${i}`;
      if (valor) n[k] = n[k] || hojeIso();
      else delete n[k];
    });
    salvarFeitos(n);
  };

  const termo = busca.trim().toLowerCase();
  const visiveis = disciplinas
    .map((d) => {
      const topicos = (d.topicos || []).map((t, i) => ({ t, i, feito: feitos[`${d.nome}#${i}`] }));
      const filtrados = topicos.filter(
        (x) =>
          (so === 'todos' || (so === 'feito' ? !!x.feito : !x.feito)) &&
          (!termo || String(x.t).toLowerCase().includes(termo) || d.nome.toLowerCase().includes(termo)),
      );
      return { ...d, topicos, filtrados };
    })
    .filter((d) => d.filtrados.length || (!termo && so === 'todos'));

  if (!seguindo.length || !concurso) {
    return (
      <div>
        <h1>📋 Conteúdo programático</h1>
        <p className="aviso">Acompanhe um concurso em 🏆 Concursos para ver o conteúdo programático dele aqui.</p>
      </div>
    );
  }

  return (
    <div>
      <h1>📋 Conteúdo programático</h1>
      <p className="sub">Tudo o que o edital pede, matéria por matéria. Marque o que você já estudou ou assistiu — isto é independente do cronograma e vale também para o edital verticalizado da ficha do concurso.</p>

      <section className="card">
        <div className="linha">
          <label className="campo" style={{ margin: 0 }}>Concurso
            <select value={cid} onChange={(e) => { setCid(e.target.value); setAbertas({}); }}>
              {seguindo.map((id) => <option key={id} value={id}>{getConcurso(id)?.sigla || id}</option>)}
            </select>
          </label>
          {concurso.fases?.length > 0 && (
            <label className="campo" style={{ margin: 0 }}>Fase
              <select value={fase || ''} onChange={(e) => setPrefs({ concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, fase: e.target.value, area: null } } })}>
                <option value="">Escolha…</option>
                {concurso.fases.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </label>
          )}
          {!!faseObj?.areas?.length && (
            <label className="campo" style={{ margin: 0 }}>Área
              <select value={area || ''} onChange={(e) => setPrefs({ concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, area: e.target.value } } })}>
                <option value="">Escolha…</option>
                {faseObj.areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </label>
          )}
          {nCargos > 1 && (
            <label className="campo" style={{ margin: 0 }}>Cargo
              <select value={cargo} onChange={(e) => setPrefs({ concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, cargo: e.target.value } } })}>
                {concurso.cargos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                <option value="ambos">Todos os cargos</option>
              </select>
            </label>
          )}
        </div>
        <p className="peq sub" style={{ marginBottom: 0 }}>
          {concurso.nome}{concurso.edital ? ` · ${concurso.edital}` : ''}{vert ? ' · pelo seu edital verticalizado' : ' · pelo conteúdo cadastrado no concurso'}
        </p>
      </section>

      {precisaArea ? (
        <p className="aviso">Escolha a sua área acima para ver o conteúdo programático.</p>
      ) : !totalTopicos ? (
        <p className="aviso">Este concurso ainda não tem o conteúdo programático detalhado. Monte o edital verticalizado na ficha do concurso (🏆 Concursos) — importando o PDF, baixando de outro usuário ou pela sugestão automática — e ele aparece aqui.</p>
      ) : (
        <>
          <section className="card">
            <div className="linha" style={{ justifyContent: 'space-between' }}>
              <b>Progresso: {okTopicos} de {totalTopicos} tópicos ({pct}%)</b>
              <span className="peq sub">{totalTopicos - okTopicos} a estudar</span>
            </div>
            <div className="barra" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
            <div className="linha">
              <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="🔎 Procurar matéria ou tópico…" aria-label="Procurar no conteúdo programático" style={{ flex: 1, minWidth: 180 }} />
              <div className="abas" role="tablist" aria-label="Filtrar tópicos">
                {[['todos', 'Todos'], ['falta', 'A estudar'], ['feito', 'Já estudei']].map(([k, rot]) => (
                  <button key={k} role="tab" aria-selected={so === k} onClick={() => setSo(k)}>{rot}</button>
                ))}
              </div>
            </div>
            <div className="linha" style={{ marginTop: 4 }}>
              <button className="btn peq" onClick={() => setAbertas(Object.fromEntries(disciplinas.map((d) => [d.nome, true])))}>Abrir todas</button>
              <button className="btn peq" onClick={() => setAbertas({})}>Fechar todas</button>
            </div>
          </section>

          {!visiveis.length && <p className="sub">Nenhum tópico com esse filtro.</p>}

          {visiveis.map((d) => {
            const feitosD = d.topicos.filter((x) => x.feito).length;
            const tudo = feitosD === d.topicos.length && d.topicos.length > 0;
            const pctD = d.topicos.length ? Math.round((feitosD / d.topicos.length) * 100) : 0;
            const aberta = !!abertas[d.nome] || !!termo || so !== 'todos';
            return (
              <section key={d.nome} className="card">
                <div className="linha" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <button
                    className="btn peq"
                    aria-expanded={aberta}
                    onClick={() => setAbertas((a) => ({ ...a, [d.nome]: !aberta }))}
                    style={{ flex: 1, textAlign: 'left' }}
                  >
                    {aberta ? '▾' : '▸'} <b>{d.nome}</b>{' '}
                    <span className="peq sub">· {feitosD}/{d.topicos.length} {tudo ? '✓ concluída' : `(${pctD}%)`}</span>
                    {d.bloco && <span className="peq sub"> · {d.bloco}</span>}
                  </button>
                  <button className="btn peq" onClick={() => marcarMateria(d, !tudo)} title={tudo ? 'Desmarcar a matéria toda' : 'Marcar a matéria toda como estudada'}>
                    {tudo ? '↩ Desmarcar tudo' : '✓ Marcar tudo'}
                  </button>
                </div>
                <div className="barra" aria-hidden="true"><i style={{ width: `${pctD}%` }} /></div>
                {aberta && (
                  <ul style={{ listStyle: 'none', paddingLeft: 2, margin: 0 }}>
                    {d.filtrados.map((x) => (
                      <li key={x.i} style={{ margin: '2px 0', padding: '4px 0', borderTop: '1px solid var(--borda)' }}>
                        <label className="linha" style={{ gap: 8, alignItems: 'flex-start', flexWrap: 'nowrap', margin: 0 }}>
                          <input type="checkbox" checked={!!x.feito} onChange={() => marcar(`${d.nome}#${x.i}`)} style={{ marginTop: 4 }} />
                          <span style={{ textDecoration: x.feito ? 'line-through' : 'none' }}>
                            {x.t}
                            {x.feito && <span className="peq sub"> · ✓ {fmtDia(x.feito) ? `estudado em ${fmtDia(x.feito)}` : 'estudado'}</span>}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
