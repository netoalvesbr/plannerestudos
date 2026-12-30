import { useEffect, useRef, useState } from 'react';
import CartaoQuestao from './CartaoQuestao.jsx';
import { POR_UID } from '../lib/dados.js';
import { fmtPct, porCampo, resumo } from '../lib/stats.js';
import { notaLiquida, quandoVolta } from '../lib/refazer.js';


export default function Questao({ sessao, respostas, responder, aoSair, aoConcluir, aoAnotar, notas, marcadores, aoMarcador, refazer, aoTentar }) {
  const { uids, titulo, modo } = sessao;
  const refazendo = modo === 'refazer';
  const [tentativas, setTentativas] = useState(sessao.tentativas || {}); // só desta sessão de refazer
  const [idx, setIdx] = useState(sessao.idx || 0);
  const [marcadas, setMarcadas] = useState({}); // simulado
  const [restante, setRestante] = useState(modo === 'simulado' ? (sessao.minutos || 50) * 60 : null);
  const inicio = useRef(Date.now());
  const q = POR_UID[uids[idx]];
  // refazendo: a tela começa sem resposta; a primeira resposta segue guardada em "respostas"
  const dadas = refazendo ? tentativas : respostas;
  const resp = dadas[q.uid];

  useEffect(() => {
    inicio.current = Date.now();
    window.scrollTo({ top: 0 });
  }, [idx]);

  useEffect(() => {
    if (modo !== 'simulado') return;
    const t = setInterval(() => setRestante((r) => r - 1), 1000);
    return () => clearInterval(t);
  }, [modo]);

  useEffect(() => {
    if (modo === 'simulado' && restante <= 0) concluir(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restante]);

  function tentar(letra, seg) {
    if (tentativas[q.uid]) return;
    const acertou = letra === (q.formato === 'discursiva' ? 'OK' : q.gabarito) ? 1 : 0;
    setTentativas((t) => ({ ...t, [q.uid]: [letra, acertou, Date.now(), seg || 0] }));
    aoTentar(q.uid, !!acertou);
  }

  function marcar(letra) {
    const seg = Math.round((Date.now() - inicio.current) / 1000);
    if (modo === 'simulado') {
      if (resp) return;
      setMarcadas((m) => {
        // tocar de novo na mesma alternativa desmarca: a questão volta a ficar em branco
        if (m[q.uid]?.[0] === letra) return Object.fromEntries(Object.entries(m).filter(([u]) => u !== q.uid));
        return { ...m, [q.uid]: [letra, seg + (m[q.uid]?.[1] || 0)] };
      });
      return;
    }
    if (resp) return;
    responder(q.uid, letra, seg);
  }

  function concluir(porTempo = false) {
    let jaRespondidas = 0;
    if (modo === 'simulado') {
      for (const u of uids) {
        if (respostas[u]) jaRespondidas++;
        else if (marcadas[u]) responder(u, marcadas[u][0], marcadas[u][1]);
      }
    }
    aoConcluir({ jaRespondidas, porTempo, ...(refazendo ? { tentativas } : {}) });
  }

  const acertosSessao = uids.filter((u) => dadas[u]?.[1]).length;
  const respondidasSessao = uids.filter((u) => dadas[u] || marcadas[u]).length;
  const mm = restante != null ? `${String(Math.max(0, Math.floor(restante / 60))).padStart(2, '0')}:${String(Math.max(0, restante % 60)).padStart(2, '0')}` : null;

  return (
    <div>
      <div className="q-topo">
        <button className="btn peq" onClick={aoSair}>Sair</button>
        <div style={{ flex: 1 }}>
          <div className="peq sub">{titulo}</div>
          <b>{idx + 1} de {uids.length}</b>
        </div>
        {modo === 'simulado' ? (
          <div aria-live="off" className={restante < 300 ? 'desce' : ''}>
            ⏱ <b>{mm}</b>
            <div className="peq sub">{respondidasSessao}/{uids.length} marcadas</div>
          </div>
        ) : (
          <div className="peq" style={{ textAlign: 'right' }}>
            ✓ <b>{acertosSessao}</b> acertos
            <div className="sub">{respondidasSessao}/{uids.length} resolvidas</div>
          </div>
        )}
        <span style={{ width: 52 }} aria-hidden="true" />
      </div>

      <CartaoQuestao
        key={q.uid}
        q={q}
        numero={idx + 1}
        resp={resp}
        respostas={respostas}
        modo={modo}
        marcadaSim={marcadas[q.uid]?.[0]}
        aoResponder={(letra, seg) => {
          const s = seg || Math.round((Date.now() - inicio.current) / 1000);
          if (refazendo) tentar(letra, s);
          else responder(q.uid, letra, s);
        }}
        avisoRefazer={refazendo && resp && quandoVolta(refazer?.[q.uid])}
        aoMarcarSim={(letra) => marcar(letra)}
        nota={notas?.[q.uid]}
        aoAnotar={(t) => aoAnotar(q.uid, t)}
        marcadores={marcadores?.[q.uid] || []}
        aoMarcador={(k) => aoMarcador?.(q.uid, k)}
      />

      {modo === 'simulado' && sessao.desconto && (
        <p className="sub peq">Uma errada desconta uma certa. Na dúvida, deixe em branco: toque de novo na alternativa marcada para desmarcar.</p>
      )}

      <div className="q-nav">
        <button className="btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Anterior</button>
        {idx < uids.length - 1 ? (
          <button className="btn pri" onClick={() => setIdx(idx + 1)}>Próxima →</button>
        ) : (
          <button className="btn pri" onClick={() => concluir()}>Concluir</button>
        )}
      </div>
      {idx < uids.length - 1 && (
        <div className="centro" style={{ marginTop: 10 }}>
          <button className="praticar" onClick={() => concluir()}>Concluir agora</button>
        </div>
      )}
    </div>
  );
}

export function Conclusao({ sessao, info, respostas: primeiras, aoRevisar, aoVoltar }) {
  const refazendo = sessao.modo === 'refazer';
  const respostas = refazendo ? info?.tentativas || {} : primeiras;
  const desconto = sessao.modo === 'simulado' && sessao.desconto;
  const fmtNota = (n) => (n < 0 ? `−${-n}` : String(n));
  const qs = sessao.uids.map((u) => POR_UID[u]);
  const t = resumo(qs, respostas);
  const linhas = porCampo(qs, respostas, 'materia');
  return (
    <div>
      <section className="card centro">
        <p className="sub">{sessao.titulo}</p>
        <h1>{desconto ? `Nota: ${fmtNota(notaLiquida(t.certas, t.erradas))} de ${sessao.uids.length}` : `${t.certas} de ${sessao.uids.length} certas`}</h1>
        {desconto && <p><b>{t.certas}</b> {t.certas === 1 ? 'certa' : 'certas'} − <b>{t.erradas}</b> {t.erradas === 1 ? 'errada' : 'erradas'}. Em branco vale zero.</p>}
        <p className="numero" style={{ color: t.certas / sessao.uids.length >= 0.75 ? 'var(--ok)' : 'var(--erro)' }}>{fmtPct(t.certas / sessao.uids.length)}</p>
        {t.resolvidas > 0 && t.resolvidas < sessao.uids.length && <p className="sub">{fmtPct(t.pct)} de acerto nas respondidas</p>}
        <p className="sub">
          {t.resolvidas} resolvidas · ✓ {t.certas} certas · ✗ {t.erradas} erradas
          {t.resolvidas < sessao.uids.length && ` · ${sessao.uids.length - t.resolvidas} em branco`}
        </p>
        {refazendo && <p className="sub">As que você acertou voltam mais tarde; as que errou voltam amanhã. O seu desempenho continua com a primeira resposta.</p>}
        {info?.porTempo && <p className="aviso">O tempo do simulado acabou.</p>}
        {info?.jaRespondidas > 0 && <p className="sub">{info.jaRespondidas} questões já tinham sido respondidas antes; valeu a primeira resposta.</p>}
      </section>
      <section className="card">
        <h2>Por disciplina</h2>
        <table>
          <thead><tr><th>Disciplina</th><th>Resolvidas</th><th>Certas</th><th>Erradas</th>{desconto && <th>Nota</th>}<th>%</th></tr></thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.chave}><td>{l.chave}</td><td>{l.resolvidas}</td><td className="ok">{l.certas}</td><td className="erro">{l.erradas}</td>{desconto && <td><b>{fmtNota(notaLiquida(l.certas, l.erradas))}</b></td>}<td>{fmtPct(l.pct)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h2>Gabarito da sessão</h2>
        <div className="linha">
          {qs.map((q, i) => {
            const r = respostas[q.uid];
            const sim = r ? (r[1] ? '✓' : '✗') : '–';
            return (
              <button
                key={q.uid}
                className="btn peq"
                style={{ color: r ? (r[1] ? 'var(--ok)' : 'var(--erro)') : 'var(--sub)' }}
                onClick={() => aoRevisar(i)}
                aria-label={`Questão ${i + 1}: ${r ? (r[1] ? 'certa' : 'errada') : 'em branco'}`}
              >
                {i + 1} {sim}
              </button>
            );
          })}
        </div>
      </section>
      <button className="btn pri" onClick={aoVoltar}>{sessao.voltar === 'revisao' ? 'Voltar à Revisão do dia' : 'Voltar às questões'}</button>
    </div>
  );
}
