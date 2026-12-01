// Editor do texto lido em voz alta: corrigir palavras, tirar repetições e organizar em
// parágrafos. Usado na revisão antes de guardar e nas leituras já guardadas.
import { useState } from 'react';
import { corrigirRepeticoes, lerTopico, organizarParagrafos, paragrafosDe, textoDoTopico } from '../lib/textoLeitura.js';

/** O texto lido, em parágrafos e justificado. */
export function TextoLido({ texto, vazio = 'Sem texto.' }) {
  const pars = paragrafosDe(texto);
  if (!pars.length) return <p className="sub">{vazio}</p>;
  return (
    <div className="texto-lido" lang="pt-BR">
      {pars.map((p, i) => {
        const t = lerTopico(p);
        return t ? <h4 key={i} className="topico-lido">{textoDoTopico(t)}</h4> : <p key={i}>{p}</p>;
      })}
    </div>
  );
}

export default function EditorTexto({ valor, aoMudar, aoSalvar, aoCancelar, salvando = false }) {
  const [anteriores, setAnteriores] = useState([]);
  const [aviso, setAviso] = useState(null);
  const [verComo, setVerComo] = useState(false);

  const trocar = (novo, msg) => {
    if (novo === valor) {
      setAviso({ texto: msg.semMudanca });
      return;
    }
    setAnteriores((v) => [...v.slice(-19), valor]);
    aoMudar(novo);
    setAviso({ texto: msg.feito, lista: msg.lista });
  };

  const organizar = () => trocar(organizarParagrafos(valor), {
    feito: `✓ Texto organizado em ${paragrafosDe(organizarParagrafos(valor)).length} parágrafos.`,
    semMudanca: 'O texto já está organizado em parágrafos.',
  });

  const tirarRepeticoes = () => {
    const r = corrigirRepeticoes(valor);
    trocar(r.texto, {
      feito: `✓ ${r.correcoes.length} repetiç${r.correcoes.length === 1 ? 'ão corrigida' : 'ões corrigidas'}.`,
      lista: r.correcoes,
      semMudanca: 'Não achei palavras repetidas em seguida.',
    });
  };

  const desfazer = () => {
    if (!anteriores.length) return;
    aoMudar(anteriores[anteriores.length - 1]);
    setAnteriores((v) => v.slice(0, -1));
    setAviso({ texto: '↩ Desfeito.' });
  };

  return (
    <div className="editor-texto">
      <div className="linha" style={{ gap: 6, marginBottom: 6 }}>
        <button type="button" className="btn peq" onClick={organizar}>¶ Organizar em parágrafos</button>
        <button type="button" className="btn peq" onClick={tirarRepeticoes}>🔁 Tirar palavras repetidas</button>
        <button type="button" className="btn peq" onClick={desfazer} disabled={!anteriores.length}>↩ Desfazer</button>
        <button type="button" className="btn peq" onClick={() => setVerComo(!verComo)} aria-pressed={verComo}>
          {verComo ? '✏️ Voltar a editar' : '👁 Ver como vai ficar'}
        </button>
      </div>
      {verComo
        ? <div className="card" style={{ marginBottom: 0 }}><TextoLido texto={valor} /></div>
        : (
          <>
            <textarea rows={14} value={valor} onChange={(e) => aoMudar(e.target.value)} className="texto-editavel"
              aria-label="Texto lido (pode editar)" />
            <p className="sub peq" style={{ margin: '4px 0 0' }}>
              Clique no texto e corrija o que quiser. Para separar parágrafos, deixe uma linha em branco entre eles. Quando você lê "tópico 7.1, poder constituinte", ele vira título em negrito; para marcar outro título, comece a linha com #.
            </p>
          </>
        )}
      {aviso && (
        <div className="aviso" role="status" style={{ marginTop: 8, background: 'var(--ok-bg)', color: 'var(--ok)' }}>
          {aviso.texto}
          {aviso.lista?.length > 0 && (
            <details style={{ marginTop: 4 }}>
              <summary>Ver o que mudou</summary>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{aviso.lista.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </details>
          )}
        </div>
      )}
      {(aoSalvar || aoCancelar) && (
        <div className="linha" style={{ marginTop: 8 }}>
          {aoSalvar && <button type="button" className="btn pri" onClick={aoSalvar} disabled={salvando}>{salvando ? 'Salvando…' : '💾 Salvar o texto'}</button>}
          {aoCancelar && <button type="button" className="btn" onClick={aoCancelar} disabled={salvando}>Cancelar</button>}
        </div>
      )}
    </div>
  );
}
