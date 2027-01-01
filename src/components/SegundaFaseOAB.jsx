import { useEffect, useMemo, useState } from 'react';
import { registrarTentativaOAB } from '../lib/oab2.js';
import { buscarTreinosOAB } from '../lib/treinosOAB.js';
import { fontesDe } from '../lib/fontesOAB.js';
import { SoNoCompleto } from './Planos.jsx';
import { TREINOS_OAB_GRATIS } from '../data/planos.js';
import { baixarWord, documentoABNT, imprimirPDF } from '../lib/abnt.js';

// ⚖️ 2ª fase OAB (Direito Constitucional): 70 treinos do caderno, montados etapa por etapa.
// Peça: escolher a peça, depois endereçamento, qualificação e cada tópico entre 3 opções.
// Questões: Sim/Não e depois a fundamentação entre 3 opções.
// Quem erra vê ✗ em vermelho e tenta de novo; a nota conta só a 1ª tentativa.
// O andamento fica em prefs.oab2 (vai para a conta); cada tentativa vai para a tabela oab2_tentativas.

const PECAS = [
  'Ação Direta de Inconstitucionalidade (ADI)', 'Ação Declaratória de Constitucionalidade (ADC)', 'Ação Direta de Inconstitucionalidade por Omissão (ADO)',
  'Arguição de Descumprimento de Preceito Fundamental (ADPF)', 'Mandado de Injunção individual', 'Mandado de Injunção coletivo',
  'Mandado de Segurança individual', 'Mandado de Segurança coletivo', 'Habeas Data', 'Ação Civil Pública', 'Ação Popular',
  'Reclamação Constitucional', 'Recurso Extraordinário', 'Recurso Ordinário Constitucional',
];
const PERM = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0]];
const LT = 'ABC';
const num = (n) => String(n).padStart(2, '0');
const virg = (x) => x.toFixed(2).replace('.', ',');
const valor = (t) => { const m = t.match(/\(Valor:\s*([\d,]+)\)/); return m ? parseFloat(m[1].replace(',', '.')) : 0; };
const itensDe = (Q) => Q.enun.filter((t) => /^[A-D]\)/.test(t)).map((t) => ({ l: t[0], t, v: valor(t) }));
const tiraSimNao = (a) => a.map((t, i) => (i ? t : t.replace(/^(Sim|Não)[.,:]?\s+/, '').replace(/^./, (c) => c.toUpperCase())));
const simNaoDe = (Q, l) => ((Q.resp[l] || [''])[0].match(/^(Sim|Não)\b/) || [])[1] || null;

function opcoesTopico(n, i, P) {
  const o = [{ p: P.ok, ok: true }, ...P.bad.map((p, j) => ({ p, ok: false, w: (P.why || [])[j] }))];
  return PERM[(n * 31 + i * 17) % 6].filter((k) => k < o.length).map((k) => o[k]);
}
function opcoesItem(n, qi, l, Q) {
  const O = (Q.op || {})[l] || { bad: [], why: [] };
  const o = [{ p: tiraSimNao(Q.resp[l] || []), ok: true }, ...O.bad.map((p, j) => ({ p: tiraSimNao(p), ok: false, w: O.why[j] }))];
  return PERM[(n * 13 + qi * 7 + l.charCodeAt(0)) % 6].filter((k) => k < o.length).map((k) => o[k]);
}
const topicos = (T) => T.steps.map((P, i) => [P, i]).filter(([P]) => P.q);
const acertouAlguma = (lista, ops) => (lista || []).some((j) => ops[j]?.ok);

// nota estimada: só a 1ª tentativa conta
function notaDe(T, s = {}) {
  const tp = topicos(T);
  let certos = 0;
  tp.forEach(([P, i]) => { const a = s.st?.[i]; if (a?.length && opcoesTopico(T.n, i, P)[a[0]]?.ok) certos++; });
  const peca = s.pk?.length && s.pk[0] === T.peca ? (5 * certos) / tp.length : 0;
  let q = 0;
  T.qs.forEach((Q, qi) => itensDe(Q).forEach((it) => {
    const r = s.q?.[qi]?.[it.l];
    if (!r?.f?.length) return;
    const sn = simNaoDe(Q, it.l);
    const snOk = !sn || r.sn?.[0] === sn;
    const fOk = opcoesItem(T.n, qi, it.l, Q)[r.f[0]]?.ok;
    q += snOk && fOk ? it.v : snOk || fOk ? it.v / 2 : 0;
  }));
  return { peca, q, total: peca + q };
}

