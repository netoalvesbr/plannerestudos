import { Fragment, useEffect, useRef, useState } from 'react';
import { depoisDoTreino, montarTreino } from '../lib/treinoLei.js';
import { hojeIso, somarDiasIso } from '../lib/refazer.js';
import { fmtData } from '../lib/stats.js';

// ✍️ Treino de lei seca: o artigo aparece com lacunas e o aluno toca na opção certa.
// Abre em tela cheia: no celular, o topo e os botões flutuantes cobririam as opções.
// fila: artigos a treinar, na ordem. As lacunas mudam a cada vez que o artigo volta.

const quando = (reg) => {
  if (reg.fim) return 'Você acertou nas três revisões. Este artigo saiu da lista.';
  return reg.prox === somarDiasIso(hojeIso(), 1) ? 'Este artigo volta amanhã na Revisão do dia.' : `Este artigo volta em ${fmtData(reg.prox)} na Revisão do dia.`;
};

export default function TreinoLei({ ctx, lei, fila, voltar }) {
  const [pos, setPos] = useState(0);
  const [feitos, setFeitos] = useState([]); // [{ art, certas, total }]
  const tela = useRef(null);
  useEffect(() => {
    if (!tela.current.open) tela.current.showModal();
    tela.current.scrollTop = 0;
  }, [pos]);
  const treino = ctx.prefs.treinoLei || {};
  const art = fila[pos];

  const guardar = (certas, total) => {
    const reg = depoisDoTreino(treino[lei.id]?.[art.id], certas === total);
    ctx.setPrefs({ treinoLei: { ...treino, [lei.id]: { ...(treino[lei.id] || {}), [art.id]: reg } } });
    setFeitos((v) => [...v, { art, certas, total }]);
    return reg;
  };

  return (
    <dialog ref={tela} className="treino-tela" aria-label={`Treino de lei seca: ${lei.nome}`} onCancel={(e) => { e.preventDefault(); voltar(); }}>
      <div className="linha entre" style={{ alignItems: 'center' }}>
        <button className="btn peq" onClick={voltar}>← Sair do treino</button>
        {art && <span className="peq sub">Artigo {pos + 1} de {fila.length}</span>}
      </div>
      <h2 style={{ marginBottom: 2 }}>✍️ Treino – {lei.curto || lei.nome.split(' – ')[0]}</h2>
      {art
        ? <ArtigoComLacunas key={`${art.id}/${pos}`} lei={lei} art={art} reg={treino[lei.id]?.[art.id]} guardar={guardar} ultimo={pos + 1 === fila.length} proximo={() => setPos(pos + 1)} />
        : <Fim feitos={feitos} voltar={voltar} />}
    </dialog>
  );
}

