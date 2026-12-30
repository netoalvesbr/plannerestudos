import { useEffect, useMemo, useState } from 'react';
import { DIAS_REVISAO, montarAgenda } from '../lib/avisos.js';
import { avisoDeTeste, desligarAvisos, enviarAgenda, inscricaoDaqui, ligarAvisos, situacaoAvisos } from '../lib/avisosAparelho.js';
import { QUESTOES } from '../lib/dados.js';
import { eventosDoAluno } from '../lib/exameAnterior.js';
import { concursosDoCalendario } from '../lib/meusConcursos.js';
import { chaveRevisao } from '../lib/cronograma.js';
import { sessoesDoCronograma } from '../lib/cronogramaSalvo.js';
import { cronogramaArquivado } from '../lib/meusConcursos.js';
import { daParaRefazer, hojeIso, situacaoRefazer, somarDiasIso } from '../lib/refazer.js';
import InstalarApp from './InstalarApp.jsx';
import { soDeArquivado } from './Revisao.jsx';

// 🔔 Lembretes: um aviso por dia, de manhã, só quando há algo a revisar ou uma data chegando

const PADRAO = { revisao: true, datas: true };
const querDe = (prefs) => ({ ...PADRAO, ...(prefs.avisos || {}) });

// datas em que vence cada item da Revisão do dia, até o limite dos avisos
function vencimentosDe(prefs, respostas) {
  const limite = somarDiasIso(hojeIso(), DIAS_REVISAO);
  const v = [];
  for (const q of QUESTOES) {
    if (!respostas[q.uid] || !daParaRefazer(q) || soDeArquivado(q, prefs)) continue;
    const s = situacaoRefazer(respostas[q.uid], prefs.refazer?.[q.uid]);
    if (s && !s.fim) v.push(s.prox);
  }
  for (const c of prefs.flashcards?.cartoes || []) v.push(c.rev?.proxima || hojeIso());
  for (const arts of Object.values(prefs.treinoLei || {})) for (const r of Object.values(arts)) if (!r.fim) v.push(r.prox);
  for (const [k, reg] of Object.entries(prefs.cronogramas || {})) {
    if (cronogramaArquivado(prefs, k, reg)) continue;
    try {
      const cr = sessoesDoCronograma(k, reg, prefs);
      for (const r of cr?.revisoes || []) if (!cr.feitos[chaveRevisao(r)]) v.push(r.data);
    } catch { /* cronograma que não abre não gera aviso */ }
  }
  return v.filter((d) => d <= limite);
}
export const agendaDoAluno = (prefs, respostas, quer = querDe(prefs)) => montarAgenda({
  quer,
  vencimentos: vencimentosDe(prefs, respostas),
  eventos: concursosDoCalendario(prefs).flatMap((c) => eventosDoAluno(c, prefs).map((e) => ({ ...e, sigla: c.sigla }))),
});

// Mantém a agenda do servidor em dia enquanto a pessoa estuda (só para quem ligou os lembretes)
export function useAgendaDeAvisos({ prefs, respostas, pronto }) {
  const ligado = pronto && !!prefs.avisos?.ligado;
  useEffect(() => {
    if (!ligado) return undefined;
    const t = setTimeout(() => {
      const agenda = agendaDoAluno(prefs, respostas);
      const marca = JSON.stringify(agenda);
      if (window.__agendaEnviada === marca) return;
      enviarAgenda(agenda).then(() => { window.__agendaEnviada = marca; }).catch(() => {}); // tenta de novo na próxima mudança
    }, 5000);
    return () => clearTimeout(t);
  }, [ligado, prefs, respostas]);
}

const EXPLICA = {
  'sem-conta': 'Os lembretes precisam de uma conta. Neste modo, os seus dados ficam só neste navegador.',
  instalar: 'No iPhone, os lembretes funcionam com o EstudaAí instalado na Tela de Início (iOS 16.4 ou mais novo). Instale, abra pelo ícone e ligue aqui.',
  'sem-suporte': 'Este navegador não mostra lembretes. No Android, abra pelo Chrome.',
  bloqueado: 'Os avisos do EstudaAí estão bloqueados neste aparelho. Libere nas configurações do navegador, em Notificações, e volte aqui.',
};

