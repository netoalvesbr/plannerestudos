import { useEffect, useMemo } from 'react';
import { QUESTOES } from '../lib/dados.js';
import { chaveRevisao } from '../lib/cronograma.js';
import { sessoesDoCronograma } from '../lib/cronogramaSalvo.js';
import { cronogramaArquivado, estaArquivado } from '../lib/meusConcursos.js';
import { fmtData } from '../lib/stats.js';
import { hojeIso, paraRefazerHoje, POR_SESSAO } from '../lib/refazer.js';
import { leisParaTreinarHoje } from '../lib/treinoLei.js';
import { getLei } from '../data/leis.js';
import { situacao } from './Flashcards.jsx';
import Lembretes from './Lembretes.jsx';

// 🔁 Revisão do dia: questões erradas, flashcards e tópicos do cronograma que vencem hoje, num lugar só

export const soDeArquivado = (q, prefs) => !!q.concursos?.length && q.concursos.every((id) => estaArquivado(prefs, id));

export function useRevisaoDoDia({ prefs, respostas, bancoVersao }) {
  const hoje = hojeIso();
  const questoes = useMemo(
    () => paraRefazerHoje(QUESTOES.filter((q) => respostas[q.uid] && !soDeArquivado(q, prefs)), respostas, prefs.refazer, hoje),
    [respostas, prefs.refazer, prefs.arquivados, bancoVersao, hoje], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const topicos = useMemo(
    () => Object.entries(prefs.cronogramas || {})
      .filter(([k, v]) => !cronogramaArquivado(prefs, k, v))
      .flatMap(([k, v]) => {
        try {
          const cr = sessoesDoCronograma(k, v, prefs);
          return (cr?.revisoes || []).filter((r) => r.data <= hoje && !cr.feitos[chaveRevisao(r)]).map((r) => ({ k, titulo: cr.titulo, r }));
        } catch {
          return [];
        }
      })
      .sort((a, b) => a.r.data.localeCompare(b.r.data)),
    [prefs.cronogramas, prefs.arquivados, bancoVersao, hoje], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const cartoes = (prefs.flashcards?.cartoes || []).filter((c) => situacao(c) === 'revisar').length;
  const leis = leisParaTreinarHoje(prefs.treinoLei, hoje);
  const artigos = leis.reduce((s, l) => s + l.arts.length, 0);
  return { questoes, cartoes, topicos, leis, artigos, total: questoes.length + cartoes + topicos.length + artigos };
}

const plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

// Cartão da tela inicial
export function CartaoRevisao({ ctx, abrir }) {
  const rev = useRevisaoDoDia(ctx);
  const partes = [
    rev.questoes.length && plural(rev.questoes.length, 'questão para refazer', 'questões para refazer'),
    rev.cartoes && plural(rev.cartoes, 'flashcard', 'flashcards'),
    rev.artigos && plural(rev.artigos, 'artigo de lei', 'artigos de lei'),
    rev.topicos.length && plural(rev.topicos.length, 'tópico do cronograma', 'tópicos do cronograma'),
  ].filter(Boolean);
  return (
    <section className="card">
      <div className="linha entre" style={{ alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>🔁 Revisão do dia</h2>
          <p className="sub" style={{ margin: '4px 0 0' }}>{partes.length ? partes.join(' · ') : '✓ Nada para revisar hoje. As questões que você errar voltam aqui no dia seguinte.'}</p>
        </div>
        {rev.total > 0 && <button className="btn pri" onClick={abrir}>Começar a revisão</button>}
      </div>
    </section>
  );
}

const MAX_TOPICOS = 10;

export default function Revisao({ ctx, abrirFlashcards, treinarLei }) {
  const { prefs, setPrefs, abrirSessao, abrirAvulsas } = ctx;
  const { questoes, cartoes, topicos, leis, artigos, total } = useRevisaoDoDia(ctx);
  const n = Math.min(POR_SESSAO, questoes.length);
  // no celular, o botão que abre esta tela fica no meio da página
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  const marcar = ({ k, r }) => {
    const reg = prefs.cronogramas[k];
    setPrefs({ cronogramas: { ...prefs.cronogramas, [k]: { ...reg, feitos: { ...(reg.feitos || {}), [chaveRevisao(r)]: 1 } } } });
  };
  return (
    <div>
      <h1 style={{ marginTop: 0 }}>🔁 Revisão do dia</h1>
      <p className="sub">{total ? 'O que vence hoje, num lugar só. Faça na ordem que preferir.' : '✓ Você está em dia. Volte amanhã.'}</p>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>↻ Questões que você errou</h2>
        {questoes.length ? (
          <>
            <p>{plural(questoes.length, 'questão para refazer', 'questões para refazer')} hoje.{questoes.length > n && ` Comece pelas ${n} mais atrasadas.`}</p>
            <button className="btn pri" onClick={() => abrirSessao({ titulo: 'Refazer · Revisão do dia', uids: questoes.slice(0, n), idx: 0, modo: 'refazer', voltar: 'revisao' })}>
              Refazer {n === 1 ? '1 questão' : `${n} questões`}
            </button>
          </>
        ) : <p>✓ Nenhuma questão para refazer hoje.</p>}
        <p className="peq sub" style={{ margin: '10px 0 0' }}>Cada erro volta em 1 dia. Acertou, volta em 7 e depois em 30 dias. Errou de novo, recomeça. A sua primeira resposta continua valendo no desempenho.</p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>🃏 Flashcards</h2>
        {cartoes ? (
          <>
            <p>{plural(cartoes, 'cartão para revisar', 'cartões para revisar')} hoje.</p>
            <button className="btn pri" onClick={abrirFlashcards}>Abrir os flashcards</button>
          </>
        ) : <p style={{ marginBottom: 0 }}>✓ Nenhum cartão para revisar hoje.</p>}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>✍️ Lei seca</h2>
        {artigos ? (
          <>
            <p>{plural(artigos, 'artigo para completar', 'artigos para completar')} de novo hoje.</p>
            <div className="linha">
              {leis.map((l) => (
                <button key={l.lei} className="btn pri" onClick={() => treinarLei(l.lei)}>{getLei(l.lei)?.curto || getLei(l.lei)?.nome.split(' – ')[0] || 'Lei'} · {l.arts.length}</button>
              ))}
            </div>
          </>
        ) : <p style={{ marginBottom: 0 }}>✓ Nenhum artigo para hoje. Os que você treinar em Estudar → Leis voltam aqui.</p>}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>📆 Tópicos do cronograma</h2>
        {topicos.length ? (
          <>
            <p className="sub">Releia ou resolva questões do tópico e marque como revisado.</p>
            <ul className="lista-limpa">
              {topicos.slice(0, MAX_TOPICOS).map((t) => (
                <li key={t.k + chaveRevisao(t.r)} className="sessao">
                  <input type="checkbox" checked={false} onChange={() => marcar(t)} aria-label={`Marcar como revisado: ${t.r.disciplina}, ${t.r.tema}`} />
                  <div style={{ flex: 1 }}>
                    <div className="peq sub">{t.titulo} · revisão de {t.r.intervalo} {t.r.intervalo === 1 ? 'dia' : 'dias'}{t.r.data < hojeIso() ? ` · atrasada desde ${fmtData(t.r.data)}` : ''}</div>
                    <b>{t.r.disciplina}</b>
                    <div className="peq">{t.r.tema}</div>
                  </div>
                  <button className="praticar peq" onClick={() => abrirAvulsas({ materia: t.r.disciplina, mostrar: 'nao' })}>✎ questões</button>
                </li>
              ))}
            </ul>
            {topicos.length > MAX_TOPICOS && <p className="peq sub">Mostrando os {MAX_TOPICOS} mais antigos de {topicos.length}. Ao marcar um, aparece o próximo.</p>}
          </>
        ) : <p style={{ marginBottom: 0 }}>✓ Nenhuma revisão do cronograma para hoje.</p>}
      </section>

      <Lembretes ctx={ctx} />
    </div>
  );
}