function ArtigoComLacunas({ lei, art, reg, guardar, ultimo, proximo }) {
  // montado uma vez só: salvar o resultado não pode trocar as lacunas da tela
  const [treino] = useState(() => montarTreino(lei.id, art, (reg?.ok || 0) + (reg?.err || 0)));
  const [marcadas, setMarcadas] = useState({});
  const [atual, setAtual] = useState(0);
  const [resultado, setResultado] = useState(null);
  const refs = useRef([]);
  const refResultado = useRef(null);
  const { lacunas, linhas } = treino;
  const total = lacunas.length;
  const respondidas = Object.keys(marcadas).length;

  // artigo longo: já abre mostrando a primeira lacuna
  useEffect(() => { refs.current[0]?.scrollIntoView({ block: 'center' }); }, []);
  useEffect(() => { if (resultado) refResultado.current?.focus(); }, [resultado]);

  const escolher = (o) => {
    const n = { ...marcadas, [atual]: o };
    setMarcadas(n);
    // vai para a próxima lacuna vazia, se houver
    const vazia = [...Array(total).keys()].map((i) => (atual + 1 + i) % total).find((i) => n[i] === undefined);
    if (vazia === undefined) return;
    setAtual(vazia);
    refs.current[vazia]?.scrollIntoView({ block: 'center' });
  };
  const conferir = () => {
    const certas = lacunas.filter((l, i) => marcadas[i] === l.certa).length;
    setResultado({ certas, reg: guardar(certas, total) });
  };

  const lacuna = (i) => {
    const l = lacunas[i];
    const m = marcadas[i];
    if (resultado) {
      return m === l.certa
        ? <span className="lacuna certa">✓ {l.certa}</span>
        : <span className="lacuna errada">✗ <s>{m}</s> → <b>{l.certa}</b></span>;
    }
    return (
      <button type="button" ref={(e) => { refs.current[i] = e; }} className="lacuna" aria-current={i === atual} onClick={() => setAtual(i)} aria-label={`Lacuna ${i + 1}: ${m || 'vazia'}`}>
        <small>{i + 1}</small> {m || '______'}
      </button>
    );
  };

  return (
    <>
      <p className="sub peq" style={{ marginTop: 0 }}>Complete com as palavras exatas da lei. Toque em uma lacuna para mudar a resposta.</p>
      <section className="card texto-lei treino-lei">
        {art.rubrica && <p className="rubrica-lei">{art.rubrica}</p>}
        {linhas.map((l, i) => (
          <p key={i} className={l.rubrica ? 'rubrica-lei' : 'linha-lei'}>
            {i === 0 && <b className="rot-art">{art.rotulo} </b>}
            {l.partes.map((p, k) => <Fragment key={k}>{typeof p === 'number' ? lacuna(p) : p}</Fragment>)}
          </p>
        ))}
      </section>
      {!resultado ? (
        <div className="opcoes-lacuna">
          <div role="group" aria-label={`Opções da lacuna ${atual + 1}`}>
            <p className="peq sub" style={{ margin: '0 0 6px' }}>Lacuna {atual + 1} de {total} · {lacunas[atual].tipo}</p>
            <div className="chips">
              {lacunas[atual].opcoes.map((o) => (
                <button key={o} type="button" className="chip" aria-pressed={marcadas[atual] === o} onClick={() => escolher(o)}>{marcadas[atual] === o ? '● ' : ''}{o}</button>
              ))}
            </div>
          </div>
          <button className="btn pri" disabled={respondidas < total} onClick={conferir}>{respondidas < total ? `Faltam ${total - respondidas}` : 'Conferir'}</button>
        </div>
      ) : (
        <div>
          <p ref={refResultado} tabIndex={-1} role="status" className={`veredito ${resultado.certas === total ? 'ok' : 'erro'}`}>
            {resultado.certas === total ? `✓ Você acertou ${total === 1 ? 'a lacuna' : `as ${total} lacunas`}.` : `✗ Você acertou ${resultado.certas} de ${total}.`}
          </p>
          <p className="sub peq">{quando(resultado.reg)}</p>
          <button className="btn pri" onClick={proximo}>{ultimo ? 'Ver o resultado' : 'Próximo artigo →'}</button>
        </div>
      )}
    </>
  );
}

function Fim({ feitos, voltar }) {
  const soma = (k) => feitos.reduce((s, f) => s + f[k], 0);
  return (
    <section className="card">
      <h3 style={{ marginTop: 0 }}>Treino concluído</h3>
      <p>Você acertou <b>{soma('certas')} de {soma('total')}</b> lacunas em {feitos.length} {feitos.length === 1 ? 'artigo' : 'artigos'}.</p>
      <ul className="lista-limpa">
        {feitos.map((f) => <li key={f.art.id}>{f.certas === f.total ? '✓' : '✗'} {f.art.rotulo}: {f.certas} de {f.total}</li>)}
      </ul>
      <p className="peq sub">Artigo com erro volta amanhã. Acertou tudo, volta em 7 e depois em 30 dias.</p>
      <button className="btn pri" onClick={voltar}>Voltar para a lei</button>
    </section>
  );
}
