import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getConcurso, registrarConcursos, TODOS } from './data/concursos.js';
import InstalarApp from './components/InstalarApp.jsx';
import { POR_UID, questoesDo, registrarQuestoesRemotas } from './lib/dados.js';
import * as remoto from './lib/remoto.js';
import NovoConcurso from './components/NovoConcurso.jsx';
import Cronograma from './components/Cronograma.jsx';
import CalendarioGeral from './components/CalendarioGeral.jsx';
import Dashboard from './components/Dashboard.jsx';
import Questoes from './components/Questoes.jsx';
import ErroTela from './components/ErroTela.jsx';
import NovaVersao from './components/NovaVersao.jsx';
import * as store from './lib/store.js';
import { mesclar } from './lib/sincronia.js';
import { EscolhaArea, EscolhaCargo, EscolhaFase, Ficha, Login, MeusConcursos, NovaSenha } from './components/Concursos.jsx';
import Questao, { Conclusao } from './components/Questao.jsx';
import Painel from './components/Painel.jsx';
import Revisao from './components/Revisao.jsx';
import EstudarAgora from './components/EstudarAgora.jsx';
import { useAgendaDeAvisos } from './components/Lembretes.jsx';
import { depoisDaTentativa } from './lib/refazer.js';
import Opinioes from './components/Opinioes.jsx';
import MenuPrincipal from './components/MenuPrincipal.jsx';
import Rodape from './components/Rodape.jsx';
import Planos, { AvisoPlano } from './components/Planos.jsx';
import { lerPlano } from './lib/plano.js';
import { CONCURSOS_GRATIS } from './data/planos.js';
import LeituraFlutuante from './components/LeituraFlutuante.jsx';
import { Mapa } from './components/Mapas.jsx';
import Estudar from './components/Estudar.jsx';
import Biblioteca from './components/Biblioteca.jsx';
import MeusCronogramas from './components/MeusCronogramas.jsx';
import MenuDesempenho from './components/MenuDesempenho.jsx';
import Conteudo from './components/Conteudo.jsx';
import MenuDivulgar from './components/Divulgar.jsx';
import Admin from './components/Admin.jsx';
import Cronometro, { alternarCronometro } from './components/Cronometro.jsx';
import { disciplinasDo } from './lib/dados.js';
import { chaveSessao } from './lib/cronograma.js';
import { sessoesDoCronograma } from './lib/cronogramaSalvo.js';
import AvisoArquivar from './components/AvisoArquivar.jsx';
import SegundaFaseOAB from './components/SegundaFaseOAB.jsx';
import { comArquivado, concursosArquivados, cronogramaArquivado, montarTodos, normalizarPrefs, questoesDeTodos, semArquivado } from './lib/meusConcursos.js';

// tira o concurso da lista do aluno e apaga os dados pessoais dele (cronograma, edital marcado, verticalizado)
function semDadosDo(prefs, id, apagarTudo = true) {
  const seguindo = (prefs.seguindo || []).filter((x) => x !== id);
  const arquivados = { ...(prefs.arquivados || {}) };
  delete arquivados[id];
  const n = { seguindo, arquivados, ativo: prefs.ativo === id ? seguindo[0] || null : prefs.ativo };
  if (!apagarTudo) return n;
  const semChave = (obj) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => k !== id && !k.startsWith(id + '|')));
  return { ...n, concursos: semChave(prefs.concursos), cronogramas: semChave(prefs.cronogramas), verticalizados: semChave(prefs.verticalizados), edital: semChave(prefs.edital) };
}

// volta da tela de pagamento do Asaas: /?assinatura=ok | cancelada | expirada
function retornoDoPagamento() {
  const p = new URLSearchParams(window.location.search);
  const r = p.get('assinatura');
  if (!r) return null;
  p.delete('assinatura');
  const resto = p.toString();
  window.history.replaceState(null, '', window.location.pathname + (resto ? `?${resto}` : '') + window.location.hash);
  return ['ok', 'cancelada', 'expirada'].includes(r) ? r : null;
}
const RETORNO = retornoDoPagamento();
// tocou em um lembrete do celular: /?ir=revisao | calendario
function telaDoAviso() {
  const p = new URLSearchParams(window.location.search);
  const ir = p.get('ir');
  if (!ir) return null;
  p.delete('ir');
  const resto = p.toString();
  window.history.replaceState(null, '', window.location.pathname + (resto ? `?${resto}` : '') + window.location.hash);
  return ['revisao', 'calendario'].includes(ir) ? { nome: ir } : null;
}
const DO_AVISO = telaDoAviso();

