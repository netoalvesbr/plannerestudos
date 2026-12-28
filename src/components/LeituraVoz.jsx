// 🎙️ Leitura em voz alta: a pessoa lê o livro em voz alta e a plataforma transcreve,
// grava o áudio e cronometra só o tempo de leitura de verdade.
//
// Esta tela monta a sessão e mostra o resultado. Quem segura a leitura em andamento é
// src/lib/sessaoLeitura.js, fora do React — por isso trocar de tela, ou recarregar a
// página por acidente, não apaga mais o que já foi lido.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { disciplinasDo } from '../lib/dados.js';
import {
  atualizarLeitura, baixarAudioLeitura, espacoDasLeituras, excluirLeitura, leiturasComAudio, linkAudioLeitura,
  minhasLeituras, resumoLeiturasAnteriores, temposDasLeituras, retirarAudioLeitura, salvarLeitura,
} from '../lib/remoto.js';
import { getModo } from '../lib/store.js';
import * as sessao from '../lib/sessaoLeitura.js';
import SumarioLivro from './SumarioLivro.jsx';
import ConferirAutores from './ConferirAutores.jsx';
import EditorTexto, { Linha, TextoLido } from './EditorTexto.jsx';
import { PADRAO_DITADO, trocarAutor } from '../lib/ditado.js';
import { semMarcas } from '../lib/marcas.js';
import { comParagrafos, juntarTrechosDeTopico, lerTopico, organizarParagrafos, semTopico, textoDoTopico, trechosDoTexto } from '../lib/textoLeitura.js';
import { comecaPorPonto } from '../lib/pontos.js';
import { juntarFaixas } from '../lib/sumario.js';
import { agruparLeituras, capitulosDo, divisaoDaLeitura } from '../lib/divisao.js';
import CampoCapitulo from './CampoCapitulo.jsx';
import ResumoDiario from './ResumoDiario.jsx';
import { TEXTO_GRAVACAO, emMB, suporteGravacao } from '../lib/gravadorAudio.js';
import { CONFIANCA_MINIMA, TEXTO_SUPORTE, contarPalavras, porMinuto, suporteVoz } from '../lib/vozLeitura.js';
import { TIPOS_OBRA, comMinhaObra, juntarObras, obrasDoBanco } from '../lib/obras.js';
import { SoNoCompleto } from './Planos.jsx';

// O áudio da leitura não fica na nuvem: ao guardar, ele é baixado para o aparelho e na conta
// fica só o registro do que foi lido. Estas duas funções cuidam do arquivo baixado.
const limparNomeArq = (t) => String(t || 'voz').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'voz';
const nomeDoAudio = (quando, assunto, ext) => {
  const d = new Date(quando || Date.now());
  const p = (n) => String(n).padStart(2, '0');
  return `leitura-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}h${p(d.getMinutes())}-${limparNomeArq(assunto)}.${ext || 'webm'}`;
};

// Quanto o texto das leituras ocupa. As da lista são medidas de verdade; as mais antigas, que
// não são baixadas, entram pela média de bytes por palavra das que estão na lista.
const NA_LISTA = 30;
const bytesDoTexto = (t) => new TextEncoder().encode(t || '').length;
function espacoDosTextos(lista, anteriores) {
  const bytes = lista.reduce((a, l) => a + bytesDoTexto(l.texto), 0);
  const palavras = lista.reduce((a, l) => a + (l.palavras || 0), 0);
  const media = palavras ? bytes / palavras : 6;
  return { quantidade: lista.length + anteriores.quantidade, bytes: bytes + anteriores.palavras * media };
}
const textoMB = (bytes) => {
  const mb = bytes / 1048576;
  return mb < 0.01 ? 'menos de 0,01 MB' : `${mb.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MB`;
};

