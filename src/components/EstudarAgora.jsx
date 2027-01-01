import { useEffect, useMemo, useState } from 'react';
import { questoesDo } from '../lib/dados.js';
import { chaveSessao, diaDaConclusao } from '../lib/cronograma.js';
import { sessoesDoCronograma } from '../lib/cronogramaSalvo.js';
import { cronogramaArquivado } from '../lib/meusConcursos.js';
import { aulasDaSessao, proximoBloco, questoesDaSessao, resumoDaAula } from '../lib/estudarAgora.js';
import { hojeIso } from '../lib/refazer.js';
import { listarEstudos } from '../lib/remoto.js';
import { fmtData } from '../lib/stats.js';
import { AULAS_BASE } from '../data/estudos/index.js';
import { abrirAula, Gerar, Leitor, Texto } from './PdfInterativo.jsx';

// ▶ Estudar agora: aula → resumo → questões → concluir (que agenda as revisões), numa tela só
const ETAPAS = [['aula', 'Aula'], ['resumo', 'Resumo'], ['questoes', 'Questões'], ['concluir', 'Concluir']];
const soSessao = ({ data, ini, fim, idx, disciplina, tema, itens, tipo }) => ({ data, ini, fim, idx, disciplina, tema, itens, tipo });
export const telaEstudar = (k, s) => ({ nome: 'estudar-agora', k, s: soSessao(s) });

