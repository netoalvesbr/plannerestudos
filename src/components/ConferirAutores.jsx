// ✍️ Conferência dos nomes de autores ao fim da leitura.
//
// Por que existe: a leitura em voz alta erra nomes próprios com facilidade ("Uad Lamego
// Bulos" em vez de "Uadi Lammêgo Bulos"). Se o nome errado for guardado, a questão
// elaborada depois a partir dessa leitura cita o autor errado — e aí o estudo fica errado.
//
// Como funciona: os nomes que a plataforma reconheceu da lista interna já vêm consertados.
// Os que ela não conhece são procurados na Wikipédia em português (consulta aberta, sem
// custo e sem cadastro) e a tela pergunta se você quer trocar. Quem decide é sempre você.
import { useCallback, useEffect, useRef, useState } from 'react';
import { conferirAutor, linkBusca, TEXTO_CONFERENCIA } from '../lib/autoresWeb.js';

export default function ConferirAutores({ autores = [], aoTrocar, titulo = '✍️ Nomes de autores ouvidos na leitura' }) {
  const [res, setRes] = useState({});           // nome → { estado, dados }
  const [trocados, setTrocados] = useState([]);
  const jaBuscou = useRef(new Set());

  const buscar = useCallback(async (nome) => {
    if (jaBuscou.current.has(nome)) return;
    jaBuscou.current.add(nome);
    setRes((v) => ({ ...v, [nome]: { estado: 'buscando' } }));
    const dados = await conferirAutor(nome);
    setRes((v) => ({ ...v, [nome]: { estado: 'pronto', dados } }));
  }, []);

  // Os nomes que não estão na lista interna são conferidos sozinhos, um depois do outro.
  useEffect(() => {
    let vivo = true;
    (async () => {
      for (const a of autores.filter((x) => x.conferir)) {
        if (!vivo) return;
        await buscar(a.nome);
      }
    })();
    return () => { vivo = false; };
  }, [autores, buscar]);

  if (!autores.length) return null;

  const trocar = (de, para) => {
    aoTrocar?.(de, para);
    setTrocados((v) => [...v, `${de} → ${para}`]);
  };

  return (
    <div className="card" style={{ background: 'var(--pri-claro)' }}>
      <h4 style={{ margin: '0 0 4px' }}>{titulo}</h4>
      <p className="sub peq" style={{ marginTop: 0 }}>
        Os nomes aparecem em negrito no texto. Confira a grafia antes de guardar: uma questão
        feita depois com o nome errado leva o erro adiante.
      </p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {autores.map((a) => {
          const r = res[a.nome];
          const d = r?.estado === 'pronto' ? r.dados : null;
          return (
            <li key={a.nome} style={{ borderTop: '1px solid var(--borda)', padding: '8px 0' }}>
              <div className="linha entre" style={{ gap: 8, flexWrap: 'wrap' }}>
                <b>{a.nome}</b>
                <span className="sub peq">
                  {a.vezes > 1 ? `${a.vezes} vezes · ` : ''}
                  {a.corrigido ? `✎ corrigido (você leu "${a.comoLido}")` : a.conferir ? '⚠ não está na lista interna' : '✓ confere com a lista interna'}
                </span>
              </div>
              {r?.estado === 'buscando' && <p className="sub peq" style={{ margin: '4px 0 0' }}>Procurando na internet…</p>}
              {d?.achou && (
                <div style={{ marginTop: 4 }}>
                  <p className="sub peq" style={{ margin: 0 }}>
                    {d.igual ? '✓ ' : '→ '}
                    <b>{d.nome}</b>{d.ehAutor ? '' : ' (pode não ser quem você citou)'} — {d.resumo || 'sem resumo'}{' '}
                    <a href={d.link} target="_blank" rel="noopener noreferrer">ver na Wikipédia</a>
                  </p>
                  {!d.igual && (
                    <button type="button" className="btn peq pri" style={{ marginTop: 4 }} onClick={() => trocar(a.nome, d.nome)}>
                      Trocar para “{d.nome}”
                    </button>
                  )}
                </div>
              )}
              {d && !d.achou && (
                <p className="sub peq" style={{ margin: '4px 0 0' }}>
                  ✗ {TEXTO_CONFERENCIA[d.motivo] || 'Não deu para conferir agora.'}{' '}
                  <a href={linkBusca(a.nome)} target="_blank" rel="noopener noreferrer">procurar no Google</a>
                </p>
              )}
              {!r && (
                <button type="button" className="btn peq" style={{ marginTop: 4 }} onClick={() => buscar(a.nome)}>
                  🔎 Conferir na internet
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {trocados.length > 0 && (
        <p className="sub peq" role="status" style={{ marginBottom: 0 }}>✓ Trocado no texto: {trocados.join(' · ')}</p>
      )}
    </div>
  );
}