function salvarNoAparelho(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // o navegador precisa de um tempo para começar a gravar o arquivo antes de soltarmos o endereço
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const LIMIAR_MIN = 2;
const LIMIAR_MAX = 120;
const ATALHOS_LIMIAR = [3, 6, 10, 20, 30];

const chaveSumario = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const dois = (n) => String(n).padStart(2, '0');
export const fmtTempo = (seg) => {
  const s = Math.max(0, Math.round(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${dois(m)}:${dois(s % 60)}` : `${dois(m)}:${dois(s % 60)}`;
};
const fmtDH = (d) => (d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const horaCurta = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const duvidoso = (t) => typeof t.confianca === 'number' && t.confianca < CONFIANCA_MINIMA;

// Trecho que o navegador ouviu com pouca certeza. Nunca marcamos só pela cor: quem não
// distingue vermelho continua vendo o negrito, o sublinhado ondulado e o sinal ⚠.
const estiloDuvida = {
  color: 'var(--erro)', fontWeight: 700,
  textDecoration: 'underline wavy var(--erro)', textUnderlineOffset: 3,
  background: 'var(--erro-bg)', borderRadius: 4, padding: '0 2px',
};

export default function LeituraVoz({ ctx }) {
  const { concurso, cargo, fase, area, prefs, setPrefs } = ctx;
  const materias = useMemo(
    () => (concurso ? disciplinasDo(concurso.id, cargo, fase, area).map((d) => d.nome) : []),
    [concurso, cargo, fase, area],
  );

  const salvo = prefs.leituraVoz || {};
  const [materia, setMateria] = useState(salvo.materia || materias[0] || '');
  const [assunto, setAssunto] = useState('');
  // sem livro escolhido, abre o último sumário salvo
  const [obra, setObra] = useState(() => salvo.obra || Object.values(prefs.sumarios || {})
    .filter((x) => x?.itens).sort((a, b) => String(b.em || '').localeCompare(String(a.em || '')))[0]?.obra || '');
  // 📚 catálogo de livros e materiais: lista pronta + cadastro do administrador + os da pessoa
  const minhasObras = useMemo(() => prefs.obras || [], [prefs.obras]);
  const [obrasBanco, setObrasBanco] = useState([]);
  const obras = useMemo(() => juntarObras(obrasBanco, minhasObras), [obrasBanco, minhasObras]);
  const [novaObra, setNovaObra] = useState(null); // { titulo, autor, tipo } quando é um livro novo
  useEffect(() => {
    obrasDoBanco().then(({ lista }) => setObrasBanco(lista)).catch(() => setObrasBanco([]));
  }, []);

  // título e capítulo do livro; vazio = descobrir pelo sumário
  const [divisao, setDivisao] = useState({ titulo: salvo.titulo || '', capitulo: salvo.capitulo || '' });
  const [paginaIni, setPaginaIni] = useState('');
  const [paginaFim, setPaginaFim] = useState('');
  const [limiar, setLimiar] = useState(salvo.limiar || 6);
  const [ditado, setDitado] = useState({ ...PADRAO_DITADO, ...(salvo.ditado || {}) });
  const [gravar, setGravar] = useState(salvo.gravar !== false);

  const [st, setSt] = useState(sessao.estado());
  useEffect(() => sessao.assinar(setSt), []);

  const [trechosRev, setTrechosRev] = useState(null);
  const [textoLivre, setTextoLivre] = useState(null);
  const [textoPausa, setTextoPausa] = useState(null); // o texto em correção durante a pausa
  const [abertoAlt, setAbertoAlt] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [urlPreview, setUrlPreview] = useState(null);
  const [urlsHist, setUrlsHist] = useState({});
  const [espaco, setEspaco] = useState(0);
  const [leituras, setLeituras] = useState([]);
  const [anteriores, setAnteriores] = useState(null); // leituras fora da lista: { quantidade, palavras }
  const [tempos, setTempos] = useState([]); // tempo de todas as leituras, para o resumo diário
  const [aberta, setAberta] = useState(null);
  const [editando, setEditando] = useState(null); // { id, texto }
  const [salvandoTexto, setSalvandoTexto] = useState(false);
  const [recuperavel, setRecuperavel] = useState(null);
  const [audioRecuperavel, setAudioRecuperavel] = useState(null);
  const [mudandoCap, setMudandoCap] = useState(null); // { id, titulo, capitulo }
  const [apagado, setApagado] = useState(null); // último tópico apagado: { id, topico, texto, palavras }
  const [ultimoAudio, setUltimoAudio] = useState(null); // { blob, nome, bytes } da leitura recém-guardada
  const [naNuvem, setNaNuvem] = useState([]); // leituras antigas que ainda têm áudio na nuvem
  const [migrando, setMigrando] = useState(null); // { feito, total, fase }


  const fimRef = useRef(null);
  const suporte = useMemo(suporteVoz, []);
  const supGrav = useMemo(suporteGravacao, []);
  const comConta = getModo() === 'conta';

  const carregarHistorico = useCallback(() => {
    minhasLeituras({ limite: NA_LISTA }).then(setLeituras).catch(() => setLeituras([]));
    resumoLeiturasAnteriores(NA_LISTA).then(setAnteriores).catch(() => setAnteriores(null));
    temposDasLeituras().then(setTempos).catch(() => {});
    espacoDasLeituras().then(setEspaco).catch(() => setEspaco(0));
    leiturasComAudio().then(setNaNuvem).catch(() => setNaNuvem([]));
  }, []);
  useEffect(carregarHistorico, [carregarHistorico]);
  const ocupado = useMemo(
    () => (leituras.length && anteriores ? espacoDosTextos(leituras, anteriores) : null),
    [leituras, anteriores],
  );

  useEffect(() => {
    if (st.ativa || st.fase !== 'parado') return;
    const r = sessao.rascunho();
    setRecuperavel(r);
    setAudioRecuperavel(null);
    if (r) sessao.audioDoRascunho(r).then(setAudioRecuperavel);
  }, [st.ativa, st.fase]);

  useEffect(() => {
    if (st.fase !== 'revisando') return;
    setTrechosRev((v) => v || juntarTrechosDeTopico(st.trechos).map((t) => ({ ...t })));
    if (st.audio && !urlPreview) setUrlPreview(URL.createObjectURL(st.audio.blob));
  }, [st.fase, st.trechos, st.audio, urlPreview]);

  useEffect(() => () => { if (urlPreview) URL.revokeObjectURL(urlPreview); }, [urlPreview]);

  useEffect(() => {
    if (st.fase === 'lendo' || st.fase === 'pausa') fimRef.current?.scrollIntoView({ block: 'nearest' });
  }, [st.trechos, st.parcial, st.fase]);

  // pausou na mão: o texto lido até ali abre para correção; ao retomar, volta a ser só leitura
  const podeCorrigir = st.ativa && st.fase === 'manual' && !st.escrevendoFim;
  useEffect(() => {
    setTextoPausa(podeCorrigir && sessao.estado().trechos.length ? organizarParagrafos('', sessao.estado().trechos) : null);
  }, [podeCorrigir]);
  const corrigirNaPausa = (novo) => {
    setTextoPausa(novo);
    sessao.trocarTexto(novo);
  };

  // ----- sumário do livro -----
  const escolherDoSumario = ({ titulo, ini, fim, divisao: d }) => {
    setAssunto(titulo);
    if (d) setDivisao({ titulo: d.titulo, capitulo: d.capitulo });
    setPaginaIni(ini);
    setPaginaFim(fim);
  };

  // com sumário, o capítulo é descoberto a cada leitura; escrito à mão, vale até a pessoa mudar
  const temLista = (livro) => capitulosDo(prefs.sumarios?.[chaveSumario(livro)]?.itens).length > 0;

  // ----- começar -----
  const comecar = async () => {
    setErro(null);
    setAviso(null);
    if (!suporte.ok || !ctx.acesso.completo) return;
    if (!materia) {
      setErro('Escolha a matéria antes de começar.');
      return;
    }
    // livro digitado na hora: entra na lista da pessoa para a próxima vez
    let obraEscolhida = obra;
    if (novaObra) {
      if (!novaObra.titulo.trim()) {
        setErro('Escreva o nome do livro ou escolha um da lista.');
        return;
      }
      obraEscolhida = novaObra.titulo.trim();
      setPrefs({ obras: comMinhaObra(minhasObras, novaObra) });
      setObra(obraEscolhida);
      setNovaObra(null);
    }
    setTrechosRev(null);
    setTextoLivre(null);
    if (urlPreview) URL.revokeObjectURL(urlPreview);
    setUrlPreview(null);
    setUltimoAudio(null);
    setPrefs({ leituraVoz: { materia, obra: obraEscolhida, ...(temLista(obraEscolhida) ? { titulo: '', capitulo: '' } : divisao), limiar, gravar, ditado } });
    await sessao.iniciar({
      concursoId: concurso?.todos ? null : concurso?.id, materia, assunto, obra: obraEscolhida, ...divisao, paginaIni, paginaFim,
      ...ajustes(),
    });
  };
  const ajustes = () => ({
    limiar: Math.min(LIMIAR_MAX, Math.max(LIMIAR_MIN, Number(limiar) || 6)),
    gravar: gravar && supGrav.ok,
    ditado,
  });

  // ----- continuar uma leitura que já existe -----
  const abrirSessao = async (cfg, anterior) => {
    setErro(null);
    setAviso(null);
    setApagado(null);
    setTrechosRev(null);
    setTextoLivre(null);
    setEditando(null);
    setAberta(null);
    if (urlPreview) URL.revokeObjectURL(urlPreview);
    setUrlPreview(null);
    setUltimoAudio(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await sessao.iniciar({ ...cfg, ...ajustes() }, anterior);
  };
  const cfgDe = (l) => ({
    concursoId: l.concurso_id, materia: l.materia, assunto: l.assunto || '', obra: l.obra || '',
    titulo: l.titulo || '', capitulo: l.capitulo || '', paginaIni: l.pagina_ini || '', paginaFim: l.pagina_fim || '',
  });
  // A cópia deste aparelho é gravada a cada 2 segundos e a da conta, a cada 30: se a página
  // fechou no meio, o fim da leitura só está aqui.
  const textoDaLeitura = (l) => {
    if (recuperavel?.idRemoto !== l.id) return comParagrafos(l.texto);
    const daConta = (l.texto || '').trim().replace(/[.…]+$/, '');
    const daqui = sessao.textoCorrido(recuperavel.trechos);
    return daqui.length > daConta.length && daqui.startsWith(daConta) ? organizarParagrafos('', recuperavel.trechos) : comParagrafos(l.texto);
  };
  // o texto da leitura foi mudado aqui: a cópia antiga não pode voltar por cima
  const esquecerRascunho = (l) => {
    if (recuperavel?.idRemoto !== l.id) return;
    sessao.limparRascunho();
    setRecuperavel(null);
  };
  const baixarAudioAnterior = () => {
    if (audioRecuperavel) salvarNoAparelho(audioRecuperavel.blob, nomeDoAudio(recuperavel.inicio, recuperavel.cfg?.assunto || recuperavel.cfg?.materia, audioRecuperavel.ext));
  };
  const continuar = (l) => {
    if (recuperavel && recuperavel.idRemoto !== l.id && !window.confirm('Há uma leitura não finalizada no alto desta tela. Se você continuar esta aqui, aquela será descartada deste aparelho. Continuar mesmo assim?')) return;
    if (recuperavel?.idRemoto === l.id) baixarAudioAnterior();
    abrirSessao(cfgDe(l), sessao.continuacaoDe(l, textoDaLeitura(l)));
  };
  const continuarRascunho = () => {
    baixarAudioAnterior();
    abrirSessao(recuperavel.cfg || {}, sessao.continuacaoDoRascunho(recuperavel));
  };

  // ----- apagar um tópico ou ler de novo -----
  const gravarTexto = async (l, texto) => {
    const palavrasNovas = contarPalavras(texto);
    await atualizarLeitura(l.id, {
      materia: l.materia, assunto: l.assunto, obra: l.obra, paginaIni: l.pagina_ini, paginaFim: l.pagina_fim,
      texto, palavras: palavrasNovas, segundos: l.segundos,
    });
    esquecerRascunho(l);
    setLeituras((v) => v.map((x) => (x.id === l.id ? { ...x, texto, palavras: palavrasNovas } : x)));
  };
  const apagarTopico = async (l, i) => {
    const antes = textoDaLeitura(l);
    const r = semTopico(antes, i);
    if (!r) return;
    setErro(null);
    try {
      await gravarTexto(l, r.texto);
      setApagado({ id: l.id, topico: r.titulo, texto: antes, palavras: r.palavras });
    } catch (e) {
      setErro(e.message);
    }
  };
  const desfazerApagar = async (l) => {
    try {
      await gravarTexto(l, apagado.texto);
      setApagado(null);
    } catch (e) {
      setErro(e.message);
    }
  };
  // Leitura nova, já com o nome do tópico. O antigo só sai quando a nova for guardada: se
  // algo der errado no meio, nada se perde.
  const lerDeNovo = (l, titulo) => {
    if (recuperavel && !window.confirm('Há uma leitura não finalizada no alto desta tela. Começar outra descarta aquela deste aparelho. Começar mesmo assim?')) return;
    const d = divisaoDaLeitura(l, prefs.sumarios);
    abrirSessao(
      { ...cfgDe(l), titulo: d?.titulo || '', capitulo: d?.capitulo || '', relendo: { id: l.id, titulo } },
      { trechos: trechosDoTexto(titulo) },
    );
  };
  const tirarTopicoAntigo = async ({ id, titulo }) => {
    const l = leituras.find((x) => x.id === id);
    if (!l) return false;
    const texto = comParagrafos(l.texto);
    const i = texto.split(/\n\s*\n/).map(lerTopico).filter(Boolean).findIndex((t) => textoDoTopico(t) === titulo);
    const r = i >= 0 && semTopico(texto, i);
    if (!r) return false;
    if (r.texto) await gravarTexto(l, r.texto);
    else await excluirLeitura(l.id, l.audio || null);
    return true;
  };

  const salvarCapitulo = async (l) => {
    try {
      const { titulo, capitulo } = mudandoCap;
      await atualizarLeitura(l.id, {
        materia: l.materia, assunto: l.assunto, obra: l.obra, paginaIni: l.pagina_ini, paginaFim: l.pagina_fim,
        texto: l.texto, palavras: l.palavras, segundos: l.segundos, titulo, capitulo,
      });
      setLeituras((v) => v.map((x) => (x.id === l.id ? { ...x, titulo, capitulo } : x)));
      setMudandoCap(null);
    } catch (e) {
      setErro(e.message);
    }
  };

  // ----- revisão -----
  const trechos = trechosRev || st.trechos;
  const textoFinal = textoLivre != null ? textoLivre : organizarParagrafos('', trechos);
  const palavras = contarPalavras(textoFinal);
  const ritmo = porMinuto(palavras, st.segLidos);
  const segPausado = (st.pausas || []).reduce((a, p) => a + p.segundos, 0);
  const duvidas = trechos.filter(duvidoso).length;
  const correcoesDitado = trechos.flatMap((t) => t.correcoes || []);
  const autores = sessao.autoresDa(trechos);

  // A pessoa aceitou a sugestão de nome: troca no texto corrido e em cada trecho.
  const trocarNomeAutor = (de, para) => {
    setTrechosRev((v) => (v || st.trechos).map((t) => ({ ...t, texto: trocarAutor(t.texto, de, para) })));
    setTextoLivre((v) => (v == null ? v : trocarAutor(v, de, para)));
  };

  const trocarTrecho = (i, novo) => {
    setTrechosRev((v) => v.map((t, j) => (j === i ? { ...t, texto: novo, confianca: 1 } : t)));
    setAbertoAlt(null);
  };

  const guardar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const dados = {
        concursoId: st.cfg.concursoId, materia: st.cfg.materia, assunto: st.cfg.assunto,
        obra: st.cfg.obra, titulo: st.cfg.titulo, capitulo: st.cfg.capitulo, paginaIni: st.cfg.paginaIni, paginaFim: st.cfg.paginaFim,
        texto: textoFinal, palavras, segundos: st.segLidos, dias: st.dias,
      };
      // Durante a leitura o texto já foi sendo gravado; aqui só concluímos.
      // O áudio NÃO vai para a nuvem: na conta fica só o registro do que foi lido.
      if (st.idRemoto) await atualizarLeitura(st.idRemoto, dados);
      else await salvarLeitura({ ...dados, audio: null });
      // Com o registro salvo, o áudio é baixado sozinho para este aparelho. Guardamos o arquivo
      // na tela até a próxima leitura, para a pessoa poder baixar de novo se o navegador barrar.
      const trocouTopico = st.cfg.relendo ? await tirarTopicoAntigo(st.cfg.relendo).catch(() => false) : null;
      let audioBaixado = null;
      if (st.audio?.blob) {
        audioBaixado = { blob: st.audio.blob, bytes: st.audio.bytes || st.audio.blob.size, nome: nomeDoAudio(st.inicio, st.cfg.assunto || st.cfg.materia, st.audio.ext) };
        try { salvarNoAparelho(audioBaixado.blob, audioBaixado.nome); } catch { /* o botão "Baixar de novo" fica na tela */ }
      }
      setUltimoAudio(audioBaixado);
      // as páginas desta leitura entram no progresso do sumário do livro
      const sum = (prefs.sumarios || {})[chaveSumario(st.cfg.obra)];
      const pi = Number(st.cfg.paginaIni);
      const pf = Number(st.cfg.paginaFim) || pi;
      if (sum && pi > 0 && pf >= pi) {
        setPrefs({ sumarios: { ...prefs.sumarios, [chaveSumario(st.cfg.obra)]: { ...sum, lidas: juntarFaixas([...(sum.lidas || []), [pi, pf]]), lidasEm: new Date().toISOString() } } });
      }
      let baixa = null;
      // numa leitura continuada, só o tempo e as palavras de agora entram nas estatísticas
      const segNovos = Math.max(0, st.segLidos - (st.segAntes || 0));
      if (segNovos >= 1) {
        ctx.registrarTempo?.(st.cfg.materia, segNovos);
        baixa = ctx.registrarSessao?.({
          materia: st.cfg.materia,
          tema: [st.cfg.assunto, st.cfg.obra].filter(Boolean).join(' · ') || 'Leitura em voz alta',
          paginaIni: st.cfg.paginaIni, paginaFim: st.cfg.paginaFim,
          seg: segNovos, hora: horaCurta(Date.now()), horaInicio: horaCurta(st.inicio),
          origem: 'leitura', palavras: Math.max(0, palavras - (st.original?.palavras || 0)), cronogramaK: null,
        });
      }
      setAviso(
        `✓ Leitura guardada: ${fmtTempo(st.segLidos)}, ${palavras} palavras`
        + (audioBaixado ? `. O áudio de ${emMB(audioBaixado.bytes)} MB foi baixado para este aparelho (pasta de downloads) e não fica guardado na nuvem` : '') + '.'
        + (trocouTopico ? ` O tópico antigo (${st.cfg.relendo.titulo}) saiu da leitura anterior.` : '')
        + (trocouTopico === false ? ' ⚠ Não achei o tópico antigo para tirar; confira a leitura anterior.' : '')
        + (baixa?.achou ? ' O bloco do cronograma recebeu baixa.' : '')
        // A leitura com gravação ligada que termina sem áudio precisa dizer isso em voz alta:
        // ficar sabendo depois, quando se vai ouvir, é tarde.
        + (!st.audio && st.cfg?.gravar ? ' ⚠️ A gravação estava ligada e nenhum áudio foi gerado — o texto está salvo, o áudio não. Confira a permissão do microfone antes da próxima leitura.' : ''),
      );
      sessao.concluir();
      setTrechosRev(null);
      setTextoLivre(null);
      setAssunto('');
      if (temLista(st.cfg.obra)) setDivisao({ titulo: '', capitulo: '' });
      carregarHistorico();
    } catch (e) {
      setErro(e.message);
    }
    setSalvando(false);
  };

  const descartar = () => {
    if (!window.confirm(st.original
      ? 'Descartar o que você leu agora? A leitura volta a ficar como estava antes de continuar.'
      : 'Descartar esta leitura? O texto e o áudio serão perdidos.')) return;
    sessao.descartar();
    setTrechosRev(null);
    setTextoLivre(null);
    if (urlPreview) URL.revokeObjectURL(urlPreview);
    setUrlPreview(null);
    setAviso('Leitura descartada.');
  };

  const baixarAudio = () => {
    if (!st.audio || !urlPreview) return;
    const a = document.createElement('a');
    a.href = urlPreview;
    a.download = nomeDoAudio(st.inicio, st.cfg.assunto || st.cfg.materia, st.audio.ext);
    a.click();
  };

  // Leituras antigas: baixa todos os áudios que ainda estão na nuvem e, só depois de a pessoa
  // confirmar que os arquivos chegaram, tira-os de lá. O registro e o texto de cada leitura ficam.
  const baixarETirarDaNuvem = async () => {
    if (migrando || !naNuvem.length) return;
    setErro(null);
    setAviso(null);
    const baixados = [];
    const falhas = [];
    setMigrando({ feito: 0, total: naNuvem.length, fase: 'baixando' });
    for (let i = 0; i < naNuvem.length; i++) {
      const l = naNuvem[i];
      try {
        const blob = await baixarAudioLeitura(l.audio);
        // arquivo vazio ou cortado não conta como baixado: esse áudio continua na nuvem
        if (!blob.size || (l.audio_bytes && blob.size < l.audio_bytes * 0.98)) throw new Error('arquivo incompleto');
        salvarNoAparelho(blob, nomeDoAudio(l.criado_em, l.assunto || l.materia, String(l.audio).split('.').pop()));
        baixados.push(l);
        await esperar(900); // um de cada vez, para o navegador não barrar vários downloads juntos
      } catch (e) {
        falhas.push(`${fmtDH(l.criado_em)}: ${e.message}`);
      }
      setMigrando({ feito: i + 1, total: naNuvem.length, fase: 'baixando' });
    }
    if (!baixados.length) {
      setMigrando(null);
      setErro(`Nenhum áudio foi baixado, então nada foi apagado. ${falhas[0] || ''}`);
      return;
    }
    const ok = window.confirm(
      `${baixados.length} ${baixados.length === 1 ? 'áudio foi baixado' : 'áudios foram baixados'} para a pasta de downloads deste aparelho.\n\n`
      + 'ANTES de continuar, abra a pasta e confira se os arquivos estão lá. Se o navegador perguntou se podia baixar vários arquivos, é preciso ter permitido.\n\n'
      + 'Apagar esses áudios da nuvem agora? Isso não pode ser desfeito. O registro e o texto de cada leitura continuam guardados.',
    );
    if (!ok) {
      setMigrando(null);
      setAviso('Os áudios continuam guardados na nuvem. Nada foi apagado.');
      return;
    }
    let tirados = 0;
    setMigrando({ feito: 0, total: baixados.length, fase: 'apagando' });
    for (const l of baixados) {
      try {
        await retirarAudioLeitura(l.id, l.audio);
        tirados++;
      } catch (e) {
        falhas.push(`${fmtDH(l.criado_em)}: ${e.message}`);
      }
      setMigrando({ feito: tirados, total: baixados.length, fase: 'apagando' });
    }
    setMigrando(null);
    setUrlsHist({});
    carregarHistorico();
    setAviso(`✓ ${tirados} ${tirados === 1 ? 'áudio saiu' : 'áudios saíram'} da nuvem. Os registros das leituras continuam aqui.`);
    if (falhas.length) setErro(`${falhas.length} ${falhas.length === 1 ? 'áudio ficou' : 'áudios ficaram'} na nuvem por erro (${falhas[0]}). Tente de novo.`);
  };

  const apagar = async (l) => {
    if (!window.confirm('Apagar esta leitura? O texto e o áudio gravado serão perdidos, e o tempo dela sai do resumo diário.')) return;
    try {
      await excluirLeitura(l.id, l.audio || null);
      setLeituras((v) => v.filter((x) => x.id !== l.id));
      setEspaco((v) => Math.max(0, v - (l.audio_bytes || 0)));
      temposDasLeituras().then(setTempos).catch(() => {});
    } catch (e) {
      setErro(e.message);
    }
  };

  // corrigir o texto de uma leitura já guardada
  const salvarTextoEditado = async (l) => {
    setSalvandoTexto(true);
    setErro(null);
    try {
      await gravarTexto(l, editando.texto.trim());
      setApagado(null);
      setEditando(null);
      setAberta(l.id);
      setAviso('✓ Texto da leitura corrigido e salvo.');
    } catch (e) {
      setErro(e.message);
    }
    setSalvandoTexto(false);
  };

  // palavra que o revisor não conhecia e a pessoa disse que está certa: não aponta mais
  const aprender = (p) => setPrefs({ palavrasCertas: [...new Set([...(prefs.palavrasCertas || []), p.toLowerCase()])].slice(-500) });

  const ouvir = async (l) => {
    if (urlsHist[l.id]) return;
    try {
      const url = await linkAudioLeitura(l.audio);
      setUrlsHist((v) => ({ ...v, [l.id]: url }));
    } catch (e) {
      setErro(`Não foi possível abrir o áudio: ${e.message}`);
    }
  };

  // ----- tela -----
  if (!suporte.ok) {
    return (
      <div>
        <h2>🎙️ Leitura em voz alta</h2>
        <p className="aviso" role="alert">✗ {TEXTO_SUPORTE[suporte.motivo]}</p>
        <p className="sub">
          A ideia é simples: você lê o livro em voz alta, a plataforma escreve o que você leu,
          grava o áudio para você ouvir depois e cronometra só o tempo de leitura de verdade.
        </p>
      </div>
    );
  }

  const lendo = st.fase === 'lendo';
  const emPausa = st.fase === 'pausa';
  const pausadoNaMao = st.fase === 'manual';
  const ativo = st.ativa;
  const revisando = st.fase === 'revisando';
  // plano gratuito: não começa leitura nova, mas termina a que já estava em andamento e continua
  // abrindo, copiando e apagando as que guardou antes
  const bloqueado = !ctx.acesso.completo && !ativo && !revisando;
  const montando = !ativo && !revisando && !bloqueado;
  const segSalvo = st.salvoEm ? Math.round((Date.now() - st.salvoEm) / 1000) : null;

  // plano completo e nenhuma leitura em andamento: dá para continuar ou reler
  const podeLer = montando;
  const cartao = (l) => (
        <div className="card" key={l.id}>
          <div className="linha entre">
            <b>{l.materia || 'Sem matéria'}{l.assunto ? ` · ${l.assunto}` : ''}</b>
            <span className="sub peq">{fmtDH(l.criado_em)}</span>
          </div>
          <p className="sub peq" style={{ margin: '4px 0' }}>
            {fmtTempo(l.segundos)} de leitura · {l.palavras} palavras
            {l.segundos ? ` · ${porMinuto(l.palavras, l.segundos)} palavras por minuto` : ''}
            {l.obra ? ` · ${l.obra}` : ''}
            {l.pagina_ini || l.pagina_fim ? ` · páginas ${l.pagina_ini || '?'} a ${l.pagina_fim || '?'}` : ''}
            {l.audio ? ` · 🔊 áudio de ${emMB(l.audio_bytes)} MB na nuvem` : ''}
          </p>
          {urlsHist[l.id] && (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <audio controls autoPlay src={urlsHist[l.id]} style={{ width: '100%', margin: '6px 0' }} />
          )}
          {apagado?.id === l.id && (
            <p className="aviso" role="status" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>
              ✓ Apaguei “{apagado.topico}” ({apagado.palavras} palavra{apagado.palavras === 1 ? '' : 's'}).{' '}
              <button className="btn peq" onClick={() => desfazerApagar(l)}>↩ Desfazer</button>
            </p>
          )}
          <div className="linha">
            {podeLer && <button className="btn peq pri" onClick={() => continuar(l)}>▶️ Continuar a leitura</button>}
            {l.audio && !urlsHist[l.id] && <button className="btn peq" onClick={() => ouvir(l)}>🔊 Ouvir</button>}
            {l.audio && urlsHist[l.id] && <a className="btn peq" href={urlsHist[l.id]} download>⬇️ Baixar</a>}
            <button className="btn peq" onClick={() => setAberta(aberta === l.id ? null : l.id)} aria-expanded={aberta === l.id}>
              {aberta === l.id ? 'Esconder o texto' : 'Ver o texto lido'}
            </button>
            <button className="btn peq" onClick={() => { setEditando({ id: l.id, texto: textoDaLeitura(l) }); setAberta(null); }}
              disabled={editando?.id === l.id}>✏️ Editar o texto</button>
            <button className="btn peq" onClick={() => navigator.clipboard?.writeText(semMarcas(l.texto || ''))}>📋 Copiar</button>
            <button className="btn peq" aria-expanded={mudandoCap?.id === l.id}
              onClick={() => { const d = divisaoDaLeitura(l, prefs.sumarios); setMudandoCap(mudandoCap?.id === l.id ? null : { id: l.id, titulo: d?.titulo || '', capitulo: d?.capitulo || '' }); }}>🗂 Capítulo</button>
            <button className="btn peq perigo" onClick={() => apagar(l)}>Apagar</button>
          </div>
          {mudandoCap?.id === l.id && (
            <div className="filtros" style={{ marginTop: 10, alignItems: 'end' }}>
              <CampoCapitulo itens={(prefs.sumarios?.[chaveSumario(l.obra)])?.itens} titulo={mudandoCap.titulo} capitulo={mudandoCap.capitulo}
                aoMudar={(d) => setMudandoCap({ id: l.id, ...d })} />
              <div className="linha">
                <button className="btn pri" onClick={() => salvarCapitulo(l)}>Salvar</button>
                <button className="btn" onClick={() => setMudandoCap(null)}>Cancelar</button>
              </div>
            </div>
          )}
          {aberta === l.id && editando?.id !== l.id && (
            <div style={{ marginTop: 10 }}>
              <TextoLido key={l.texto} texto={textoDaLeitura(l)} vazio="Esta leitura foi guardada sem texto."
                acoes={(i, titulo) => (
                  <div className="linha" style={{ gap: 6, margin: '8px 0' }}>
                    {podeLer && <button className="btn peq" onClick={() => lerDeNovo(l, titulo)} title="Começa uma leitura nova deste tópico. O texto antigo sai quando você guardar a nova.">🔁 Ler este tópico de novo</button>}
                    <button className="btn peq perigo" onClick={() => apagarTopico(l, i)}>🗑️ Apagar este tópico</button>
                  </div>
                )} />
            </div>
          )}
          {editando?.id === l.id && (
            <div style={{ marginTop: 10 }}>
              <EditorTexto valor={editando.texto} aoMudar={(t) => setEditando({ id: l.id, texto: t })}
                aoSalvar={() => salvarTextoEditado(l)} aoCancelar={() => setEditando(null)} salvando={salvandoTexto}
                palavrasCertas={prefs.palavrasCertas} aoAprender={aprender} />
            </div>
          )}
        </div>
  );
  const grupos = agruparLeituras(leituras, prefs.sumarios);
  const temCapitulo = grupos.some((g) => g.chave !== 'sem');

  return (
    <div>
      <h2>🎙️ Leitura em voz alta</h2>
      <p className="sub">
        Leia o livro em voz alta. A plataforma escreve o que você lê, grava o áudio para você
        ouvir depois e conta o tempo. Depois de {st.cfg?.limiar || limiar} segundos em silêncio
        ela entende que você parou e pausa sozinha; quando você volta a ler, retoma.
        Diga a pontuação em voz alta ("vírgula", "dois pontos", "abre parêntese") e ela escreve o sinal.
      </p>

      {!ativo && !revisando && <ResumoDiario tempos={tempos} />}

      {bloqueado && (
        <SoNoCompleto ctx={ctx} motivo="voz">
          {leituras.length > 0 && <p className="sub">As suas leituras anteriores continuam aqui embaixo: dá para abrir, copiar e apagar.</p>}
          {recuperavel && (
            <p>
              Há também um texto não finalizado neste aparelho.{' '}
              <button className="btn peq" onClick={() => navigator.clipboard?.writeText(semMarcas(recuperavel.trechos.map((t) => t.texto).join(' ')))}>📋 Copiar o texto</button>
            </p>
          )}
        </SoNoCompleto>
      )}

      {recuperavel && montando && (
        <div className="card" style={{ borderColor: 'var(--alerta)', borderWidth: 2 }}>
          <b>Você tem uma leitura não finalizada</b>
          <p className="sub peq" style={{ margin: '4px 0' }}>
            {recuperavel.cfg?.materia || 'Sem matéria'} ·{' '}
            {contarPalavras(recuperavel.trechos.map((t) => t.texto).join(' '))} palavras ·{' '}
            {fmtTempo(recuperavel.segLidos || 0)} · de {fmtDH(recuperavel.em)}
          </p>
          <div className="linha">
            <button className="btn pri" onClick={continuarRascunho}>▶️ Continuar a leitura</button>
            <button className="btn" onClick={() => { sessao.recuperar(recuperavel, audioRecuperavel); setRecuperavel(null); }}>
              Conferir e guardar
            </button>
            {audioRecuperavel && <button className="btn" onClick={baixarAudioAnterior}>⬇️ Baixar o áudio</button>}
            <button className="btn" onClick={() => {
              if (!window.confirm('Descartar esta cópia que ficou no aparelho?')) return;
              sessao.limparRascunho();
              setRecuperavel(null);
            }}>Descartar</button>
          </div>
          <p className="sub peq" style={{ marginBottom: 0 }}>
            {audioRecuperavel
              ? `O texto e o áudio (${emMB(audioRecuperavel.bytes)} MB) ficaram guardados neste aparelho. Ao continuar, o áudio até aqui é baixado e a gravação recomeça em outro arquivo.`
              : 'O texto foi guardado automaticamente. O áudio daquela sessão não pôde ser recuperado.'}
            {leituras.some((l) => l.id === recuperavel.idRemoto) && ' Ela também aparece em Leituras anteriores. Se você já corrigiu o texto por lá, continue por lá.'}
          </p>
        </div>
      )}

      {montando && (
        <div className="card">
          <div className="filtros">
            <label className="campo">Matéria *
              {materias.length
                ? (
                  <select value={materia} onChange={(e) => setMateria(e.target.value)}>
                    <option value="">Escolha…</option>
                    {materias.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                )
                : <input type="text" value={materia} onChange={(e) => setMateria(e.target.value)} placeholder="Ex.: Direito Constitucional" />}
            </label>
            <label className="campo">Livro ou material
              <select
                value={novaObra ? '__novo' : obra}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '__novo') {
                    setNovaObra({ titulo: '', autor: '', tipo: 'livro' });
                    return;
                  }
                  setNovaObra(null);
                  setObra(v);
                }}
              >
                <option value="">Escolha…</option>
                {Object.entries(TIPOS_OBRA).map(([k, t]) => {
                  const doTipo = obras.filter((o) => (o.tipo || 'outro') === k);
                  if (!doTipo.length) return null;
                  return (
                    <optgroup key={k} label={`${t.icone} ${t.rotulo}`}>
                      {doTipo.map((o) => (
                        <option key={o.id} value={o.titulo}>
                          {o.titulo}{o.autor ? ` — ${o.autor}` : ''}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
                <option value="__novo">➕ Outro livro (digitar)</option>
              </select>
            </label>
            <label className="campo">Assunto
              <input type="text" value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder="Ex.: Controle de constitucionalidade" />
            </label>
            <CampoCapitulo itens={prefs.sumarios?.[chaveSumario(obra)]?.itens} {...divisao} aoMudar={setDivisao} />
            <label className="campo">Página inicial
              <input type="text" inputMode="numeric" value={paginaIni} onChange={(e) => setPaginaIni(e.target.value)} />
            </label>
            <label className="campo">Página final
              <input type="text" inputMode="numeric" value={paginaFim} onChange={(e) => setPaginaFim(e.target.value)} />
            </label>
          </div>

          {novaObra && (
            <div className="filtros" style={{ marginTop: 4 }}>
              <label className="campo">Nome do livro novo *
                <input
                  type="text"
                  value={novaObra.titulo}
                  onChange={(e) => setNovaObra((v) => ({ ...v, titulo: e.target.value }))}
                  placeholder="Ex.: Manual de Direito Constitucional"
                />
              </label>
              <label className="campo">Autor
                <input
                  type="text"
                  value={novaObra.autor}
                  onChange={(e) => setNovaObra((v) => ({ ...v, autor: e.target.value }))}
                  placeholder="Ex.: Eduardo dos Santos"
                />
              </label>
              <label className="campo">Tipo
                <select value={novaObra.tipo} onChange={(e) => setNovaObra((v) => ({ ...v, tipo: e.target.value }))}>
                  {Object.entries(TIPOS_OBRA).map(([k, t]) => <option key={k} value={k}>{t.icone} {t.rotulo}</option>)}
                </select>
              </label>
              <p className="sub peq" style={{ gridColumn: '1 / -1', margin: 0 }}>
                Este livro fica guardado na sua lista para as próximas leituras.
              </p>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--borda)', marginTop: 12, paddingTop: 12 }}>
            <label className="campo" htmlFor="limiar">Pausar sozinho depois de quantos segundos em silêncio</label>
            <div className="linha" style={{ gap: 6, flexWrap: 'wrap' }}>
              <input
                id="limiar"
                type="number"
                min={LIMIAR_MIN}
                max={LIMIAR_MAX}
                value={limiar}
                onChange={(e) => setLimiar(e.target.value)}
                onBlur={() => setLimiar(Math.min(LIMIAR_MAX, Math.max(LIMIAR_MIN, Number(limiar) || 6)))}
                style={{ width: 90 }}
              />
              <span className="sub peq">segundos</span>
              {ATALHOS_LIMIAR.map((n) => (
                <button
                  key={n}
                  type="button"
                  className="btn peq"
                  aria-pressed={Number(limiar) === n}
                  onClick={() => setLimiar(n)}
                  style={Number(limiar) === n ? { background: 'var(--pri)', color: 'var(--pri-txt)', borderColor: 'var(--pri)' } : undefined}
                >
                  {n}s
                </button>
              ))}
            </div>
            <p className="sub peq" style={{ margin: '4px 0 0' }}>
              Entre {LIMIAR_MIN} e {LIMIAR_MAX} segundos. Valor baixo pausa nas respiradas entre
              frases; valor alto demora a perceber que você parou.
            </p>
          </div>

          <div style={{ borderTop: '1px solid var(--borda)', marginTop: 12, paddingTop: 12 }}>
            <b>✍️ Como escrever o que você dita</b>
            <p className="sub peq" style={{ margin: '2px 0 6px' }}>
              Você fala o sinal, a plataforma escreve o sinal — não a palavra.
            </p>
            {[
              { k: 'pontuacao', t: 'Pontuação ditada', d: 'Diga "vírgula", "dois pontos", "abre parêntese", "aspas", "travessão", "ponto final" ou "novo parágrafo" e sai o sinal. "A vírgula separa orações" continua escrito por extenso.' },
              { k: 'juridico', t: 'Forma jurídica (inciso em romano)', d: '"artigo 5 inciso 40" vira "artigo 5º, inciso XL"; "parágrafo segundo" vira "§ 2º"; "letra a" vira "a)"; "alínea A" vira "alínea a".' },
              { k: 'pontos', t: 'Pontos da lista em destaque', d: '"número um" vira "I –", "primeiro" e "letra a" ganham destaque: negrito, sublinhado e um parágrafo para cada ponto. "O número um", "primeiro turno" e "segundo Kelsen" continuam como texto comum.' },
              { k: 'autores', t: 'Nomes de autores em negrito', d: 'Conserta a grafia pela lista interna (Pinto Ferreira, Uadi Lammêgo Bulos, Herbert Hart…), deixa o nome em negrito e, no fim, confere na internet os nomes que não conhece.' },
            ].map(({ k, t, d }) => (
              <div key={k} style={{ marginBottom: 6 }}>
                <label className="linha" style={{ gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={ditado[k] !== false} style={{ width: 'auto', minHeight: 0 }}
                    onChange={(e) => setDitado((v) => ({ ...v, [k]: e.target.checked }))} />
                  <b>{t}</b>
                </label>
                <p className="sub peq" style={{ margin: '2px 0 0 26px' }}>{d}</p>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--borda)', marginTop: 12, paddingTop: 12 }}>
            {supGrav.ok ? (
              <>
                <label className="linha" style={{ gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={gravar} onChange={(e) => setGravar(e.target.checked)} style={{ width: 'auto', minHeight: 0 }} />
                  <b>🔊 Gravar o áudio da leitura</b>
                </label>
                <p className="sub peq" style={{ margin: '4px 0 0' }}>
                  Quando você guarda a leitura, o áudio é baixado sozinho para este aparelho e não fica na nuvem: na plataforma fica só o registro do que você leu. Uma hora ocupa perto de 15 MB, e o silêncio das pausas não entra.
                </p>
              </>
            ) : <p className="sub peq" style={{ margin: 0 }}>✗ {TEXTO_GRAVACAO[supGrav.motivo]}</p>}
          </div>
        </div>
      )}

      {montando && obras.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>📚 Escolha o material</h3>
          <p className="sub peq" style={{ marginTop: 0 }}>
            Clique no material que você vai ler. O microfone só liga quando você clicar em
            <b> Começar a ler</b>.
          </p>
          <div className="filtros">
            {obras.map((o) => {
              const t = TIPOS_OBRA[o.tipo] || TIPOS_OBRA.outro;
              const escolhido = !novaObra && obra === o.titulo;
              return (
                <button
                  key={o.id}
                  type="button"
                  className="btn"
                  onClick={() => { setObra(o.titulo); setNovaObra(null); }}
                  aria-pressed={escolhido}
                  style={{
                    textAlign: 'left', display: 'block', width: '100%', height: 'auto', padding: '10px 12px',
                    ...(escolhido ? { borderColor: 'var(--pri)', borderWidth: 2 } : null),
                  }}
                  title={`Escolher ${o.titulo}`}
                >
                  <b>{escolhido ? '✓ ' : ''}{t.icone} {o.titulo}</b>
                  <span className="sub peq" style={{ display: 'block' }}>
                    {o.autor || t.rotulo}{o.origem === 'minha' ? ' · seu cadastro' : ''}
                  </span>
                </button>
              );
            })}
          </div>
          {obra && !novaObra && (
            <div style={{ borderTop: '1px solid var(--borda)', marginTop: 12, paddingTop: 12 }}>
              <p style={{ margin: '0 0 8px' }} role="status">
                Você vai ler <b>{obra}</b>{materia ? <> em <b>{materia}</b></> : ' — falta escolher a matéria, no alto da tela'}.
              </p>
              <button className="btn pri" disabled={!materia} onClick={comecar}>🎙️ Começar a ler</button>
            </div>
          )}
        </div>
      )}

      {montando && (
        <SumarioLivro
          obra={obra}
          setObra={setObra}
          sumarios={prefs.sumarios || {}}
          setPrefs={setPrefs}
          aoEscolher={escolherDoSumario}
        />
      )}

      {(erro || st.erro) && <p className="aviso" role="alert" style={{ background: 'var(--erro-bg)', color: 'var(--erro)' }}>✗ {erro || st.erro}</p>}
      {aviso && <p className="aviso" role="status" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{aviso}</p>}
      {ultimoAudio && (
        <p className="sub peq" style={{ marginTop: 0 }}>
          O áudio não apareceu na pasta de downloads?{' '}
          <button className="btn peq" onClick={() => salvarNoAparelho(ultimoAudio.blob, ultimoAudio.nome)}>⬇️ Baixar o áudio de novo</button>{' '}
          Ele só fica disponível aqui até você começar outra leitura ou sair desta tela.
        </p>
      )}

      {ativo && (
        <div className="card" style={{ borderColor: lendo ? 'var(--ok)' : 'var(--alerta)', borderWidth: 2 }}>
          <div className="linha entre">
            <span className="etiqueta" role="status" aria-live="polite" style={{ marginBottom: 0, background: lendo ? 'var(--ok-bg)' : 'var(--alerta-bg)', fontWeight: 700 }}>
              {lendo && `🎙️ Ouvindo — cronômetro${st.cfg.gravar ? ' e gravação' : ''} andando`}
              {emPausa && `⏸ Em pausa (silêncio) — cronômetro${st.cfg.gravar ? ' e gravação' : ''} parados`}
              {pausadoNaMao && '⏸ Pausado por você'}
              {st.fase === 'encerrando' && '⏳ Terminando — escrevendo as últimas palavras'}
            </span>
            <span className="sub peq">{st.pausas.length} pausa{st.pausas.length === 1 ? '' : 's'}</span>
          </div>
          <p style={{ fontSize: '2.6rem', fontWeight: 800, margin: '10px 0 2px', fontVariantNumeric: 'tabular-nums' }}>{fmtTempo(st.segLidos)}</p>
          <p className="sub peq" style={{ marginTop: 0 }}>tempo de leitura (sem as pausas)</p>
          <p className="sub peq" style={{ marginTop: 6, marginBottom: 0 }}>
            Errou? Diga <b>“errei”</b> ou <b>“errei, perdão”</b> e leia de novo de onde quiser: a plataforma
            acha o ponto e troca. Também valem <b>“apaga a última palavra”</b>, <b>“apaga a última frase”</b> e
            <b> “errei, reescreva o inciso onze”</b>.
          </p>
          {emPausa && !st.trechos.length && (
            <p className="aviso" role="status" style={{ marginBottom: 0 }}>
              ⚠ Ainda não ouvi nenhuma palavra. Confira se o microfone certo está ligado e se há internet.
              {st.cfg?.gravar && ' No celular, a gravação do áudio pode ocupar o microfone: termine, desmarque “Gravar o áudio da leitura” e tente de novo.'}
            </p>
          )}
          <div className="filtros" style={{ marginTop: 10 }}>
            <div><b>{fmtTempo(st.segTotais)}</b><div className="sub peq">na sessão</div></div>
            <div><b>{fmtTempo(segPausado)}</b><div className="sub peq">parado</div></div>
            <div><b>{sessao.palavrasDe()}</b><div className="sub peq">palavras</div></div>
            {st.cfg?.gravar && (
              <div>
                <b>{st.bytesAudio > 0 ? `${emMB(st.bytesAudio)} MB` : '— —'}</b>
                <div className="sub peq">{st.bytesAudio > 0 ? '🔴 gravando' : 'sem áudio ainda'}</div>
              </div>
            )}
          </div>
          {st.ultimoComando && (
            <div className="aviso" role="status" style={{ marginTop: 8 }}>
              {st.ultimoComando.ouvido
                ? '✓ Entendi a correção e troquei a palavra.'
                : st.ultimoComando.apagado
                  ? `✓ Apaguei ${st.ultimoComando.descricao}. Pode ler de novo a partir dali.`
                  : 'Ouvi o “errei”, mas ainda não havia texto para apagar.'}
              {st.ultimoComando.ouvido && (
                <div className="sub peq" style={{ marginTop: 2 }}>Ouvi: “{st.ultimoComando.ouvido.slice(-120)}”</div>
              )}
              {st.ultimoComando.apagado && (
                <div className="sub peq" style={{ marginTop: 2 }}>
                  Saiu do texto: “{st.ultimoComando.apagado.slice(0, 120)}
                  {st.ultimoComando.apagado.length > 120 ? '…' : ''}”
                </div>
              )}
              <div className="linha" style={{ gap: 8, marginTop: 6 }}>
                <button className="btn peq" onClick={() => sessao.desfazerComando()}>↩️ Desfazer</button>
                <button className="btn peq" onClick={() => sessao.fecharAvisoComando()}>Entendi</button>
              </div>
            </div>
          )}
          <p className="sub peq" role="status" style={{ marginTop: 8, marginBottom: 0 }}>
            {st.salvando ? 'Guardando…'
              : st.erroSalvar ? `✗ ${st.erroSalvar} — o texto continua guardado neste aparelho.`
                : segSalvo == null ? 'Ainda não guardado'
                  : `✓ Guardado automaticamente ${segSalvo < 5 ? 'agora' : `há ${segSalvo} s`}${comConta ? '' : ' neste aparelho'}`}
          </p>
          {pausadoNaMao && (
            <p className="sub peq" style={{ marginBottom: 0 }}>
              O microfone está desligado. {st.escrevendoFim ? 'Escrevendo as últimas palavras…' : 'Corrija o texto abaixo, se precisar, e clique em Retomar para voltar a ler.'}
            </p>
          )}
        </div>
      )}

      <div className="linha" style={{ marginBottom: 14 }}>
        {montando && <button className="btn pri" onClick={comecar}>🎙️ Começar a ler</button>}
        {(lendo || emPausa) && <button className="btn" onClick={sessao.pausarManual}>⏸ Pausar</button>}
        {pausadoNaMao && <button className="btn pri" onClick={sessao.retomarManual}>▶️ Retomar</button>}
        {ativo && st.fase !== 'encerrando' && <button className="btn" onClick={() => sessao.encerrar()}>⏹ Terminar e guardar</button>}
        {revisando && (
          <>
            <button className="btn pri" onClick={guardar} disabled={salvando}>{salvando ? 'Guardando…' : '💾 Guardar leitura'}</button>
            {st.audio && <button className="btn" onClick={baixarAudio}>⬇️ Baixar o áudio</button>}
            <button className="btn perigo" onClick={descartar} disabled={salvando}>Descartar</button>
          </>
        )}
      </div>

      {ativo && textoPausa != null && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>✏️ Corrija antes de continuar</h3>
          <p className="sub peq" style={{ marginTop: 0 }}>
            Entrou alguma conversa na leitura? Apague ou corrija aqui. O que você muda já fica guardado.
            Ao clicar em Retomar, a leitura continua do fim deste texto.
            {st.cfg.gravar && ' A gravação do áudio não é cortada.'}
          </p>
          <EditorTexto valor={textoPausa} aoMudar={corrigirNaPausa} palavrasCertas={prefs.palavrasCertas} aoAprender={aprender} />
          <button className="btn pri" style={{ marginTop: 10 }} onClick={sessao.retomarManual}>▶️ Retomar a leitura</button>
        </div>
      )}

      {ativo && textoPausa == null && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>O que você está lendo</h3>
          <div style={{ maxHeight: 260, overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.8, textAlign: 'justify', hyphens: 'auto' }} lang="pt-BR">
            {st.trechos.length
              ? juntarTrechosDeTopico(st.trechos).map((t, i) => {
                const top = lerTopico(t.texto);
                if (top) {
                  return (
                    <span key={`${t.em}-${i}`}>
                      <span className="topico-lido">{textoDoTopico(top)}</span>
                      {top.resto ? <span><Linha texto={top.resto} />{' '}</span> : null}
                    </span>
                  );
                }
                return (
                  <span key={`${t.em}-${i}`} style={duvidoso(t) ? estiloDuvida : undefined} title={duvidoso(t) ? 'O navegador não teve certeza deste trecho' : undefined}>
                    {i > 0 && (t.fixo || comecaPorPonto(t.texto)) && <br />}{duvidoso(t) ? '⚠ ' : ''}<Linha texto={t.texto} />{' '}
                  </span>
                );
              })
              : <span className="sub">Comece a ler — o texto aparece aqui.</span>}
            {st.parcial && <span className="sub" style={{ fontStyle: 'italic' }}>{st.parcial}…</span>}
            <div ref={fimRef} />
          </div>
        </div>
      )}

      {revisando && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Confira antes de guardar</h3>
          {urlPreview && (
            <div style={{ marginBottom: 12 }}>
              <p className="sub peq" style={{ margin: '0 0 6px' }}>Áudio gravado · {emMB(st.audio?.bytes)} MB</p>
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <audio controls src={urlPreview} style={{ width: '100%' }} />
            </div>
          )}

          {duvidas > 0 && textoLivre == null && (
            <p className="aviso" role="status">
              ⚠ {duvidas} trecho{duvidas === 1 ? '' : 's'} em vermelho: o navegador ouviu com pouca
              certeza. Clique em cada um para trocar pelo que ele também ouviu, ou corrigir à mão.
            </p>
          )}

          <ConferirAutores autores={autores} aoTrocar={trocarNomeAutor} />

          {correcoesDitado.length > 0 && (
            <details style={{ marginBottom: 10 }}>
              <summary className="sub peq">
                ✍️ {correcoesDitado.length} ajuste{correcoesDitado.length === 1 ? '' : 's'} que a plataforma fez na
                transcrição (pontuação ditada, incisos, nomes)
              </summary>
              <ul className="sub peq" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                {correcoesDitado.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
              <p className="sub peq" style={{ margin: '4px 0 0' }}>
                Algo foi trocado sem precisar? Clique em “Editar o texto” e corrija — ou desligue a
                opção correspondente antes da próxima leitura.
              </p>
            </details>
          )}

          {textoLivre == null ? (
            <>
              <div style={{ lineHeight: 2, marginBottom: 10, textAlign: "justify" }}>
                {trechos.map((t, i) => (
                  duvidoso(t) ? (
                    <button
                      key={`${t.em}-${i}`}
                      type="button"
                      onClick={() => setAbertoAlt(abertoAlt === i ? null : i)}
                      aria-expanded={abertoAlt === i}
                      style={{ ...estiloDuvida, border: 0, font: 'inherit', cursor: 'pointer', minHeight: 0, padding: '2px 4px', margin: '0 1px' }}
                    >
                      ⚠ {t.texto}
                    </button>
                  ) : lerTopico(t.texto)
                    ? (
                      <span key={`${t.em}-${i}`}>
                        <span className="topico-lido">{textoDoTopico(lerTopico(t.texto))}</span>
                        {lerTopico(t.texto).resto ? <span><Linha texto={lerTopico(t.texto).resto} />{' '}</span> : null}
                      </span>
                    )
                    : <span key={`${t.em}-${i}`}>{i > 0 && (t.fixo || comecaPorPonto(t.texto)) && <br />}<Linha texto={t.texto} /> </span>
                ))}
              </div>
              {abertoAlt != null && trechos[abertoAlt] && (
                <div className="card" style={{ background: 'var(--pri-claro)' }}>
                  <p className="sub peq" style={{ marginTop: 0 }}>
                    O navegador ouviu isto com {Math.round((trechos[abertoAlt].confianca || 0) * 100)}% de certeza:
                  </p>
                  <p style={{ fontWeight: 700 }}>{trechos[abertoAlt].texto}</p>
                  {trechos[abertoAlt].alternativas?.length > 0 ? (
                    <>
                      <p className="sub peq">Ele também considerou:</p>
                      {trechos[abertoAlt].alternativas.map((alt) => (
                        <button key={alt} className="btn peq" style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 4 }} onClick={() => trocarTrecho(abertoAlt, alt)}>
                          {alt}
                        </button>
                      ))}
                    </>
                  ) : <p className="sub peq">Ele não ofereceu outra opção para este trecho.</p>}
                  <label className="campo">Ou escreva a forma certa
                    <input
                      type="text"
                      defaultValue={trechos[abertoAlt].texto}
                      onKeyDown={(e) => { if (e.key === 'Enter') trocarTrecho(abertoAlt, e.currentTarget.value); }}
                      onBlur={(e) => { if (e.target.value !== trechos[abertoAlt].texto) trocarTrecho(abertoAlt, e.target.value); }}
                    />
                  </label>
                  <button className="btn peq" onClick={() => setAbertoAlt(null)}>Fechar</button>
                </div>
              )}
              <button className="btn peq" onClick={() => setTextoLivre(textoFinal)}>✏️ Editar o texto (corrigir, marcar tópicos, grifar, parágrafos)</button>
            </>
          ) : (
            <>
              <p className="sub peq">A marcação em vermelho some quando você edita o texto corrido.</p>
              <EditorTexto valor={textoLivre} aoMudar={setTextoLivre} palavrasCertas={prefs.palavrasCertas} aoAprender={aprender} />
            </>
          )}

          <div className="filtros" style={{ marginTop: 10 }}>
            <div><b>{fmtTempo(st.segLidos)}</b><div className="sub peq">lendo</div></div>
            <div><b>{fmtTempo(segPausado)}</b><div className="sub peq">parado</div></div>
            <div><b>{palavras}</b><div className="sub peq">palavras</div></div>
            <div><b>{ritmo || '—'}</b><div className="sub peq">palavras por minuto</div></div>
          </div>
          {st.pausas.length > 0 && (
            <details style={{ marginTop: 10 }}>
              <summary className="sub peq">Ver as {st.pausas.length} pausas</summary>
              <ul className="sub peq">
                {st.pausas.map((p, i) => <li key={p.inicio}>Pausa {i + 1}: {horaCurta(p.inicio)} às {horaCurta(p.fim)} — {fmtTempo(p.segundos)}</li>)}
              </ul>
            </details>
          )}
        </div>
      )}

      <div className="linha entre">
        <h3 style={{ marginBottom: 8 }}>Leituras anteriores</h3>
        {espaco > 0 && <span className="sub peq">{emMB(espaco)} MB de áudio ainda na nuvem</span>}
      </div>
      {ocupado && (
        <p className="sub peq" style={{ margin: '0 0 10px' }}>
          💾 {ocupado.quantidade === 1 ? '1 leitura guardada, acumulando' : `${ocupado.quantidade} leituras guardadas, acumulando`}{' '}
          <b>{textoMB(ocupado.bytes)}</b> de texto {comConta ? 'no servidor' : 'neste aparelho'}.
        </p>
      )}
      {naNuvem.length > 0 && (
        <div className="card" style={{ borderLeft: '4px solid var(--pri)' }}>
          <p style={{ margin: '0 0 6px' }}>
            <b>{naNuvem.length} {naNuvem.length === 1 ? 'leitura antiga ainda tem' : 'leituras antigas ainda têm'} áudio guardado na nuvem</b> ({emMB(espaco)} MB).
          </p>
          <p className="sub peq" style={{ margin: '0 0 8px' }}>
            O áudio agora fica só no seu aparelho. O botão baixa todos os arquivos para a pasta de downloads e, depois que você confirmar que chegaram, tira-os da nuvem. O registro e o texto de cada leitura continuam aqui.
          </p>
          <button className="btn pri" onClick={baixarETirarDaNuvem} disabled={!!migrando}>
            {migrando
              ? `${migrando.fase === 'baixando' ? 'Baixando' : 'Tirando da nuvem'}… ${migrando.feito} de ${migrando.total}`
              : `⬇️ Baixar ${naNuvem.length === 1 ? 'o áudio' : `os ${naNuvem.length} áudios`} e tirar da nuvem`}
          </button>
        </div>
      )}
      {!leituras.length && <p className="sub">Nenhuma leitura guardada ainda.</p>}
      {!temCapitulo && leituras.map(cartao)}
      {temCapitulo && grupos.map((g, i) => (
        <details key={g.chave} className="grupo-capitulo" open={i === 0}>
          <summary>
            {g.titulo && <span className="sub peq">{g.titulo}</span>}
            <b>{g.capitulo || (g.titulo ? 'Sem capítulo' : 'Capítulo não identificado')}</b>
            <span className="sub peq">{g.leituras.length} leitura{g.leituras.length === 1 ? '' : 's'} · {fmtTempo(g.leituras.reduce((a, l) => a + (l.segundos || 0), 0))}</span>
          </summary>
          {g.leituras.map(cartao)}
        </details>
      ))}
    </div>
  );
}