// Cartão da tela inicial: o próximo bloco a estudar
export function CartaoEstudar({ cronos, abrir }) {
  const hoje = hojeIso();
  const ops = cronos.map((cr) => ({ cr, s: proximoBloco(cr.sessoes, cr.feitos, hoje) })).filter((x) => x.s);
  // com mais de um cronograma, vem primeiro o que tem bloco para hoje
  const x = ops.find((o) => o.s.data === hoje) || ops.find((o) => o.s.data < hoje) || ops[0];
  if (!x) return null;
  const quando = x.s.data === hoje ? `Hoje${x.s.ini ? `, ${x.s.ini}` : ''}` : x.s.data < hoje ? `Atrasado, era para ${fmtData(x.s.data)}` : `Próximo bloco, ${fmtData(x.s.data)}`;
  return (
    <section className="card estudar-ja">
      <div className="linha entre" style={{ alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div className="peq sub">{quando} · {x.cr.titulo}</div>
          <h2 style={{ margin: '2px 0' }}>{x.s.disciplina}</h2>
          <div className="peq">{x.s.tema}</div>
        </div>
        <button className="btn pri" onClick={() => abrir(x.cr.k, x.s)}>▶ Estudar agora</button>
      </div>
    </section>
  );
}

export default function EstudarAgora({ ctx, tela, irPara, voltar }) {
  const { prefs, setPrefs, respostas, bancoVersao, usuario, abrirSessao, abrirAvulsas } = ctx;
  const { k, s } = tela;
  const etapa = tela.etapa || 'aula';
  const ir = (e, mais = {}) => { irPara({ ...tela, etapa: e, ...mais }); window.scrollTo({ top: 0 }); };
  const [remotos, setRemotos] = useState(null);
  const [erro, setErro] = useState('');
  const [aula, setAula] = useState(null);
  const [criar, setCriar] = useState(false);

  const reg = prefs.cronogramas?.[k];
  const cr = useMemo(() => {
    try { return reg && !cronogramaArquivado(prefs, k, reg) ? sessoesDoCronograma(k, reg, prefs) : null; } catch { return null; }
  }, [reg, bancoVersao]); // eslint-disable-line react-hooks/exhaustive-deps

  const recarregar = () => listarEstudos().then(setRemotos).catch((e) => { setRemotos([]); setErro(e.message); });
  useEffect(() => { recarregar(); }, []);
  const aulas = useMemo(() => (remotos ? aulasDaSessao([...AULAS_BASE, ...remotos], s) : []), [remotos, s]);
  const idAula = tela.aula || aulas[0]?.id;
  useEffect(() => {
    const e = aulas.find((x) => x.id === idAula);
    if (!e) { setAula(null); return undefined; }
    let vale = true;
    abrirAula(e).then((x) => vale && setAula(x)).catch((x) => vale && setErro(x.message));
    return () => { vale = false; };
  }, [aulas, idAula]);

  const banco = useMemo(() => {
    const itens = k.startsWith('mix|') ? reg?.mix || [] : [(([cid, fase, area]) => ({ cid, fase, area, cargo: reg?.cfg?.cargos?.length ? reg.cfg.cargos : prefs.concursos?.[cid]?.cargo }))(k.split('|'))];
    const vistas = new Map();
    for (const it of itens) {
      try { for (const q of questoesDo(it.cid, it.cargo || 'ambos', it.fase || null, { area: it.area || null })) vistas.set(q.uid, q); } catch { /* concurso que não existe mais */ }
    }
    return [...vistas.values()];
  }, [k, reg, bancoVersao]); // eslint-disable-line react-hooks/exhaustive-deps
  const { uids, doTema } = useMemo(() => questoesDaSessao(banco, respostas, s), [banco, respostas, s]);

  if (!cr) return <div className="card"><p>Este cronograma não está mais disponível.</p><button className="btn pri" onClick={voltar}>Voltar</button></div>;

  const chave = chaveSessao(s);
  const feito = cr.feitos[chave];
  const progresso = prefs.pdfs || {};
  const resumos = resumoDaAula(aula?.conteudo);
  const feitasAgora = (tela.uids || []).filter((u) => respostas[u]);
  const certas = feitasAgora.filter((u) => respostas[u][1]).length;
  // as mesmas datas que o cronograma vai mostrar (respeita a data da prova de cada concurso)
  const dia = diaDaConclusao(feito) || hojeIso();
  const datas = s.tipo !== 'estudo' ? [] : [...new Set((sessoesDoCronograma(k, { ...reg, feitos: { ...(reg.feitos || {}), [chave]: dia } }, prefs)?.revisoes || [])
    .filter((r) => r.deConclusao && r.origem === dia && r.disciplina === s.disciplina && r.tema === s.tema)
    .map((r) => r.data))];
  const gravar = (valor) => {
    const feitos = { ...(reg.feitos || {}) };
    if (valor) feitos[chave] = valor;
    else delete feitos[chave];
    setPrefs({ cronogramas: { ...prefs.cronogramas, [k]: { ...reg, feitos } } });
  };
  const praticar = () => abrirSessao({ titulo: `Estudar agora · ${s.disciplina}`, uids, idx: 0, modo: 'estudo', voltar: { ...tela, etapa: 'questoes', uids: [...new Set([...(tela.uids || []), ...uids])] } });
  const pronta = { aula: !!progresso[aula?.id]?.concluido, resumo: false, questoes: feitasAgora.length > 0, concluir: !!feito };
  const tema = s.itens?.[0] || s.tema;

  if (criar) return <Gerar alvo={{ materia: s.disciplina, topico: tema }} concurso={null} rotuloVoltar="Estudar agora" voltar={() => setCriar(false)} aoSalvar={(e) => { setCriar(false); recarregar(); ir('aula', { aula: e.id }); }} />;

  return (
    <div className="estudar-foco">
      <button className="btn peq" onClick={voltar}>← Voltar</button>
      <h1 style={{ margin: '10px 0 2px', paddingRight: 48 }}>{s.disciplina}</h1>
      <p className="sub" style={{ marginTop: 0 }}>{s.tema}</p>
      <ol className="passos" aria-label="Etapas do estudo">
        {ETAPAS.map(([id, rot], i) => (
          <li key={id}><button aria-current={etapa === id ? 'step' : undefined} onClick={() => ir(id)}>{pronta[id] ? '✓' : `${i + 1}.`} {rot}</button></li>
        ))}
      </ol>
      {erro && <p className="aviso peq">⚠️ {erro}</p>}

      {etapa === 'aula' && (
        <>
          {remotos === null && <p className="sub">Procurando a aula deste tema…</p>}
          {remotos !== null && !aulas.length && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Ainda não há aula deste tema</h2>
              <p>Estude pelo seu livro, vídeo ou PDF e volte aqui para resolver as questões e agendar as revisões.</p>
              <button className="btn" onClick={() => setCriar(true)}>✨ Criar a aula com o Claude</button>
            </section>
          )}
          {aulas.length > 1 && (
            <label className="campo">Aula
              <select value={idAula} onChange={(e) => ir('aula', { aula: e.target.value })}>
                {aulas.map((a) => <option key={a.id} value={a.id}>{a.topico}</option>)}
              </select>
            </label>
          )}
          {aula && (
            <Leitor
              key={aula.id}
              embutido
              estudo={aula}
              usuario={usuario}
              progresso={progresso[aula.id] || {}}
              salvarProgresso={(p) => setPrefs({ pdfs: { ...progresso, [aula.id]: { ...(progresso[aula.id] || {}), ...p, visto: new Date().toISOString() } } })}
            />
          )}
          <div className="q-nav"><span /><button className="btn pri" onClick={() => ir(resumos.length ? 'resumo' : 'questoes')}>{resumos.length ? 'Ir para o resumo →' : 'Ir para as questões →'}</button></div>
        </>
      )}

      {etapa === 'resumo' && (
        <>
          <section className="card">
            <h2 style={{ marginTop: 0 }}>📝 Resumo</h2>
            {resumos.length ? resumos.map((r, i) => <Texto key={i} linhas={r.split('\n')} />) : <p className="sub" style={{ marginBottom: 0 }}>Este tema ainda não tem resumo. Siga para as questões.</p>}
          </section>
          <div className="q-nav"><button className="btn" onClick={() => ir('aula')}>← Aula</button><button className="btn pri" onClick={() => ir('questoes')}>Ir para as questões →</button></div>
        </>
      )}

      {etapa === 'questoes' && (
        <>
          <section className="card">
            <h2 style={{ marginTop: 0 }}>✎ Questões</h2>
            {feitasAgora.length > 0 && <p><b>✓ Você resolveu {feitasAgora.length} {feitasAgora.length === 1 ? 'questão' : 'questões'} e acertou {certas}.</b>{feitasAgora.length > certas ? ' As que você errou voltam na Revisão do dia.' : ''}</p>}
            {uids.length ? (
              <>
                <p>{doTema === uids.length ? `${uids.length} ${uids.length === 1 ? 'questão nova' : 'questões novas'} deste tema.` : doTema ? `${uids.length} questões novas: ${doTema} deste tema e o restante de outros temas da matéria.` : `Não encontrei questões novas só deste tema. Separei ${uids.length} da mesma matéria.`}</p>
                <button className={`btn${feitasAgora.length ? '' : ' pri'}`} onClick={praticar}>{feitasAgora.length ? 'Resolver mais' : 'Começar as questões'}</button>
              </>
            ) : (
              <>
                <p>Não há questões novas desta matéria para resolver.</p>
                <button className="btn" onClick={() => abrirAvulsas({ materia: s.disciplina })}>Ver todas da matéria</button>
              </>
            )}
          </section>
          <div className="q-nav"><button className="btn" onClick={() => ir(resumos.length ? 'resumo' : 'aula')}>← Voltar</button><button className="btn pri" onClick={() => ir('concluir')}>Ir para concluir →</button></div>
        </>
      )}

      {etapa === 'concluir' && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>{feito ? '✓ Tema concluído' : 'Terminou este tema?'}</h2>
          {datas.length > 0 && (
            <>
              <p>{feito ? 'As revisões estão marcadas para:' : 'Ao concluir, as revisões ficam marcadas para:'}</p>
              <ul className="lista-limpa">{datas.map((d) => <li key={d}>🔁 {fmtData(d)}</li>)}</ul>
              <p className="peq sub">Elas aparecem na Revisão do dia. A contagem parte do dia em que você conclui.</p>
            </>
          )}
          {!datas.length && <p className="sub">{s.tipo === 'estudo' ? 'Não há revisões a marcar antes da prova.' : 'Este bloco já é de revisão, então não marca novas datas.'}</p>}
          <div className="linha">
            {feito
              ? <><button className="btn pri" onClick={voltar}>{tela.voltar === 'cronograma' ? 'Voltar ao cronograma' : 'Voltar ao início'}</button><button className="btn" onClick={() => gravar(null)}>Desfazer</button></>
              : <button className="btn pri" onClick={() => gravar(hojeIso())}>{datas.length ? '✓ Concluir e agendar revisões' : '✓ Concluir'}</button>}
          </div>
        </section>
      )}
    </div>
  );
}