// desempenho: só entra o treino que a pessoa salvou. Cada salvamento guarda uma cópia das respostas
// ({ id, n, em, s: { pk, st, q } }), então recomeçar o treino não apaga o que já foi salvo.
const respostasDe = (s = {}) => ({ pk: s.pk || [], st: s.st || {}, q: s.q || {} });
const temResposta = (s = {}) => !!(s.pk?.length || Object.keys(s.st || {}).length || Object.keys(s.q || {}).length);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// quem já usava antes desta opção existir: tudo o que estava respondido continua contando
function salvosDe(E) {
  if (Array.isArray(E.salvos)) return E.salvos;
  return Object.entries(E.t || {}).filter(([, s]) => temResposta(s)).map(([n, s]) => ({ id: 'a' + n, n: +n, em: s.fim || null, s: respostasDe(s) }));
}
const dataBR = (ts) => (ts ? new Date(ts).toLocaleDateString('pt-BR') : '');

function Trocas({ ops }) {
  const L = ops.map((o, j) => (o.ok ? null : o.w ? `Opção ${LT[j]}: trocou “${o.w.map((x) => x[0]).join('” e “')}” por “${o.w.map((x) => x[1]).join('” e “')}”.` : `Opção ${LT[j]}: texto de outro caso.`)).filter(Boolean);
  return L.length ? <ul className="oab-trocas">{L.map((t) => <li key={t}>{t}</li>)}</ul> : null;
}
// origem: deixa claro se o caso veio de prova da FGV ou foi elaborado pelo Claude
function Origem({ texto }) {
  const inedita = /elaborada para este caderno/i.test(texto || '');
  return (
    <p className="etiqueta">
      {inedita
        ? <><b>✍️ Origem: elaborada pelo Claude</b> (caso inédito no padrão FGV, não é questão de prova anterior). Em caso de dúvida, confira na legislação.</>
        : <><b>📄 Origem: prova da FGV.</b> {texto}</>}
    </p>
  );
}
// depois de responder: links para conferir cada dispositivo citado na fonte oficial
function Fontes({ p }) {
  const f = fontesDe(p);
  if (!f.length) return null;
  return (
    <p className="oab-fontes"><b>Conferir na fonte oficial:</b>{' '}
      {f.map(([rot, url], k) => <span key={url}>{k ? ' · ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{rot}</a></span>)}
    </p>
  );
}
const Paras = ({ p }) => p.map((t, k) => <p key={k}>{t}</p>);

function Opcoes({ ops, tentadas, aoEscolher, rotulo }) {
  const fim = acertouAlguma(tentadas, ops);
  return (
    <div className="alts" role="group" aria-label={rotulo}>
      {ops.map((o, j) => {
        const tentou = (tentadas || []).includes(j);
        const cls = tentou ? (o.ok ? 'certa' : 'errada') : fim && o.ok ? 'certa' : '';
        return (
          <button key={j} className={'alt ' + cls} disabled={fim || tentou} onClick={() => aoEscolher(j)}>
            <span className="letra">{LT[j]}</span>
            <span className="oab-txt">
              {tentou && <b>{o.ok ? '✓ Correta. ' : '✗ Errada. '}</b>}
              <Paras p={o.p} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

// "Lei nº 9.868/1999, Art. 8º + CRFB/88, Art. 103, § 3º"
const refs = (r) => r.map(([n, a, d]) => `${n}, Art. ${a}${d ? ', ' + d : ''}`).join(' + ');

// o que a lei de cada peça permite pedir (public/dados/oab2-pedidos.json, gerado por ferramentas/oab2_artigos_grifos.py)
function PedidosVerde({ T, cat }) {
  const lista = cat?.[T.peca] || [];
  const usa = new Set(T.pedUsa || []);
  return (
    <>
      <h3>🟩 Pedidos — grife de verde</h3>
      <p className="sub">Tudo o que a lei permite pedir em <b>{T.peca}</b>, com o artigo de cada pedido. Grife esses artigos de <b>verde</b> no Vade Mecum: na prova, ao abrir a lei, o verde mostra o que pode entrar nos pedidos. <b>✓ neste caso</b> marca o que este treino pediu.</p>
      {!cat && <p className="aviso">Não foi possível carregar a lista de pedidos. Recarregue a página.</p>}
      <ul className="oab-ped">
        {lista.map((it, k) => (
          <li key={k}>
            {it.t === 'atencao' && <b>⚠️ Atenção: </b>}
            {it.t === 'invalido' && <b>⛔ Não grifar — </b>}
            {it.r.length > 0 && (it.t === 'invalido' ? <s>{refs(it.r)}</s> : <mark className="oab-verde">{refs(it.r)}</mark>)}{it.r.length > 0 && ' — '}
            {it.p}
            {usa.has(k) && <b className="oab-fb ok" style={{ display: 'inline' }}> ✓ neste caso</b>}
          </li>
        ))}
      </ul>
      {T.pedExtra?.length > 0 && (
        <>
          <p className="sub">Também citados nos pedidos deste caso:</p>
          <ul className="oab-ped">{T.pedExtra.map((t) => <li key={t}><mark className="oab-verde">{t}</mark></li>)}</ul>
        </>
      )}
    </>
  );
}

export default function SegundaFaseOAB({ ctx }) {
  const [D, setD] = useState(null);
  const [cat, setCat] = useState(null);
  const [erro, setErro] = useState(null);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vivo = true;
    setErro(null);
    buscarTreinosOAB().then((j) => vivo && setD(j)).catch((e) => vivo && setErro(e.message));
    fetch('/dados/oab2-pedidos.json').then((r) => r.json()).then((j) => vivo && setCat(j)).catch(() => {});
    return () => { vivo = false; };
  }, [ctx.acesso.completo, vez]); // assinou com a tela aberta: busca de novo, agora com todos

  const E = ctx.prefs.oab2 || {};
  const cur = E.cur || 1;
  const aba = E.aba || 'peca';
  const T = D?.[cur - 1];
  const s = E.t?.[cur] || {};
  // na primeira ação depois desta opção existir, fixa a lista do que já contava no desempenho
  const salvar = (parcial, estado = null) => ctx.setPrefs({ oab2: { ...E, ...(Array.isArray(E.salvos) ? {} : { salvos: salvosDe(E) }), ...(estado || {}), ...parcial } });
  const salvarT = (novo, extra = {}) => salvar({ t: { ...(E.t || {}), [cur]: { ...s, ...novo } }, ...extra });
  const topo = () => document.querySelector('main')?.scrollIntoView({ behavior: 'smooth' });
  const ir = (n, a = 'peca') => { salvar({ cur: n, aba: a }); topo(); };
  const desc = (o) => (o.ok ? 'correta' : o.w ? 'trocou ' + o.w.map((x) => `${x[0]} → ${x[1]}`).join('; ') : 'texto de outro caso');
  const log = (etapa, escolha, acertou, tentativa) => registrarTentativaOAB({ treino: cur, peca: T.peca, etapa, escolha: String(escolha).slice(0, 300), acertou, tentativa });

  const feito = (n) => !!E.t?.[n]?.fim;
  // plano gratuito: os primeiros treinos; o que a pessoa já tinha começado continua aberto
  const aberto = (n) => !D?.[n - 1]?.trancado && (ctx.acesso.completo || n <= TREINOS_OAB_GRATIS || temResposta(E.t?.[n]));
  const salvos = salvosDe(E);
  const idAtual = s.sid || 'a' + cur;
  const copia = salvos.find((x) => x.id === idAtual && x.n === cur);
  const salvoEmDia = !!copia && igual(copia.s, respostasDe(s));
  const salvarNoDesempenho = () => {
    const id = s.sid || (copia ? idAtual : 't' + Date.now());
    salvarT({ sid: id }, { salvos: [...salvos.filter((x) => x.id !== id), { id, n: cur, em: Date.now(), s: respostasDe(s) }] });
  };
  const tirarDoDesempenho = () => salvar({ salvos: salvos.filter((x) => x.id !== idAtual) });
  function BotaoSalvar() {
    if (!temResposta(s)) return null;
    if (salvoEmDia) {
      return (
        <p className="oab-fb ok" role="status">
          ✓ Salvo no seu desempenho{copia.em ? ` em ${dataBR(copia.em)}` : ''}.{' '}
          <button className="btn peq" onClick={tirarDoDesempenho}>Tirar do desempenho</button>
        </p>
      );
    }
    return (
      <div>
        <button className="btn pri" onClick={salvarNoDesempenho}>💾 {copia ? 'Atualizar no meu desempenho' : 'Salvar no meu desempenho'}</button>
        <p className="sub">{copia ? 'Você respondeu mais coisas depois de salvar. Atualize para elas contarem.' : s.fim ? 'Sem salvar, este treino não conta no seu desempenho.' : 'Você pode salvar agora o que já respondeu ou esperar concluir o treino.'}</p>
      </div>
    );
  }
  const resumo = useMemo(() => {
    if (!D) return null;
    const feitos = D.filter((x) => E.t?.[x.n]?.fim);
    const media = feitos.length ? feitos.reduce((a, x) => a + notaDe(x, E.t[x.n]).total, 0) / feitos.length : null;
    return { feitos: feitos.length, media };
  }, [D, E.t]);

  if (erro) return <div className="aviso" role="alert"><p>{erro}</p><button className="btn peq" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>;
  if (!D) return <p className="centro">Carregando os 70 treinos…</p>;

  const proximo = () => D.find((x) => x.n > cur && !feito(x.n)) || D.find((x) => !feito(x.n) && x.n !== cur) || null;
  function FimTreino() {
    const r = notaDe(T, s);
    const prox = proximo();
    return (
      <div className="card" role="status">
        <h3 style={{ marginTop: 0 }}>✓ Treino nº {num(cur)} concluído</h3>
        <p>Nota estimada: <b>{virg(r.total)}</b> (peça {virg(r.peca)} + questões {virg(r.q)}).</p>
        <BotaoSalvar />
        <p className="sub">O que você quer fazer agora?</p>
        <div className="linha">
          {prox && <button className="btn pri" onClick={() => ir(prox.n)}>Ir para o próximo treino (nº {num(prox.n)})</button>}
          <button className="btn" onClick={() => { salvar({ aba: 'nota' }); topo(); }}>Ver a nota e exportar</button>
          <button className="btn" onClick={() => { salvar({ aba: 'peca' }); topo(); }}>Revisar este treino</button>
        </div>
      </div>
    );
  }

  // ---------- peça ----------
  function telaPeca() {
    const pk = s.pk || [];
    const pecaOk = pk.includes(T.peca);
    const blocos = [];
    let k = 2;
    let parou = !pecaOk;
    if (pecaOk) {
      for (const [i, P] of T.steps.entries()) {
        if (parou) break;
        if (!P.q) { blocos.push(<div key={i} className="card"><h3>{P.t}</h3><div className="oab-txt"><Paras p={P.ok} /></div></div>); continue; }
        const ops = opcoesTopico(T.n, i, P);
        const tent = s.st?.[i] || [];
        const ok = acertouAlguma(tent, ops);
        const ordem = k;
        k += 1;
        blocos.push(
          <div key={i} className="card">
            <h3>{ordem}. {P.t}</h3>
            <p className="sub">{P.q}</p>
            <Opcoes ops={ops} tentadas={tent} rotulo={P.t} aoEscolher={(j) => {
              log('topico:' + P.t, desc(ops[j]), ops[j].ok, tent.length + 1);
              salvarT({ st: { ...(s.st || {}), [i]: [...tent, j] } });
            }} />
            {tent.length > 0 && !ok && <p className="oab-fb erro" role="status">✗ Não é essa. Leia de novo e escolha outra.</p>}
            {ok && <p className="oab-fb ok" role="status">✓ Correto{tent.length > 1 ? ` na ${tent.length}ª tentativa` : ''}. Transcreva este trecho.</p>}
            {ok && <Trocas ops={ops} />}
            {ok && <Fontes p={P.ok} />}
          </div>,
        );
        if (!ok) parou = true;
      }
    }
    return (
      <>
        <Origem texto={T.origem} />
        <div className="card oab-txt"><Paras p={T.enun} /></div>
        <div className="card">
          <h3>1. Qual é a peça cabível?</h3>
          {!pecaOk && (
            <div className="alts" role="group" aria-label="Peça cabível">
              {PECAS.map((p) => {
                const errou = pk.includes(p);
                return (
                  <button key={p} className={'alt ' + (errou ? 'errada' : '')} disabled={errou} onClick={() => {
                    log('peca', p, p === T.peca, pk.length + 1);
                    salvarT({ pk: [...pk, p] });
                  }}>
                    <span className="oab-txt">{errou ? '✗ ' : ''}{p}</span>
                  </button>
                );
              })}
            </div>
          )}
          {pk.length > 0 && !pecaOk && <p className="oab-fb erro" role="status">✗ Não é essa. Na prova, peça inadequada zera a nota da peça. Tente outra.</p>}
          {pecaOk && <p className="oab-fb ok" role="status">✓ {T.peca}{pk.length > 1 ? ` — acertou na ${pk.length}ª tentativa (na prova, a peça errada teria zerado).` : '.'}</p>}
        </div>
        {blocos}
        {pecaOk && !parou && (
          <div className="card">
            {/^PROVAS ANTERIORES/.test(T.esp[0]) && <p className="etiqueta"><b>Relação com provas da FGV:</b> {T.esp[0].replace(/^PROVAS ANTERIORES:\s*/, '')}</p>}
            <h3>Fechamento</h3>
            <div className="oab-txt"><p>Termos em que,</p><p>Pede deferimento.</p><p>Local ..., Data ...</p><p>Advogado ...</p><p>OAB ...</p></div>
            <p className="sub">Não assine nem crie dados: qualquer coisa além de “Advogado ...” e “OAB ...” zera a prova.</p>
            <div className="linha">
              <button className="btn pri" onClick={() => { salvarT({ pfim: true }, { aba: 'q0' }); topo(); }}>{s.pfim ? '✓ Peça concluída — ir para as questões' : 'Concluir a peça e ir para as questões'}</button>
              <button className="btn" onClick={() => salvarT({ esp: !s.esp })}>{s.esp ? 'Esconder espelho completo' : 'Ver espelho completo'}</button>
            </div>
            <p className="sub" style={{ marginTop: 12 }}>Exportar a peça no padrão ABNT:</p>
            <BotoesExportar T={T} completo={false} cat={cat} />
            {s.esp && <div className="oab-txt oab-esp"><h3>Espelho — {T.peca}</h3><Paras p={T.esp} /></div>}
          </div>
        )}
      </>
    );
  }

  // ---------- questões ----------
  function telaQuestao(qi) {
    const Q = T.qs[qi];
    const R = s.q?.[qi] || {};
    const its = itensDe(Q);
    const cab = Q.enun.filter((t) => !/^[A-D]\)/.test(t) && !/^Obs\./.test(t));
    const salvarItem = (l, r) => salvarT({ q: { ...(s.q || {}), [qi]: { ...R, [l]: r } } });
    const out = [];
    let parou = false;
    for (const it of its) {
      if (parou) break;
      const r = R[it.l] || {};
      const sn = simNaoDe(Q, it.l);
      const snFeito = !sn || (r.sn || []).includes(sn);
      const ops = opcoesItem(T.n, qi, it.l, Q);
      const fFeito = acertouAlguma(r.f, ops);
      out.push(
        <div key={it.l} className="card">
          <p><b>{it.t}</b></p>
          {sn && (
            <>
              <div className="linha" role="group" aria-label={'Sim ou Não, item ' + it.l}>
                {['Sim', 'Não'].map((x) => {
                  const tentou = (r.sn || []).includes(x);
                  return (
                    <button key={x} className={'btn ' + (tentou ? (x === sn ? 'oab-sim-ok' : 'oab-sim-erro') : '')} disabled={snFeito || tentou} onClick={() => {
                      log(`q${qi + 1}${it.l}:simnao`, x, x === sn, (r.sn || []).length + 1);
                      salvarItem(it.l, { ...r, sn: [...(r.sn || []), x] });
                    }}>{tentou ? (x === sn ? '✓ ' : '✗ ') : ''}{x}</button>
                  );
                })}
              </div>
              {!snFeito && r.sn?.length > 0 && <p className="oab-fb erro" role="status">✗ Não. Releia o enunciado e tente de novo.</p>}
            </>
          )}
          {snFeito && (
            <>
              <p className="sub">{sn ? `✓ ${sn}. ` : ''}Qual fundamentação está correta?</p>
              <Opcoes ops={ops} tentadas={r.f} rotulo={'Fundamentação do item ' + it.l} aoEscolher={(j) => {
                log(`q${qi + 1}${it.l}:fund`, desc(ops[j]), ops[j].ok, (r.f || []).length + 1);
                salvarItem(it.l, { ...r, f: [...(r.f || []), j] });
              }} />
              {r.f?.length > 0 && !fFeito && <p className="oab-fb erro" role="status">✗ Não é essa. Compare os detalhes e escolha outra.</p>}
              {fFeito && <p className="oab-fb ok" role="status">✓ Item {it.l} concluído.</p>}
              {fFeito && <Trocas ops={ops} />}
              {fFeito && <Fontes p={Q.resp[it.l] || []} />}
            </>
          )}
        </div>,
      );
      if (!(snFeito && fFeito)) parou = true;
    }
    return (
      <>
        <Origem texto={Q.origem} />
        <div className="card oab-txt"><Paras p={cab} /></div>
        {out}
        {!parou && Q.resp._ && <p className="etiqueta"><b>Relação com provas da FGV:</b> {Q.resp._.join(' ').replace(/^PROVAS ANTERIORES:\s*/, '')}</p>}
        {!parou && qi === 3 && s.fim && <FimTreino />}
        {!parou && (
          <div className="linha">
            {qi < 3
              ? <button className="btn pri" onClick={() => { salvar({ aba: 'q' + (qi + 1) }); topo(); }}>Questão {qi + 1} concluída — ir para a Questão {qi + 2}</button>
              : !s.fim && <button className="btn pri" onClick={() => salvarT({ fim: Date.now() })}>Concluir o treino</button>}
          </div>
        )}
      </>
    );
  }

  function telaNota() {
    const r = notaDe(T, s);
    return (
      <div className="card">
        <div className="grade">
          <div><b className="oab-num">{virg(r.peca)}</b><p className="sub">peça (de 5,00)</p></div>
          <div><b className="oab-num">{virg(r.q)}</b><p className="sub">questões (de 5,00)</p></div>
          <div><b className="oab-num">{virg(r.total)}</b><p className="sub">total — aprova com 6,00</p></div>
        </div>
        <p className="sub">Conta só a 1ª tentativa. Peça errada na 1ª tentativa zera a peça. Nas questões, Sim/Não e fundamentação certos valem o item inteiro; só um dos dois vale metade.</p>
        <div style={{ marginTop: 12 }}><BotaoSalvar /></div>
        <p className="sub" style={{ marginTop: 12 }}>Exportar o treino completo (enunciado, peça, questões com padrão de resposta e artigos) no padrão ABNT:</p>
        {s.pfim ? <BotoesExportar T={T} completo cat={cat} /> : <p className="aviso">Conclua a peça primeiro: o arquivo traz o espelho e revelaria qual é a peça.</p>}
        <div className="linha" style={{ marginTop: 12 }}>
          {s.fim && proximo() && <button className="btn pri" onClick={() => ir(proximo().n)}>Ir para o próximo treino (nº {num(proximo().n)})</button>}
          <button className="btn perigo peq" onClick={() => { const t = { ...(E.t || {}) }; delete t[cur]; salvar({ t, salvos: salvos.map((x) => (x.id === idAtual ? { ...x, id: 'h' + Date.now() } : x)), aba: 'peca' }); }}>Recomeçar este treino</button>
        </div>
        <p className="sub">Recomeçar apaga as respostas deste treino, mas não apaga o que você já salvou no desempenho.</p>
      </div>
    );
  }

  const abas = [['peca', 'Peça', !!s.pfim], ...T.qs.map((Q, i) => ['q' + i, 'Questão ' + (i + 1), itensDe(Q).every((it) => acertouAlguma(s.q?.[i]?.[it.l]?.f, opcoesItem(T.n, i, it.l, Q)))]), ['nota', 'Nota', false], ['anexo', 'Vade Mecum', false], ['desempenho', 'Meu desempenho', false]];

  return (
    <div className="oab2">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>⚖️ 2ª fase OAB — Direito Constitucional</h2>
        <p className="sub">70 treinos. Descubra a peça, monte-a tópico por tópico e responda às questões. Errou? Fica vermelho e você tenta de novo.</p>
        <p><b>{resumo.feitos}</b> de 70 treinos concluídos{resumo.media != null && <> · média estimada <b>{virg(resumo.media)}</b></>}</p>
        <details open={!E.t || !Object.keys(E.t).length}>
          <summary className="btn peq">Escolher outro treino</summary>
        <div className="oab-grade" role="group" aria-label="Escolher treino" style={{ marginTop: 8 }}>
          {D.map((x) => (
            <button key={x.n} className={(feito(x.n) ? 'feito ' : E.t?.[x.n] ? 'meio ' : '') + (x.n === cur ? 'atual' : '')} aria-current={x.n === cur} aria-label={`Treino ${x.n}${feito(x.n) ? ', concluído' : ''}${aberto(x.n) ? '' : ', só no plano completo'}`} onClick={() => ir(x.n)}>
              {feito(x.n) ? '✓' : num(x.n)}{aberto(x.n) ? '' : ' 🔒'}
            </button>
          ))}
        </div>
        </details>
      </div>
      <h2>Treino nº {num(cur)}{feito(cur) && <span className="sub"> · ✓ concluído</span>}</h2>
      {!aberto(cur) && <SoNoCompleto ctx={ctx} motivo="oab2"><p><button className="btn" onClick={() => ir(1)}>Ir para o treino nº 01</button></p></SoNoCompleto>}
      {aberto(cur) && <>
      <div className="abas oab-abas" role="tablist" aria-label="Partes do treino">
        {abas.map(([k, rot, ok]) => <button key={k} role="tab" aria-selected={aba === k} onClick={() => salvar({ aba: k })}>{rot}{ok ? ' ✓' : ''}</button>)}
      </div>
      {aba === 'peca' && telaPeca()}
      {aba[0] === 'q' && telaQuestao(+aba.slice(1))}
      {aba === 'nota' && telaNota()}
      {aba === 'anexo' && (
        <div className="card">
          <h3>Artigos para marcar no Vade Mecum</h3>
          {!s.pfim && <p className="aviso">Os artigos da peça podem entregar qual é a ação. Se ainda não resolveu, volte depois.</p>}
          <ul>{T.anexo.map((t, k) => (/^(Peça prático-profissional|Questões)$/.test(t) ? <li key={k} style={{ listStyle: 'none', fontWeight: 700, marginTop: 8 }}>{t}</li> : <li key={k}>{t}</li>))}</ul>
          <h3>🟨 Fundamentos — grife de amarelo</h3>
          <p className="sub">Artigos citados no tópico dos fundamentos (o mérito: por que você tem razão). Sugestão: grife estes de <b>amarelo</b>.</p>
          {T.anexoFund?.length
            ? <ul className="oab-ped">{T.anexoFund.map((t) => <li key={t}><mark className="oab-amarelo">{t}</mark> <span className="sub">(amarelo)</span></li>)}</ul>
            : <p>O tópico dos fundamentos deste treino não cita artigo de lei.</p>}
          <PedidosVerde T={T} cat={cat} />
          <p className="sub">Se o mesmo artigo aparecer nas duas listas, ele serve às duas partes da peça: grife de verde e faça um traço amarelo na margem.</p>
        </div>
      )}
      {aba === 'desempenho' && <Desempenho D={D} salvos={salvos} pendentes={Object.entries(E.t || {}).filter(([n, x]) => temResposta(x) && !salvos.some((y) => y.id === (x.sid || 'a' + n) && igual(y.s, respostasDe(x)))).length} />}
      </>}
    </div>
  );
}

// ---------- exportação ABNT ----------
const ROMANO = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\. /;
function blocosPeca(T) {
  const b = [];
  for (const t of T.esp) {
    if (/^PROVAS ANTERIORES/.test(t)) continue;
    if (/^\(pular (\d+) linhas\)/.test(t)) { b.push({ tipo: 'espaco', linhas: +t.match(/\d+/)[0] }); continue; }
    if (ROMANO.test(t)) b.push({ tipo: 'secao', texto: t });
    else if (t === t.toUpperCase() && /[A-ZÁÉÍÓÚÇ]{4}/.test(t) && t.length < 160) b.push({ tipo: 'centro', texto: t });
    else if (/^(Termos em que|Pede deferimento|Local \.\.\.|Advogado \.\.\.|OAB \.\.\.|Processo nº|Mandado de Segurança nº|Recorrente:)/.test(t)) b.push({ tipo: 'esq', texto: t });
    else b.push({ tipo: 'p', texto: t });
  }
  return b;
}
function exportar(T, completo, comoPDF, cat) {
  const b = [{ tipo: 'h1', texto: `2ª fase OAB — Direito Constitucional — Treino nº ${num(T.n)}` }];
  const origem = (o) => ({ tipo: 'nota', texto: /elaborada para este caderno/i.test(o) ? 'Origem: elaborada pelo Claude (caso inédito no padrão FGV).' : o });
  if (completo) {
    b.push({ tipo: 'h2', texto: 'Peça prático-profissional — enunciado' }, origem(T.origem), ...T.enun.map((t) => ({ tipo: 'p', texto: t })));
  }
  b.push({ tipo: 'h2', texto: `Peça — ${T.peca}` }, ...blocosPeca(T));
  if (completo) {
    T.qs.forEach((Q, i) => {
      b.push({ tipo: 'h2', texto: `Questão ${i + 1}` }, origem(Q.origem), ...Q.enun.filter((t) => !/^Obs\./.test(t)).map((t) => ({ tipo: 'p', texto: t })), { tipo: 'secao', texto: 'Padrão de resposta' });
      for (const [l, r] of Object.entries(Q.resp)) if (l !== '_') r.forEach((t, k) => b.push({ tipo: 'p', texto: (k ? '' : l + ') ') + t }));
    });
    b.push({ tipo: 'h2', texto: 'Artigos para marcar no Vade Mecum' }, ...T.anexo.map((t) => ({ tipo: /^(Peça prático-profissional|Questões)$/.test(t) ? 'secao' : 'esq', texto: t })));
    if (T.anexoFund?.length) b.push({ tipo: 'secao', texto: 'Fundamentos — grifar de amarelo' }, ...T.anexoFund.map((t) => ({ tipo: 'esq', texto: t })));
    const ped = (cat?.[T.peca] || []).map((it) => ({ tipo: 'esq', texto: (it.t === 'atencao' ? 'Atenção: ' : it.t === 'invalido' ? 'Não grifar — ' : '') + (it.r.length ? refs(it.r) + ' — ' : '') + it.p }));
    if (ped.length) b.push({ tipo: 'secao', texto: `Pedidos — grifar de verde (o que se pode pedir em ${T.peca})` }, ...ped, ...(T.pedExtra || []).map((t) => ({ tipo: 'esq', texto: 'Também citado neste caso: ' + t })));
  }
  const nome = `OAB-2fase-treino-${num(T.n)}${completo ? '-completo' : '-peca'}`;
  const html = documentoABNT(nome, b);
  if (comoPDF) imprimirPDF(html);
  else baixarWord(nome, html);
}
function BotoesExportar({ T, completo, cat }) {
  return (
    <div className="linha" style={{ marginTop: 10 }}>
      <button className="btn peq" onClick={() => exportar(T, completo, false, cat)}>📄 Baixar em Word (ABNT)</button>
      <button className="btn peq" onClick={() => exportar(T, completo, true, cat)}>🖨️ Imprimir / salvar PDF (ABNT)</button>
    </div>
  );
}

// ranking do que mais erra, calculado dos treinos salvos no desempenho (1ª tentativa)
function Desempenho({ D, salvos, pendentes }) {
  const grupos = {};
  const somar = (g, ok) => { grupos[g] = grupos[g] || [0, 0]; grupos[g][0] += ok ? 1 : 0; grupos[g][1]++; };
  const cat = (t) => {
    if (t === 'Endereçamento' || t === 'Qualificação das partes') return t;
    for (const [k, c] of [['LEGITIMIDADE', 'Legitimidade'], ['COMPETÊNCIA', 'Competência'], ['TEMPESTIVIDADE', 'Tempestividade'], ['PREQUESTIONAMENTO', 'Prequestionamento'], ['REPERCUSSÃO', 'Repercussão geral'], ['CONTROVÉRSIA', 'Controvérsia judicial relevante'], ['CABIMENTO', 'Cabimento'], ['CAUTELAR', 'Tutela de urgência'], ['LIMINAR', 'Tutela de urgência'], ['TUTELA', 'Tutela de urgência'], ['PEDIDO', 'Pedidos'], ['FUNDAMENTOS', 'Fundamentos'], ['PRECEITOS', 'Fundamentos'], ['RAZÕES', 'Fundamentos']]) if (t.includes(k)) return c;
    return 'Outros tópicos';
  };
  let n = 0;
  const aviso = pendentes > 0 && <p className="aviso">{pendentes === 1 ? 'Há 1 treino com respostas que ainda não foram salvas' : `Há ${pendentes} treinos com respostas que ainda não foram salvas`} no desempenho. Abra o treino, vá na aba “Nota” e toque em “Salvar no meu desempenho”.</p>;
  for (const reg of salvos) {
    const T = D[reg.n - 1];
    const s = reg.s;
    if (!T || !s) continue;
    if (s.pk?.length) { n++; somar('Identificar a peça: ' + T.peca, s.pk[0] === T.peca); }
    topicos(T).forEach(([P, i]) => { const a = s.st?.[i]; if (a?.length) somar('Peça — ' + cat(P.t), opcoesTopico(T.n, i, P)[a[0]]?.ok); });
    T.qs.forEach((Q, qi) => itensDe(Q).forEach((it) => {
      const r = s.q?.[qi]?.[it.l];
      const sn = simNaoDe(Q, it.l);
      if (sn && r?.sn?.length) somar('Questões — Sim ou Não', r.sn[0] === sn);
      if (r?.f?.length) somar('Questões — fundamentação', opcoesItem(T.n, qi, it.l, Q)[r.f[0]]?.ok);
    }));
  }
  const linhas = Object.entries(grupos).map(([g, [a, t]]) => ({ g, a, t, p: a / t })).sort((x, y) => x.p - y.p || y.t - x.t);
  if (!n) return <div className="card"><p>Ainda não há treinos salvos no desempenho. Conclua um treino, toque em “Salvar no meu desempenho” e o seu ranking aparece aqui.</p>{aviso}</div>;
  return (
    <div className="card">
      <h3>Onde você mais erra (1ª tentativa)</h3>
      <p className="sub">{salvos.length === 1 ? '1 treino salvo' : `${salvos.length} treinos salvos`}. Só entram os treinos que você salvou; se refizer e salvar de novo, as duas vezes contam.</p>
      {aviso}
      <div className="tabela-wrap">
        <table>
          <thead><tr><th>Ponto</th><th>Acertos</th><th>%</th></tr></thead>
          <tbody>{linhas.map((l) => <tr key={l.g}><td>{l.g}</td><td>{l.a}/{l.t}</td><td className={l.p >= 0.7 ? 'ok' : 'erro'}>{l.p >= 0.7 ? '✓' : '✗'} {Math.round(l.p * 100)}%</td></tr>)}</tbody>
        </table>
      </div>
      <p className="sub">Cada tentativa também fica gravada na sua conta, para a análise do seu raciocínio.</p>
    </div>
  );
}