// para onde a sessão de questões volta: o nome da tela ou a tela inteira (com o que ela precisa lembrar)
const telaDeVolta = (v) => (typeof v === 'string' ? { nome: v } : v);

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [usuario, setUsuario] = useState(null);
  const [respostas, setRespostas] = useState({});
  const [prefsSalvas, setPrefsState] = useState({});
  const [somenteLocal, setSomenteLocal] = useState(false);
  const [plano, setPlano] = useState(null);
  const [tela, setTela] = useState(RETORNO ? { nome: 'planos', retorno: RETORNO } : DO_AVISO || { nome: 'dashboard' });
  const [recuperando, setRecuperando] = useState(false);
  const [bancoVersao, setBancoVersao] = useState(0);
  const [bancoOk, setBancoOk] = useState(false);
  // sem os concursos que não existem mais (só dá para saber com o banco carregado: numa falha de rede, não mexe em nada)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const prefs = useMemo(() => (bancoOk ? normalizarPrefs(prefsSalvas) : prefsSalvas), [prefsSalvas, bancoOk, bancoVersao]);
  const [ultimaAba, setUltimaAba] = useState(null);
  const [avisoBanco, setAvisoBanco] = useState(null);

  const recarregarBanco = useCallback(async () => {
    try {
      const b = await remoto.carregarBanco();
      registrarConcursos(b.concursos);
      registrarQuestoesRemotas(b.questoes);
      setBancoOk(true);
      setAvisoBanco(null);
    } catch (e) {
      console.warn('Banco compartilhado indisponível', e);
      setAvisoBanco('Não foi possível carregar o banco compartilhado agora. Tente recarregar a página.');
    }
    setBancoVersao((v) => v + 1);
  }, []);

  // Toda mudança nas preferências é salva aqui, depois de aparecer na tela. O que veio da conta não volta para ela.
  const daConta = useRef(prefsSalvas);
  const aberta = useRef(false); // enquanto a conta abre, quem põe as preferências na tela é "iniciar"
  const receber = useCallback((origem, novas) => {
    if (!aberta.current) return;
    setPrefsState((p) => {
      if (p === origem) { daConta.current = novas; return novas; }
      return mesclar(origem, p, novas); // mudou algo na tela enquanto a conta respondia: junta
    });
  }, []);
  useLayoutEffect(() => {
    if (prefsSalvas === daConta.current) return;
    daConta.current = prefsSalvas;
    store.salvarPrefs(prefsSalvas).then((ok) => store.getModo() === 'claude' && !ok && setSomenteLocal(true));
  }, [prefsSalvas]);
  useEffect(() => store.ouvirSincronia({ aoReceber: receber, aoMudarEstado: (ok) => setSomenteLocal(!ok) }), [receber]);

  const iniciar = useCallback(async () => {
    setCarregando(true);
    aberta.current = false;
    const u = await store.obterUsuario();
    setUsuario(u);
    if (u) {
      remoto.registrarAcesso();
      // o administrador não entra na conta de visitas (dá para mudar no painel 🌎 Visitas)
      if (u.admin && localStorage.getItem('estudaai.visitasAdminVisto') !== '1') {
        try { localStorage.setItem('estudaai.naoContarVisitas', '1'); localStorage.setItem('estudaai.visitasAdminVisto', '1'); } catch { /* segue */ }
      }
      const d = await store.carregarDados();
      setRespostas(d.respostas);
      daConta.current = d.prefs;
      setPrefsState(d.prefs);
      aberta.current = true;
      setSomenteLocal(d.somenteLocal);
      // Se a consulta do plano falhar, meuPlano() devolve ativo: true de propósito:
      // uma falha de rede ou um banco sem a função nova não pode trancar ninguém
      // para fora da própria conta.
      // Espera o plano junto com o banco para a tela não abrir liberada e travar logo depois.
      await Promise.all([remoto.meuPlano().then(setPlano).catch(() => setPlano(null)), recarregarBanco()]);
    }
    setCarregando(false);
  }, [recarregarBanco]);

  useEffect(() => {
    iniciar();
    return store.aoMudarSessao((ev) => (ev === 'recuperar' ? setRecuperando(true) : iniciar()));
  }, [iniciar]);

  // estudou no celular e voltou ao computador (ou o contrário): ao voltar para a aba, busca o que mudou na conta
  useEffect(() => {
    if (!usuario || store.getModo() !== 'conta') return undefined;
    let saiu = 0;
    const aoMudar = async () => {
      if (document.visibilityState === 'hidden') { saiu = Date.now(); return; }
      if (!saiu || Date.now() - saiu < 60000) return;
      saiu = 0;
      const desde = Date.now();
      const d = await store.carregarDados(); // as preferências chegam por "receber"
      if (d.somenteLocal) return; // sem conexão: mantém o que está na tela
      // respondeu alguma enquanto buscava: continua valendo
      setRespostas((r) => ({ ...d.respostas, ...Object.fromEntries(Object.entries(r).filter(([u, v]) => v[2] >= desde && !d.respostas[u])) }));
    };
    document.addEventListener('visibilitychange', aoMudar);
    return () => document.removeEventListener('visibilitychange', aoMudar);
  }, [usuario]);

  // tocou em um lembrete com o site já aberto
  useEffect(() => {
    const aoAvisar = (e) => ['revisao', 'calendario'].includes(e.data?.ir) && setTela({ nome: e.data.ir });
    navigator.serviceWorker?.addEventListener('message', aoAvisar);
    return () => navigator.serviceWorker?.removeEventListener('message', aoAvisar);
  }, []);
  useAgendaDeAvisos({ prefs, respostas, pronto: !!usuario && bancoOk && !carregando });

  // acabou de pagar: o aviso do Asaas leva alguns segundos, então confere o plano por até 2 minutos
  const usuarioId = usuario?.id;
  useEffect(() => {
    if (RETORNO !== 'ok' || !usuarioId) return undefined;
    let vezes = 0;
    const t = setInterval(async () => {
      vezes += 1;
      const p = await remoto.meuPlano().catch(() => null);
      if (p && !p.indefinido) setPlano(p);
      if (p?.plano === 'mensal' && p.ativo) vezes = 99;
      if (vezes >= 24) clearInterval(t);
    }, 5000);
    return () => clearInterval(t);
  }, [usuarioId]);

  // tema: escolha do usuário ou o do sistema
  const tema = prefs.tema || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro');
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  const setPrefs = useCallback((parcial) => {
    setPrefsState((p) => ({ ...p, ...parcial }));
  }, []);
  // tempo estudado com o cronômetro: { 'AAAA-MM-DD': { matéria: segundos } }
  const registrarTempo = useCallback((disc, seg) => {
    setPrefsState((p) => {
      const d = new Date().toLocaleDateString('sv-SE');
      const t = { ...(p.tempos || {}) };
      t[d] = { ...(t[d] || {}), [disc]: (t[d]?.[disc] || 0) + seg };
      return { ...p, tempos: t };
    });
  }, []);
  // registros salvos pelo botão "Salvar registro" do cronômetro: { 'AAAA-MM-DD': [{ materia, tema, seg, hora }] } (guarda 90 dias)
  // se o registro informa de qual cronograma é (r.cronogramaK), dá baixa automática no bloco daquela
  // matéria: hoje, se houver; senão no bloco futuro mais próximo dessa matéria nesse cronograma.
  const registrarSessao = useCallback((r) => {
    // O "achou"/baixa é calculado aqui, a partir do estado atual (prefs),
    // e não dentro do updater do setPrefsState: o updater pode rodar depois
    // deste ponto (setState é assíncrono), então ler um resultado atribuído
    // lá dentro, de forma síncrona logo após a chamada, pode pegar o valor
    // velho/nulo mesmo que a atualização em si seja aplicada corretamente.
    let resultadoBaixa = null;
    let cronogramasAtualizados = null;
    if (r.cronogramaK) {
      const d = new Date().toLocaleDateString('sv-SE');
      const entrada = prefs.cronogramas?.[r.cronogramaK];
      let reconstruido = null;
      try {
        reconstruido = entrada && sessoesDoCronograma(r.cronogramaK, entrada, prefs);
      } catch {
        reconstruido = null;
      }
      if (reconstruido) {
        const feitosAtuais = entrada.feitos || {};
        const pendente = (s) => s.tipo === 'estudo' && s.disciplina === r.materia && !feitosAtuais[chaveSessao(s)];
        const deHoje = reconstruido.sessoes.filter((s) => s.data === d && pendente(s)).sort((a, b) => a.ini.localeCompare(b.ini))[0];
        const futura = !deHoje && reconstruido.sessoes.filter((s) => s.data > d && pendente(s)).sort((a, b) => a.data.localeCompare(b.data) || a.ini.localeCompare(b.ini))[0];
        const escolhida = deHoje || futura;
        if (escolhida) {
          const novosFeitos = { ...feitosAtuais, [chaveSessao(escolhida)]: d };
          cronogramasAtualizados = { ...(prefs.cronogramas || {}), [r.cronogramaK]: { ...entrada, feitos: novosFeitos } };
          resultadoBaixa = { achou: true, titulo: reconstruido.titulo, data: escolhida.data, hoje: escolhida.data === d };
        } else {
          resultadoBaixa = { achou: false, titulo: reconstruido.titulo };
        }
      }
    }
    setPrefsState((p) => {
      const d = new Date().toLocaleDateString('sv-SE');
      const limite = new Date(Date.now() - 90 * 86400000).toLocaleDateString('sv-SE');
      const todos = Object.fromEntries(Object.entries(p.sessoesEstudo || {}).filter(([dia]) => dia >= limite));
      todos[d] = [...(todos[d] || []), r];
      return { ...p, sessoesEstudo: todos, ...(cronogramasAtualizados ? { cronogramas: cronogramasAtualizados } : {}) };
    });
    return resultadoBaixa;
  }, [prefs]);
  const setPrefConc = (cid, parcial) =>
    setPrefs({ concursos: { ...(prefs.concursos || {}), [cid]: { ...(prefs.concursos?.[cid] || {}), ...parcial } } });

  // "Todos os concursos" junta as matérias e as questões de todos os que a pessoa acompanha
  const verTodos = prefs.ativo === TODOS;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const virtual = useMemo(() => (verTodos && bancoOk ? montarTodos(prefs) : null), [verTodos, bancoOk, bancoVersao, (prefs.seguindo || []).join('|'), prefs.concursos]);
  const concurso = verTodos ? virtual : getConcurso(prefs.ativo);
  const arquivados = concursosArquivados(prefs);
  const pc = (concurso && prefs.concursos?.[concurso.id]) || {};
  const nCargos = concurso?.cargos?.length || 0;
  const precisaCargo = nCargos > 1 && !pc.cargo;
  const cargo = nCargos > 1 ? pc.cargo : concurso?.cargos?.[0]?.id || 'ambos';
  const precisaFase = !!concurso?.fases?.length && !concurso.fases.some((f) => f.id === pc.fase);
  const fase = precisaFase ? null : pc.fase || null;
  const faseObj = concurso?.fases?.find((f) => f.id === fase);
  const precisaArea = !!faseObj?.areas?.length && !faseObj.areas.some((a) => a.id === pc.area);
  const area = faseObj?.areas?.length && !precisaArea ? pc.area : null;
  const unificado = !!prefs.unificado;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questoes = useMemo(() => (concurso ? (concurso.todos ? questoesDeTodos(prefs) : questoesDo(concurso.id, cargo, fase, { area })) : []), [concurso, cargo, fase, area, bancoVersao]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questoesUnificado = useMemo(() => (concurso ? (concurso.todos ? questoesDeTodos(prefs, { unificado: true }) : questoesDo(concurso.id, cargo, fase, { unificado: true, area })) : []), [concurso, cargo, fase, area, bancoVersao]);
  // cronogramas salvos, com as matérias previstas para hoje em cada um — pro seletor do cronômetro
  const cronogramasParaCrono = useMemo(() => {
    const hoje = new Date().toLocaleDateString('sv-SE');
    return Object.entries(prefs.cronogramas || {})
      .filter(([k, v]) => !cronogramaArquivado(prefs, k, v))
      .map(([k, v]) => {
        try {
          const r = sessoesDoCronograma(k, v, prefs);
          if (!r) return null;
          const hojeMap = new Map();
          for (const s of r.sessoes) {
            if (s.tipo !== 'estudo' || s.data !== hoje) continue;
            const chaveMapa = `${s.disciplina}|${s.origemSigla || ''}`;
            if (!hojeMap.has(chaveMapa)) hojeMap.set(chaveMapa, { disciplina: s.disciplina, tema: s.tema, origemSigla: s.origemSigla || '', feito: !!r.feitos[chaveSessao(s)] });
          }
          return { k, titulo: r.titulo, hoje: [...hojeMap.values()] };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.cronogramas, prefs.arquivados, bancoVersao]);

  function responder(uid, letra, segundos) {
    const q = POR_UID[uid];
    setRespostas((r) => {
      if (r[uid]) return r; // resposta travada
      const n = { ...r, [uid]: [letra, letra === q.gabarito ? 1 : 0, Date.now(), segundos || 0] };
      store.salvarResposta(n, uid).then((ok) => store.getModo() !== 'local' && !ok && setSomenteLocal(true));
      return n;
    });
  }

  // nova tentativa de uma questão errada: a primeira resposta não muda (ver src/lib/refazer.js)
  function tentarDeNovo(uid, acertou) {
    setPrefsState((p) => {
      const reg = depoisDaTentativa(respostas[uid], p.refazer?.[uid], acertou);
      if (!reg) return p;
      return { ...p, refazer: { ...(p.refazer || {}), [uid]: reg } };
    });
  }

  async function zerar() {
    const uids = questoes.map((q) => q.uid);
    const n = { ...respostas };
    uids.forEach((u) => delete n[u]);
    setRespostas(n);
    if (prefs.refazer) setPrefs({ refazer: Object.fromEntries(Object.entries(prefs.refazer).filter(([u]) => n[u])) });
    await store.zerarRespostas(n, uids);
  }

  // marcadores da questão (favorita, revisar, dúvida)
  const marcarQuestao = (uid, k) => {
    const atual = prefs.marcadores?.[uid] || [];
    const novo = atual.includes(k) ? atual.filter((x) => x !== k) : [...atual, k];
    const todos = { ...(prefs.marcadores || {}) };
    if (novo.length) todos[uid] = novo;
    else delete todos[uid];
    setPrefs({ marcadores: todos });
  };
  const anotar = (uid, texto) => {
    if ((prefs.notas?.[uid] || '') === texto) return;
    setPrefs({ notas: { ...(prefs.notas || {}), [uid]: texto } });
  };

  if (recuperando) return <div className="app"><NovaSenha aoConcluir={() => { setRecuperando(false); iniciar(); }} /></div>;
  if (carregando) return <div className="app centro" style={{ paddingTop: '30vh' }}>Carregando…</div>;
  if (!usuario) return <div className="app"><Login aoEntrar={iniciar} /></div>;

  // Teste encerrado ou assinatura inativa: a conta passa para o plano gratuito, que não tem
  // prazo (ver src/data/planos.js). O administrador e quem usa sem conta têm tudo.
  const acesso = lerPlano(plano, { admin: usuario.admin, comConta: store.getModo() === 'conta' });
  const verPlanos = (motivo = null) => { setTela({ nome: 'planos', motivo }); window.scrollTo({ top: 0 }); };
  const cabeMaisConcurso = acesso.completo || (prefs.seguindo || []).length < CONCURSOS_GRATIS;

  const ctx = {
    acesso,
    verPlanos,
    cabeMaisConcurso,
    concurso,
    cargo,
    fase,
    area,
    questoes,
    questoesUnificado,
    unificado,
    usuario,
    bancoVersao,
    respostas,
    prefs,
    setPrefs,
    responder,
    anotar,
    marcarQuestao,
    abrirSessao: (s) => {
      setUltimaAba(tela.aba || null);
      setTela({ nome: 'questao', sessao: s });
    },
    abrirAvulsas: (filtro) => setTela({ nome: 'questoes', aba: 'praticar', filtro, chave: Date.now() }),
    irTela: setTela,
    abrirMapa: (d) => setTela({ nome: 'mapa', disciplina: d }),
    irAvulsas: () => setTela({ nome: 'questoes', aba: 'praticar' }),
    abrirFicha: (id) => setTela({ nome: 'ficha', id }),
    irInicio: () => setTela({ nome: 'dashboard' }),
    abrirNovoConcurso: () => (cabeMaisConcurso ? setTela({ nome: 'novo-concurso' }) : verPlanos('concursos')),
    abrirEditarConcurso: (id) => setTela({ nome: 'editar-concurso', id }),
    abrirImportarProva: (cid, f, a, material = null) => setTela({ nome: 'questoes', aba: 'importar', importar: { cid: cid || (concurso?.todos ? null : concurso?.id), fase: f || fase, area: a || area, material } }),
    excluir: async (id) => {
      try {
        await remoto.excluirConcurso(id);
        setPrefs(semDadosDo(prefs, id));
        await recarregarBanco();
        setTela({ nome: 'concursos' });
      } catch (e) {
        setAvisoBanco('Não foi possível excluir: ' + e.message);
      }
    },
    // concurso pronto da plataforma: não dá para apagar, só tirar da sua lista (e restaurar depois)
    ocultar: (id) => setPrefs({ ...semDadosDo(prefs, id, false), ocultos: [...new Set([...(prefs.ocultos || []), id])] }),
    restaurar: (id) => setPrefs({ ocultos: (prefs.ocultos || []).filter((x) => x !== id) }),
    // a prova passou: sai do estudo, mas as datas continuam no calendário
    arquivar: (id) => setPrefs(comArquivado(prefs, id)),
    desarquivar: (id) => (cabeMaisConcurso ? setPrefs(semArquivado(prefs, id)) : verPlanos('concursos')),
    abrirCalendario: (id) => {
      setPrefs({ calendario: { ...(prefs.calendario || {}), filtro: id } });
      setTela({ nome: 'calendario' });
    },
    // grava alterações de um concurso pessoal e recarrega
    atualizarConcurso: async (id, dados) => {
      await remoto.salvarConcurso(dados, null, id);
      await recarregarBanco();
    },
    registrarTempo,
    registrarSessao,
    abrirPainel: () => setTela({ nome: 'painel' }),
    voltar: () => setTela({ nome: 'mapas' }),
    zerar,
    historicoTexto: () => store.historicoComoTexto(respostas, prefs),
  };

  // aba única de questões (também é a tela inicial)
  const hub = () => (
    <Questoes
      ctx={ctx}
      aba={tela.aba}
      filtro={tela.filtro}
      importar={tela.importar}
      aoTrocarAba={(a) => setTela({ nome: 'questoes', aba: a })}
      aoImportado={async (r) => {
        await recarregarBanco();
        setTela(r.excluidas != null ? { nome: 'questoes', aba: 'importar', msg: `✓ ${r.excluidas} questões excluídas do banco.` } : { nome: 'questoes', aba: 'praticar', msg: `✓ Importação concluída: ${r.novas} questões novas no banco${r.repetidas ? ` (${r.repetidas} já existiam e não foram duplicadas)` : ''}. Confira o total no contador abaixo.` });
      }}
    />
  );

  // ----- telas sem o topo comum -----
  let conteudo;
  let semTopo = false;
  if (tela.nome === 'questao') {
    semTopo = true;
    conteudo = (
      <Questao
        key={tela.sessao.titulo + tela.sessao.idx}
        sessao={tela.sessao}
        respostas={respostas}
        responder={responder}
        notas={prefs.notas}
        aoAnotar={anotar}
        marcadores={prefs.marcadores}
        aoMarcador={marcarQuestao}
        refazer={prefs.refazer}
        aoTentar={tentarDeNovo}
        aoSair={() => setTela(tela.sessao.voltar ? telaDeVolta(tela.sessao.voltar) : { nome: 'questoes', aba: ultimaAba })}
        aoConcluir={(info) => setTela({ nome: 'conclusao', sessao: tela.sessao, info })}
      />
    );
  } else if (tela.nome === 'conclusao') {
    conteudo = (
      <Conclusao
        sessao={tela.sessao}
        info={tela.info}
        respostas={respostas}
        aoRevisar={(i) => setTela({ nome: 'questao', sessao: { ...tela.sessao, modo: tela.sessao.modo === 'refazer' ? 'refazer' : 'estudo', tentativas: tela.info?.tentativas, idx: i, titulo: tela.sessao.titulo.replace(/^Simulado · /, 'Revisão · ') } })}
        aoVoltar={() => setTela(tela.sessao.voltar ? telaDeVolta(tela.sessao.voltar) : { nome: 'questoes', aba: ultimaAba })}
      />
    );
  } else if (tela.nome === 'ficha' && getConcurso(tela.id)) {
    conteudo = <Ficha ctx={ctx} concurso={getConcurso(tela.id)} voltar={() => setTela({ nome: 'concursos' })} />;
  } else if (tela.nome === 'novo-concurso' || tela.nome === 'editar-concurso') {
    conteudo = (
      <NovoConcurso
        key={tela.id || 'novo'}
        inicial={tela.id ? getConcurso(tela.id) : null}
        aoCancelar={() => setTela({ nome: tela.id ? 'ficha' : 'concursos', id: tela.id })}
        escolhaInicial={tela.id ? prefs.concursos?.[tela.id] : null}
        aoSalvar={async (id, escolha, cargo) => {
          await recarregarBanco();
          // cargo(s) a que a pessoa vai concorrer, escolhidos no cadastro
          const comCargo = (pc = {}) => (cargo ? { ...pc, cargo } : pc);
          if (escolha) {
            setPrefs({
              seguindo: [...new Set([...(prefs.seguindo || []), id])],
              ativo: id,
              arquivados: Object.fromEntries(Object.entries(prefs.arquivados || {}).filter(([k]) => k !== id)),
              concursos: { ...(prefs.concursos || {}), [id]: { ...comCargo(prefs.concursos?.[id]), fase: escolha.fase, area: escolha.area } },
            });
            setTela({ nome: 'cronograma', abrir: { cid: id, fase: escolha.fase || '', area: escolha.area || '' } });
            return;
          }
          const pcs = cargo ? { concursos: { ...(prefs.concursos || {}), [id]: comCargo(prefs.concursos?.[id]) } } : {};
          if (!tela.id) setPrefs({ seguindo: [...new Set([...(prefs.seguindo || []), id])], ativo: id, ...pcs });
          else if (cargo) setPrefs(pcs);
          setTela({ nome: 'ficha', id });
        }}
      />
    );
  } else if (tela.nome === 'biblioteca') {
    conteudo = <Biblioteca ctx={ctx} />;
  } else if (tela.nome === 'planos') {
    conteudo = <Planos ctx={ctx} plano={plano} motivo={tela.motivo} retorno={tela.retorno} />;
  } else if (tela.nome === 'opinioes') {
    conteudo = <Opinioes ctx={{ ...ctx, telaAtual: tela.de || null }} />;
  } else if (tela.nome === 'admin' && usuario?.admin) {
    conteudo = <Admin />;
  } else if (tela.nome === 'estudar-agora') {
    semTopo = true; // tela de foco: no celular o menu tomaria metade do espaço
    conteudo = <EstudarAgora ctx={ctx} tela={tela} irPara={setTela} voltar={() => setTela({ nome: tela.voltar || 'dashboard' })} />;
  } else if (tela.nome === 'cronograma' && !tela.abrir) {
    conteudo = <MeusCronogramas ctx={ctx} abrir={(a) => setTela({ nome: 'cronograma', abrir: a })} />;
  } else if (tela.nome === 'cronograma' && tela.abrir?.mix) {
    const reg = prefs.cronogramas?.[tela.abrir.mix];
    const combinado = { chave: tela.abrir.mix, itens: tela.abrir.itens || reg?.mix || [], nome: tela.abrir.nome || reg?.nome || 'Cronograma combinado' };
    conteudo = <Cronograma key={tela.abrir.mix} ctx={{ ...ctx, cargo: 'ambos', fase: '', area: '' }} combinado={combinado} voltar={() => setTela({ nome: 'cronograma' })} />;
  } else if (tela.nome === 'cronograma' && tela.abrir !== 'ativo' && getConcurso(tela.abrir.cid)) {
    // cronograma de qualquer concurso que a pessoa acompanha (não só o ativo)
    const cc = getConcurso(tela.abrir.cid);
    const pcc = prefs.concursos?.[cc.id] || {};
    const nC = cc.cargos?.length || 0;
    conteudo = (
      <Cronograma
        key={[cc.id, tela.abrir.fase, tela.abrir.area].join('|')}
        ctx={{ ...ctx, concurso: cc, fase: tela.abrir.fase || '', area: tela.abrir.area || '', cargo: nC > 1 ? pcc.cargo || 'ambos' : cc.cargos?.[0]?.id || 'ambos' }}
        voltar={() => setTela({ nome: 'cronograma' })}
      />
    );
  } else if (tela.nome === 'calendario' && (concurso || arquivados.length)) {
    conteudo = <CalendarioGeral ctx={ctx} />;
  } else if (tela.nome === 'oab2') {
    conteudo = <SegundaFaseOAB ctx={ctx} />;
  } else if (tela.nome === 'oab1') {
    conteudo = <div className="card"><h2 style={{ marginTop: 0 }}>📘 1ª fase OAB</h2><p><b>Em breve.</b> Aqui vão ficar os treinos da prova objetiva da OAB.</p><button className="btn pri" onClick={() => setTela({ nome: 'oab2' })}>Ir para a 2ª fase OAB</button></div>;
  } else if (tela.nome === 'concursos' || !concurso) {
    conteudo = (
      <>
        {tela.msg && <p className="aviso" role="status" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{tela.msg}</p>}
        {!concurso && <p className="aviso">Olá, {usuario.nome.split(' ')[0]}! Para começar, acompanhe um concurso.</p>}
        <MeusConcursos ctx={ctx} />
      </>
    );
  } else if (tela.nome === 'questoes' && tela.aba === 'importar') {
    conteudo = hub();
  } else if (precisaCargo) {
    conteudo = <EscolhaCargo concurso={concurso} aoEscolher={(v) => setPrefConc(concurso.id, { cargo: v })} />;
  } else if (precisaFase) {
    conteudo = (
      <EscolhaFase
        concurso={concurso}
        aoEscolher={(v) => {
          setPrefConc(concurso.id, { fase: v, area: null });
          const f = concurso.fases.find((x) => x.id === v);
          if (!f?.areas?.length) setTela({ nome: 'cronograma', abrir: 'ativo' });
        }}
      />
    );
  } else if (precisaArea) {
    conteudo = (
      <EscolhaArea
        concurso={concurso}
        fase={faseObj}
        aoEscolher={(v) => {
          setPrefConc(concurso.id, { area: v });
          setTela({ nome: 'cronograma', abrir: 'ativo' });
        }}
      />
    );
  } else if (tela.nome === 'dashboard') {
    conteudo = (
      <Dashboard
        ctx={ctx}
        ir={(nome) => setTela({ nome })}
        abrirCrono={(ab) => setTela({ nome: 'cronograma', abrir: ab })}
        estudarConcurso={(id) => { setPrefs({ ativo: id }); setTela({ nome: 'questoes' }); }}
      />
    );
  } else if (tela.nome === 'revisao') {
    conteudo = <Revisao ctx={ctx} abrirFlashcards={() => { setPrefs({ estudarAba: 'flash' }); setTela({ nome: 'mapas' }); }} treinarLei={(id) => { setPrefs({ estudarAba: 'leis' }); setTela({ nome: 'mapas', treinarLei: id }); }} />;
  } else if (tela.nome === 'cronograma' && !concurso.todos) {
    conteudo = <Cronograma key={[concurso.id, fase, area].join('|')} ctx={ctx} voltar={() => setTela({ nome: 'cronograma' })} />;
  } else if (tela.nome === 'conteudo') {
    conteudo = <Conteudo ctx={ctx} />;
  } else if (tela.nome === 'painel') {
    conteudo = <Painel ctx={ctx} />;
  } else if (tela.nome === 'mapas') {
    conteudo = <Estudar key={tela.treinarLei || ''} ctx={ctx} treinarLei={tela.treinarLei} />;
  } else if (tela.nome === 'mapa') {
    conteudo = <Mapa ctx={ctx} disciplina={tela.disciplina} />;
  } else {
    conteudo = hub();
  }

  const ir = (nome) => setTela({ nome });
  const hojeIso = new Date().toLocaleDateString('sv-SE');
  const hojeSeg = Object.values(prefs.tempos?.[hojeIso] || {}).reduce((a, b) => a + b, 0);
  let materiasCrono = [];
  try {
    if (concurso) materiasCrono = disciplinasDo(concurso.id, prefs.concursos?.[concurso.id]?.cargo, fase, area).map((d) => d.nome);
  } catch {
    materiasCrono = [];
  }
  const naInicio = tela.nome === 'dashboard' || tela.nome === 'questoes';
  const naQuestoes = tela.nome === 'questoes';
  const seguindo = (prefs.seguindo || []).filter(getConcurso);
  const oab = [
    { id: 'oab2', icone: '⚖️', nome: '2ª fase OAB', ativo: tela.nome === 'oab2' },
    { id: 'oab1', icone: '📘', nome: '1ª fase OAB', nota: '(em breve)', ativo: tela.nome === 'oab1' },
  ];
  const itensMenu = concurso
    ? [
        { id: 'dashboard', icone: '🏠', nome: 'Início', sempre: true, ativo: ['dashboard', 'revisao', 'estudar-agora'].includes(tela.nome) },
        { id: 'questoes', icone: '📝', nome: 'Questões', sempre: true, ativo: naQuestoes },
        { id: 'cronograma', icone: '📆', nome: 'Cronograma', sempre: true, ativo: tela.nome === 'cronograma' },
        { id: 'calendario', icone: '📅', nome: 'Calendário', ativo: tela.nome === 'calendario' },
        { id: 'conteudo', icone: '📋', nome: 'Conteúdo', ativo: tela.nome === 'conteudo' },
        { id: 'painel', icone: '📊', nome: 'Painel', ativo: tela.nome === 'painel' },
        { id: 'mapas', icone: '📖', nome: 'Estudar', sempre: true, ativo: tela.nome.startsWith('mapa') },
        { id: 'biblioteca', icone: '📚', nome: 'Biblioteca', ativo: tela.nome === 'biblioteca' },
        { id: 'concursos', icone: '🏆', nome: 'Concursos', ativo: tela.nome === 'concursos' || tela.nome === 'ficha' },
        ...oab,
      ]
    : [
        ...(arquivados.length
          ? [
              { id: 'calendario', icone: '📅', nome: 'Calendário', ativo: tela.nome === 'calendario' },
              { id: 'biblioteca', icone: '📚', nome: 'Biblioteca', ativo: tela.nome === 'biblioteca' },
            ]
          : []),
        { id: 'concursos', icone: '🏆', nome: 'Concursos', ativo: !['calendario', 'biblioteca', 'oab2', 'oab1', 'planos'].includes(tela.nome) },
        ...oab,
      ].map((i) => ({ ...i, sempre: true }));

  return (
    <div className="app">
      {!semTopo && (
        <header className="topo">
          <div className="topo-linha" style={{ paddingRight: concurso ? 56 : 0 }}>
            <button className="logo" onClick={() => ir('dashboard')}>EstudaAí</button>
            <span className="sub">Olá, {usuario.nome.split(' ')[0]}</span>
            {usuario.admin && <button className="btn peq" aria-current={tela.nome === 'admin'} onClick={() => setTela({ nome: 'admin' })} title="Painel do administrador: pessoas e acessos" aria-label="Painel do administrador">👑<span className="so-largo"> Admin</span></button>}
            <MenuDivulgar compacto nome={usuario.nome} aoAbrirOpinioes={() => setTela({ nome: 'opinioes', de: tela.nome })} />
            {seguindo.length > 1 && (
              <select aria-label="Concurso ativo" value={prefs.ativo || ''} onChange={(e) => { setPrefs({ ativo: e.target.value }); ir('dashboard'); }} style={{ width: 'auto' }}>
                <option value={TODOS}>Todos os concursos</option>
                {seguindo.map((id) => <option key={id} value={id}>{getConcurso(id).sigla}</option>)}
              </select>
            )}
            {store.getModo() === 'conta' && !usuario.admin && <button className="btn peq" aria-current={tela.nome === 'planos'} onClick={() => verPlanos()} title="Planos: gratuito e completo" aria-label="Planos">💎<span className="so-largo"> Planos</span></button>}
            <button className="btn peq" onClick={alternarCronometro} title="Abrir ou fechar o cronômetro flutuante" aria-label="Cronômetro">⏱<span className="so-largo"> Cronômetro</span></button>
            <button className="btn peq" aria-label={tema === 'escuro' ? 'Usar modo claro' : 'Usar modo escuro'} onClick={() => setPrefs({ tema: tema === 'escuro' ? 'claro' : 'escuro' })}>
              {tema === 'escuro' ? '☀️' : '🌙'}
            </button>
            {store.getModo() !== 'claude' && <button className="btn peq" onClick={() => store.sair().then(iniciar)}>Sair</button>}
          </div>
          <MenuPrincipal ir={ir} itens={itensMenu} />
        </header>
      )}
      <NovaVersao />
      {!semTopo && tela.nome !== 'planos' && <AvisoPlano acesso={acesso} plano={plano} naInicial={['dashboard', 'concursos'].includes(tela.nome)} aoVerPlanos={() => verPlanos()} />}
      {!semTopo && ['dashboard', 'concursos'].includes(tela.nome) && <InstalarApp faixa className="btn pri peq" />}
      {somenteLocal && store.getModo() !== 'conta' && !semTopo && naInicio && <p className="aviso">Respostas salvas apenas neste aparelho.</p>}
      {somenteLocal && store.getModo() === 'conta' && <p className="aviso" role="status">⚠️ Sem conexão com a sua conta. O que você fizer agora fica guardado neste aparelho e sobe sozinho quando a conexão voltar. Não limpe os dados do navegador antes disso.</p>}
      {avisoBanco && !semTopo && <p className="aviso">{avisoBanco}</p>}
      {tela.nome === 'questoes' && tela.msg && <p className="aviso" role="status" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{tela.msg}</p>}
      {!semTopo && bancoOk && (['dashboard', 'concursos'].includes(tela.nome) || (tela.nome === 'cronograma' && !tela.abrir)) && <AvisoArquivar ctx={ctx} />}
      <main><ErroTela chave={tela.nome} aoSair={() => setTela({ nome: 'concursos' })}>{conteudo}</ErroTela></main>
      {!semTopo && <Cronometro materias={materiasCrono} cronogramas={cronogramasParaCrono} hojeSeg={hojeSeg} registrosHoje={prefs.tempos?.[new Date().toLocaleDateString('sv-SE')] || {}} sessoesHoje={prefs.sessoesEstudo?.[new Date().toLocaleDateString('sv-SE')] || []} aoRegistrar={registrarTempo} aoSalvarSessao={registrarSessao} />}
      {!semTopo && <Rodape ir={(n) => setTela({ nome: n })} compacto={tela.nome !== 'dashboard'} />}
      <LeituraFlutuante aoAbrirTela={() => { setPrefs({ estudarAba: 'voz' }); setTela({ nome: 'mapas' }); }} />
      {concurso && !precisaCargo && !precisaFase && <MenuDesempenho questoes={questoes} respostas={respostas} aoAbrirPainel={() => ir('painel')} />}
    </div>
  );
}