export default function Lembretes({ ctx }) {
  const { prefs, setPrefs, respostas } = ctx;
  const quer = querDe(prefs);
  const [situacao, setSituacao] = useState(situacaoAvisos);
  const [aqui, setAqui] = useState(null); // null = conferindo; true/false = ligado neste aparelho
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => { inscricaoDaqui().then((s) => setAqui(!!s && !!prefs.avisos?.ligado)).catch(() => setAqui(false)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const proximos = useMemo(() => Object.entries(agendaDoAluno(prefs, respostas)).slice(0, 3), [prefs, respostas]);

  const fazer = async (f, ok) => {
    setOcupado(true);
    setMsg(null);
    try {
      await f();
      setMsg(`✓ ${ok}`);
    } catch (e) {
      setMsg(`✗ ${e.message}`);
    }
    setSituacao(situacaoAvisos());
    setOcupado(false);
  };
  const ligar = () => fazer(async () => {
    await ligarAvisos(agendaDoAluno(prefs, respostas));
    setPrefs({ avisos: { ...quer, ligado: true } });
    setAqui(true);
  }, 'Lembretes ligados neste aparelho.');
  const desligar = () => fazer(async () => {
    await desligarAvisos();
    setAqui(false);
  }, 'Lembretes desligados neste aparelho.');
  const mudar = (k) => setPrefs({ avisos: { ...(prefs.avisos || {}), ...quer, [k]: !quer[k] } });

  return (
    <section className="card">
      <h2 style={{ marginTop: 0 }}>🔔 Lembretes no celular</h2>
      <p className="sub">Um aviso por dia, de manhã, só quando houver algo para você. Sem abrir o aplicativo por {DIAS_REVISAO} dias, os avisos de revisão param sozinhos.</p>
      <div style={{ display: 'grid', gap: 8 }}>
        <label className="linha" style={{ alignItems: 'center', flexWrap: 'nowrap' }}><input type="checkbox" checked={quer.revisao} onChange={() => mudar('revisao')} style={{ flex: '0 0 20px', width: 20, height: 20 }} /> <span>O que vence na Revisão do dia</span></label>
        <label className="linha" style={{ alignItems: 'center', flexWrap: 'nowrap' }}><input type="checkbox" checked={quer.datas} onChange={() => mudar('datas')} style={{ flex: '0 0 20px', width: 20, height: 20 }} /> <span>Datas dos meus concursos: inscrição, pagamento, recurso e prova</span></label>
      </div>
      {proximos.length > 0 && (
        <>
          <h3 className="peq" style={{ margin: '14px 0 4px' }}>Próximos avisos</h3>
          <ul className="lista-limpa peq">
            {proximos.map(([dia, a]) => <li key={dia}><b>{dia.split('-').reverse().slice(0, 2).join('/')}</b> · {a.c}</li>)}
          </ul>
        </>
      )}
      <div style={{ marginTop: 12 }}>
        {EXPLICA[situacao] ? (
          <>
            <p>{EXPLICA[situacao]}</p>
            {situacao === 'instalar' && <InstalarApp className="btn pri" />}
          </>
        ) : aqui ? (
          <div className="linha" style={{ alignItems: 'center' }}>
            <span>✓ Ligados neste aparelho</span>
            <button className="btn peq" disabled={ocupado} onClick={() => fazer(avisoDeTeste, 'Aviso de teste enviado. Ele chega em alguns segundos.')}>Mandar um teste</button>
            <button className="btn peq" disabled={ocupado} onClick={desligar}>Desligar</button>
          </div>
        ) : <button className="btn pri" disabled={ocupado || aqui === null} onClick={ligar}>{ocupado ? 'Ligando…' : 'Ligar lembretes neste aparelho'}</button>}
        {msg && <p className="peq" role="status">{msg}</p>}
      </div>
    </section>
  );
}
