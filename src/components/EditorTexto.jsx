// Editor do texto lido em voz alta: corrigir palavras, tirar repetições e organizar em
// parágrafos. Usado na revisão antes de guardar e nas leituras já guardadas.
import { useState } from 'react';
import { corrigirRepeticoes, lerTopico, organizarParagrafos, paragrafosDe, textoDoTopico } from '../lib/textoLeitura.js';
import { arrumarDitado, pedacosDoTexto, semMarcas } from '../lib/ditado.js';

/**
 * Uma linha do texto lido. Os nomes de autores vêm marcados com ** no texto guardado e
 * aparecem aqui em negrito — a marcação não é mostrada para a pessoa.
 */
export function Linha({ texto }) {
  return pedacosDoTexto(texto).map((p, i) => (
    p.negrito ? <strong key={i} className="autor-lido">{p.texto}</strong> : <span key={i}>{p.texto}</span>
  ));
}

/** O texto lido, em parágrafos e justificado. Com tópicos, cada um abre e fecha num clique. */
export function TextoLido({ texto, vazio = 'Sem texto.', topicosAbertos = false }) {
  const pars = paragrafosDe(texto);
  // separa em seções: o que vem antes do primeiro tópico e um bloco por tópico
  const inicio = [];
  const secoes = [];
  for (const p of pars) {
    const t = lerTopico(p);
    // `resto` é o texto que a pessoa leu na mesma frase do título, depois dele
    if (t) secoes.push({ titulo: textoDoTopico(t), pars: t.resto ? [t.resto] : [] });
    else if (secoes.length) secoes[secoes.length - 1].pars.push(p);
    else inicio.push(p);
  }
  const [abertos, setAbertos] = useState(() => new Set(topicosAbertos ? secoes.map((_, i) => i) : []));
  if (!pars.length) return <p className="sub">{vazio}</p>;

  const alternar = (i) => setAbertos((v) => {
    const n = new Set(v);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    return n;
  });
  const todosAbertos = secoes.length > 0 && secoes.every((_, i) => abertos.has(i));
  const palavras = (lista) => semMarcas(lista.join(' ')).split(/\s+/).filter(Boolean).length;

  return (
    <div className="texto-lido" lang="pt-BR">
      {inicio.map((p, i) => <p key={`i${i}`}><Linha texto={p} /></p>)}
      {secoes.length > 1 && (
        <div className="linha entre" style={{ margin: '0 0 6px' }}>
          <span className="sub peq">{secoes.length} tópicos · clique num tópico para ver o que foi lido nele</span>
          <button type="button" className="btn peq" onClick={() => setAbertos(todosAbertos ? new Set() : new Set(secoes.map((_, i) => i)))}>
            {todosAbertos ? '▴ Fechar todos' : '▾ Abrir todos'}
          </button>
        </div>
      )}
      {secoes.map((sec, i) => {
        const aberto = abertos.has(i);
        const id = `topico-${i}-${sec.titulo.length}`;
        return (
          <section key={i} className={`secao-topico${aberto ? ' aberta' : ''}`}>
            <h4 className="topico-lido" style={{ margin: 0 }}>
              <button type="button" className="topico-botao" onClick={() => alternar(i)} aria-expanded={aberto} aria-controls={id}>
                <span aria-hidden="true" className="topico-seta">{aberto ? '▾' : '▸'}</span>
                <span style={{ flex: 1 }}><Linha texto={sec.titulo} /></span>
                <span className="topico-info">{sec.pars.length ? `${palavras(sec.pars)} palavras` : 'sem texto'} · {aberto ? 'fechar' : 'abrir'}</span>
              </button>
            </h4>
            {aberto && (
              <div id={id} className="topico-conteudo">
                {sec.pars.length ? sec.pars.map((p, j) => <p key={j}><Linha texto={p} /></p>) : <p className="sub peq">Nada foi lido depois deste tópico.</p>}
              </div>
            )}
          </section>
        );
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

  const arrumar = () => {
    const r = arrumarDitado(valor);
    const quantos = r.correcoes.length;
    trocar(r.texto, {
      feito: `✓ ${quantos} ajuste${quantos === 1 ? '' : 's'} na transcrição`
        + (r.autores.length ? ` · ${r.autores.length} nome${r.autores.length === 1 ? '' : 's'} de autor em negrito` : '')
        + '.',
      lista: r.correcoes,
      semMudanca: 'Não achei pontuação ditada, inciso em número nem nome de autor para arrumar.',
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
        <button type="button" className="btn peq" onClick={arrumar} title="Vírgula, dois pontos, parêntese, inciso em romano, artigo com º e nome de autor em negrito">🎙️ Arrumar o ditado</button>
        <button type="button" className="btn peq" onClick={desfazer} disabled={!anteriores.length}>↩ Desfazer</button>
        <button type="button" className="btn peq" onClick={() => setVerComo(!verComo)} aria-pressed={verComo}>
          {verComo ? '✏️ Voltar a editar' : '👁 Ver como vai ficar'}
        </button>
      </div>
      {verComo
        ? <div className="card" style={{ marginBottom: 0 }}><TextoLido texto={valor} topicosAbertos /></div>
        : (
          <>
            <textarea rows={14} value={valor} onChange={(e) => aoMudar(e.target.value)} className="texto-editavel"
              aria-label="Texto lido (pode editar)" />
            <p className="sub peq" style={{ margin: '4px 0 0' }}>
              Clique no texto e corrija o que quiser. Para separar parágrafos, deixe uma linha em branco entre eles.
              Quando você lê "tópico 7.1, poder constituinte", ele vira título em negrito; para marcar outro título, comece a linha com #.
              O que está entre ** aparece em negrito (é assim que ficam os nomes de autores).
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
