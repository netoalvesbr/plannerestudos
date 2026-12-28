// A leitura em voz alta em andamento vive aqui, fora das telas.
//
// Por que fora: antes a sessão morava dentro do componente da tela. Ao trocar de tela, o
// React desmontava o componente e levava junto o microfone, o cronômetro e — pior — tudo
// que já tinha sido lido. Agora a tela só mostra o que este arquivo guarda, e sair dela
// não interrompe nada.
//
// O que isso resolve, em ordem de importância:
//  1. Trocar de página, recarregar ou cair a internet não apaga mais o que foi lido: um
//     rascunho é gravado no aparelho a cada poucos segundos e pode ser recuperado depois.
//  2. A leitura continua enquanto a pessoa usa o resto da plataforma (janela flutuante).
//  3. A pessoa pode pausar e retomar na mão, além da pausa automática no silêncio.
//
//  4. A gravação também tem cópia no aparelho (ver `audioGuardado.js`): fechar ou recarregar
//     a página no meio da leitura não perde mais o áudio.

import { getModo } from './store.js';
import { atualizarLeitura, salvarLeitura } from './remoto.js';
import { guardarPedaco, lerAudioGuardado, limparAudioGuardado } from './audioGuardado.js';
import { criarGravador, suporteGravacao } from './gravadorAudio.js';
import { arrumarTrecho, contarPalavras, criarLeitor, deixouAberto, TEXTO_ERRO } from './vozLeitura.js';
import { arrumarDitado, normalizarEspacos, PADRAO_DITADO } from './ditado.js';
import { diaLocal, diasDaLeitura, somarNoDia } from './diarioLeitura.js';
import { trechosDoTexto } from './textoLeitura.js';
import { acharComando, aplicarComando, comandoNosPalpites, corridoDe, reencaixar } from './comandosVoz.js';

const CHAVE = 'estudaai.leitura.rascunho';
const EVENTO = 'estudaai:leitura';

const MS_RASCUNHO = 2000;   // grava no aparelho a cada 2 segundos
const MS_CONTA = 30000;     // manda para a conta a cada 30 segundos
const LIMIAR_PADRAO = 6;    // segundos de silêncio para considerar que parou de ler

const vazio = () => ({
  ativa: false,
  fase: 'parado', // parado | lendo | pausa | manual | encerrando | revisando
  cfg: {},
  trechos: [],
  parcial: '',
  segLidos: 0,
  dias: {},              // o tempo lido, separado por dia: { 'AAAA-MM-DD': segundos }
  segTotais: 0,
  pausas: [],
  inicio: 0,
  bytesAudio: 0,
  audio: null,
  escrevendoFim: false,  // pausou, mas o navegador ainda está entregando as últimas palavras
  ultimoComando: null,   // { descricao, apagado, antes, ate } do último "errei, reescreva…"
  idRemoto: null,
  segAntes: 0,           // tempo que a leitura já tinha quando foi continuada
  original: null,        // como a leitura continuada estava, para o Descartar devolver
  salvoEm: 0,
  salvando: false,
  erroSalvar: null,
  erro: null,
});

let st = vazio();
const ouvintes = new Set();

let leitor = null;
let gravador = null;
let relogio = null;
let tickRascunho = null;
let tickConta = null;
let ultimaFala = 0;
let pausaAberta = null;
let esperandoReleitura = false; // houve um "errei" sozinho: a próxima fala é a releitura

const agora = () => Date.now();

/**
 * Transforma o que o navegador ouviu no texto que a pessoa quis escrever: pontuação
 * ditada ("dois pontos" → ":"), forma jurídica ("inciso 40" → "inciso XL") e nomes de
 * autores em negrito. O que o navegador ouviu fica guardado em `bruto`, para conferência.
 */
function montarTrecho(t) {
  const anterior = st.trechos[st.trechos.length - 1];
  // os últimos trechos dizem em que ponto da lista a leitura está (I, II, III…)
  const antes = st.trechos.slice(-20).map((x) => x.texto).join(' ');
  const r = arrumarDitado(t.texto, st.cfg.ditado || PADRAO_DITADO, antes);
  return {
    texto: arrumarTrecho(r.texto, { continuacao: deixouAberto(anterior?.texto) }),
    bruto: t.texto,
    correcoes: r.correcoes,
    autores: r.autores,
    confianca: t.confianca,
    alternativas: t.alternativas || [],
    em: agora(),
  };
}

/** Todos os nomes de autores ouvidos na sessão, sem repetir. */
export function autoresDa(trechos = st.trechos) {
  const mapa = new Map();
  for (const t of trechos) {
    for (const a of t.autores || []) {
      const atual = mapa.get(a.nome);
      mapa.set(a.nome, atual ? { ...atual, vezes: atual.vezes + (a.vezes || 1) } : { ...a, vezes: a.vezes || 1 });
    }
  }
  return [...mapa.values()];
}

/** Tudo o que a plataforma arrumou na transcrição, para a pessoa poder conferir. */
export const correcoesDa = (trechos = st.trechos) => trechos.flatMap((t) => t.correcoes || []);

function avisar() {
  for (const fn of ouvintes) {
    try {
      fn(st);
    } catch {
      // um ouvinte quebrado não pode derrubar os outros
    }
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO));
}

const mudar = (campos) => {
  st = { ...st, ...campos };
  avisar();
};

export function assinar(fn) {
  ouvintes.add(fn);
  fn(st);
  return () => ouvintes.delete(fn);
}

export const estado = () => st;
// os parágrafos corrigidos na pausa (`fixo`) continuam separados
export const textoCorrido = (trechos = st.trechos) => normalizarEspacos(trechos
  .map((t, i) => (i && t.fixo ? '\n\n' : ' ') + t.texto).join(''));
export const palavrasDe = (trechos = st.trechos) => contarPalavras(textoCorrido(trechos));

// ---------- rascunho no aparelho ----------
function gravarRascunho() {
  if (!st.ativa && st.fase !== 'revisando') return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify({
      cfg: st.cfg,
      trechos: st.trechos,
      segLidos: st.segLidos,
      dias: st.dias,
      segTotais: st.segTotais,
      pausas: st.pausas,
      inicio: st.inicio,
      idRemoto: st.idRemoto,
      segAntes: st.segAntes,
      original: st.original,
      em: agora(),
    }));
    mudar({ salvoEm: agora() });
  } catch {
    // armazenamento cheio: a leitura continua, só não há rascunho
  }
}

export function rascunho() {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    return r && r.trechos?.length ? r : null;
  } catch {
    return null;
  }
}

export function limparRascunho() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    // nada a fazer
  }
}

// ---------- salvamento na conta ----------
async function gravarNaConta({ finalizando = false } = {}) {
  if (getModo() !== 'conta') return; // sem conta, o rascunho no aparelho já é o registro
  if (st.salvando) return;
  // leitura aberta e fechada sem nenhuma palavra não vira registro vazio na conta
  if (!st.trechos.length && !(finalizando && st.idRemoto)) return;
  mudar({ salvando: true, erroSalvar: null });
  const dados = {
    concursoId: st.cfg.concursoId,
    materia: st.cfg.materia,
    assunto: st.cfg.assunto,
    obra: st.cfg.obra,
    titulo: st.cfg.titulo,
    capitulo: st.cfg.capitulo,
    paginaIni: st.cfg.paginaIni,
    paginaFim: st.cfg.paginaFim,
    texto: textoCorrido(),
    palavras: palavrasDe(),
    segundos: st.segLidos,
    dias: st.dias,
  };
  try {
    if (st.idRemoto) {
      await atualizarLeitura(st.idRemoto, dados);
    } else {
      const linha = await salvarLeitura(dados);
      st = { ...st, idRemoto: linha?.id || null };
    }
    mudar({ salvando: false, salvoEm: agora() });
  } catch (e) {
    // Falhar aqui não pode parar a leitura: o rascunho no aparelho continua guardando.
    mudar({ salvando: false, erroSalvar: e.message });
  }
}

/** Devolve o texto que o último comando de voz apagou. */
export function desfazerComando() {
  if (!st.ultimoComando) return;
  esperandoReleitura = false;
  // o que foi lido depois do comando continua no texto
  const { antes, ate } = st.ultimoComando;
  st = { ...st, trechos: [...antes, ...st.trechos.slice(ate)], ultimoComando: null };
  avisar();
}

/** Esconde o aviso do último comando, sem desfazer nada. */
export function fecharAvisoComando() {
  if (!st.ultimoComando) return;
  mudar({ ultimoComando: null });
}

export const salvarAgora = () => gravarNaConta();

// ---------- relógio de 1 segundo ----------
function ligarRelogio() {
  clearInterval(relogio);
  relogio = setInterval(() => {
    if (!st.ativa) return;
    const segTotais = Math.round((agora() - st.inicio) / 1000);
    if (st.fase !== 'lendo') {
      mudar({ segTotais });
      return;
    }
    const limiar = Number(st.cfg.limiar) || LIMIAR_PADRAO;
    let segLidos = st.segLidos + 1;
    if (agora() - ultimaFala > limiar * 1000) {
      // Os segundos de silêncio já contados são devolvidos: o tempo de leitura fica honesto.
      segLidos = Math.max(0, segLidos - limiar);
      pausaAberta = { inicio: ultimaFala };
      gravador?.pausar();
      st = { ...st, segLidos, dias: somarNoDia(st.dias, segLidos - st.segLidos), segTotais, fase: 'pausa' };
      avisar();
      return;
    }
    mudar({ segLidos, dias: somarNoDia(st.dias, 1), segTotais });
  }, 1000);
}

function fecharPausa() {
  if (!pausaAberta) return;
  const limiar = Number(st.cfg.limiar) || LIMIAR_PADRAO;
  const seg = Math.round((agora() - pausaAberta.inicio) / 1000);
  if (seg >= limiar) st = { ...st, pausas: [...st.pausas, { ...pausaAberta, fim: agora(), segundos: seg }] };
  pausaAberta = null;
}

// fala detectada: se estava em pausa automática, retoma sozinho
function marcarFala() {
  ultimaFala = agora();
  if (st.fase === 'pausa') {
    fecharPausa();
    gravador?.retomar();
    mudar({ fase: 'lendo' });
  }
}

// ---------- o que chega do microfone ----------
/** Guarda o que o comando fez. `ate`: quantos trechos já existiam, para o desfazer. */
const anotarComando = (r, antes) => ({
  descricao: r.descricao, apagado: r.apagado, antes, ate: r.trechos.length, em: agora(),
});

function receberTrecho(t) {
  if (!t?.texto || !st.ativa) return;
  marcarFala();
  if (st.erro === TEXTO_ERRO.network) st = { ...st, erro: null }; // a conexão voltou

  // "errei, reescreva o inciso onze": a fala não vira texto, vira correção.
  const cmd = acharComando(t.texto, corridoDe(st.trechos)) || comandoNosPalpites(t.texto, t.alternativas);
  if (cmd?.tipo === 'troca') {
    // "século 17 18 perdão" → "século 18", dentro da própria fala
    const antes = [...st.trechos, montarTrecho(t)];
    const trechos = [...st.trechos, montarTrecho({ ...t, texto: cmd.texto })];
    esperandoReleitura = false;
    st = { ...st, trechos, ultimoComando: { ...anotarComando({ ...cmd, trechos }, antes), ouvido: t.texto } };
    avisar();
    return;
  }
  if (cmd) {
    const base = cmd.antes ? [...st.trechos, montarTrecho({ ...t, texto: cmd.antes })] : st.trechos;
    const r = aplicarComando(base, cmd);
    esperandoReleitura = cmd.tipo === 'trecho' && !cmd.releitura && base.length > 0;
    st = { ...st, trechos: r.trechos, ultimoComando: anotarComando(r, base) };
    // o certo veio na mesma fala: "errei, a casa é asilo inviolável"
    if (cmd.releitura) st = { ...st, trechos: [...st.trechos, montarTrecho({ ...t, texto: cmd.releitura })] };
    avisar();
    return;
  }
  if (esperandoReleitura) {
    esperandoReleitura = false;
    const { antes } = st.ultimoComando || {};
    const r = antes && reencaixar(antes, t.texto);
    if (r) st = { ...st, trechos: r.trechos, ultimoComando: anotarComando({ ...r, descricao: st.ultimoComando.descricao }, antes) };
  }
  // o aviso do último comando continua na tela: antes ele sumia na primeira palavra seguinte,
  // e o "Desfazer" ia junto
  st = { ...st, trechos: [...st.trechos, montarTrecho(t)] };
  avisar();
}

const novoLeitor = () => criarLeitor({
  aoTrecho: receberTrecho,
  aoParcial: (t) => {
    if (t) marcarFala();
    mudar({ parcial: t });
  },
  aoErro: (cod) => mudar({ erro: TEXTO_ERRO[cod] || `O navegador relatou um problema no microfone (${cod}).` }),
  aoParar: () => {
    if (st.ativa && st.fase !== 'manual') encerrar({ porErro: true });
  },
});

// ---------- começar, pausar, encerrar ----------
/**
 * `anterior` continua uma leitura que já existe: { trechos, segLidos, segAntes, pausas,
 * idRemoto, original }. O que for lido agora entra depois dela, no mesmo registro.
 */
export async function iniciar(cfg, anterior = {}) {
  if (st.ativa) return;
  st = {
    ...vazio(),
    ...anterior,
    ativa: true,
    fase: 'lendo',
    cfg: { limiar: LIMIAR_PADRAO, ...cfg },
    inicio: agora(),
  };
  ultimaFala = agora();
  pausaAberta = null;
  esperandoReleitura = false;
  avisar();
  await limparAudioGuardado(); // sobra de uma leitura antiga

  // a gravação pede o microfone primeiro: uma permissão serve para as duas coisas
  if (cfg.gravar && suporteGravacao().ok) {
    const g = criarGravador({
      aoErro: (m) => mudar({ erro: m }),
      aoPedaco: (b, pedaco) => {
        if (pedaco) guardarPedaco(st.inicio, pedaco, g.formato);
        mudar({ bytesAudio: b });
      },
    });
    try {
      await g.iniciar();
      gravador = g;
    } catch (e) {
      gravador = null;
      mudar({
        erro: /denied|not allowed/i.test(e.message || '')
          ? 'O microfone foi bloqueado. Clique no cadeado ao lado do endereço do site e libere o microfone.'
          : `Não foi possível gravar o áudio: ${e.message}. A leitura segue sem gravação.`,
      });
    }
  }

  leitor = novoLeitor();
  try {
    leitor.iniciar();
  } catch (e) {
    mudar({ erro: e.message || 'Não foi possível ligar o microfone.' });
  }

  ligarRelogio();
  clearInterval(tickRascunho);
  clearInterval(tickConta);
  tickRascunho = setInterval(gravarRascunho, MS_RASCUNHO);
  tickConta = setInterval(() => gravarNaConta(), MS_CONTA);
}

// pausa pedida pela pessoa: para o cronômetro, a escuta e a gravação até ela mandar voltar
export function pausarManual() {
  if (!st.ativa || st.fase === 'manual') return;
  fecharPausa();
  // A fase muda ANTES de parar o leitor. Parar dispara o `aoParar` dele, que olha a fase
  // para decidir se a leitura caiu sozinha; com a fase antiga, ele encerrava a sessão
  // inteira achando que tinha sido uma queda.
  st = { ...st, fase: 'manual', parcial: '', escrevendoFim: true };
  avisar();
  // só depois das últimas palavras o texto pode ser corrigido; senão elas cairiam no meio
  Promise.resolve(leitor?.parar()).then(() => mudar({ escrevendoFim: false }));
  gravador?.pausar();
  gravarRascunho();
  gravarNaConta();
}

/** Na pausa, a pessoa corrigiu o texto à mão: é dali que a leitura continua. */
export function trocarTexto(texto) {
  if (!st.ativa || st.fase !== 'manual') return;
  esperandoReleitura = false;
  // desfazer um "errei" de antes traria de volta o que ela acabou de apagar
  mudar({ trechos: trechosDoTexto(texto, st.trechos), ultimoComando: null });
}

export function retomarManual() {
  if (!st.ativa || st.fase !== 'manual') return;
  ultimaFala = agora();
  try {
    leitor?.iniciar();
  } catch {
    // o leitor pode ter sido encerrado pelo navegador; recriamos abaixo
  }
  if (!leitor?.ativo?.()) {
    leitor = novoLeitor();
    try {
      leitor.iniciar();
    } catch (e) {
      mudar({ erro: e.message });
      return;
    }
  }
  gravador?.retomar();
  mudar({ fase: 'lendo' });
}

// encerra a escuta e deixa a sessão pronta para revisão e gravação final
export async function encerrar({ porErro = false } = {}) {
  // A fase muda ANTES de parar o leitor: parar chama esta função de novo pelo `aoParar`.
  if (!st.ativa || st.fase === 'revisando' || st.fase === 'encerrando') return st;
  fecharPausa();
  clearInterval(relogio);
  clearInterval(tickRascunho);
  clearInterval(tickConta);
  st = { ...st, fase: 'encerrando' };
  avisar();
  const g = gravador;
  gravador = null;
  const l = leitor;
  leitor = null;
  // O navegador entrega as últimas palavras um instante depois de mandarmos parar. Antes a
  // revisão abria sem esperar, e o fim da leitura se perdia.
  const [audio] = await Promise.all([g ? g.parar() : null, l?.parar()]);
  if (st.fase !== 'encerrando') return st; // descartada enquanto esperávamos

  if (porErro && !st.trechos.length) {
    // microfone bloqueado antes da primeira palavra: não há o que revisar, só o motivo
    st = { ...vazio(), erro: st.erro || 'A escuta foi interrompida antes da primeira palavra.' };
    avisar();
    return st;
  }
  st = {
    ...st,
    ativa: false, // acabou de ouvir: a tela deve mostrar a revisão, não a leitura ao vivo
    fase: 'revisando',
    parcial: '',
    audio: audio || st.audio,
    erro: porErro ? `${st.erro || 'A escuta foi interrompida.'} O que já foi lido está guardado.` : st.erro,
  };
  avisar();
  gravarRascunho();
  await gravarNaConta({ finalizando: true });
  return st;
}

// a pessoa guardou de vez: limpa tudo
export function concluir() {
  clearInterval(relogio);
  clearInterval(tickRascunho);
  clearInterval(tickConta);
  limparRascunho();
  limparAudioGuardado();
  st = vazio();
  avisar();
}

export function descartar() {
  // a leitura continuada volta a ser o que era antes de continuar
  if (st.original && st.idRemoto) atualizarLeitura(st.idRemoto, st.original).catch(() => {});
  st = { ...st, ativa: false, fase: 'parado' };
  leitor?.parar();
  gravador?.parar();
  leitor = null;
  gravador = null;
  concluir();
}

/** O que foi lido numa leitura já guardada, pronto para `iniciar` continuar. */
export const continuacaoDe = (l, texto) => ({
  trechos: trechosDoTexto(texto),
  segLidos: l.segundos || 0,
  segAntes: l.segundos || 0,
  dias: diasDaLeitura(l),
  idRemoto: l.id,
  original: {
    materia: l.materia, assunto: l.assunto, obra: l.obra, titulo: l.titulo, capitulo: l.capitulo,
    paginaIni: l.pagina_ini, paginaFim: l.pagina_fim, texto: l.texto, palavras: l.palavras, segundos: l.segundos,
    dias: l.dias ?? null,
  },
});

// rascunho gravado antes de existir a separação por dia
const diasDoRascunho = (r) => r.dias || { [diaLocal(r.inicio || agora())]: r.segLidos || 0 };

/** O mesmo, para o rascunho de uma aba que fechou no meio. */
export const continuacaoDoRascunho = (r) => ({
  trechos: r.trechos || [], segLidos: r.segLidos || 0, segAntes: r.segAntes || 0, dias: diasDoRascunho(r),
  pausas: r.pausas || [], idRemoto: r.idRemoto || null, original: r.original || null,
});

export const audioDoRascunho = (r) => lerAudioGuardado(r?.inicio);

// retoma um rascunho deixado por uma aba que fechou
export function recuperar(r, audio = null) {
  st = {
    ...vazio(),
    ativa: false,
    fase: 'revisando',
    cfg: r.cfg || {},
    trechos: r.trechos || [],
    segLidos: r.segLidos || 0,
    dias: diasDoRascunho(r),
    segTotais: r.segTotais || 0,
    pausas: r.pausas || [],
    inicio: r.inicio || agora(),
    idRemoto: r.idRemoto || null,
    segAntes: r.segAntes || 0,
    original: r.original || null,
    audio,
  };
  avisar();
  return st;
}

// Avisa antes de fechar a aba com leitura aberta.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (e) => {
    if (!st.ativa) return;
    gravarRascunho();
    e.preventDefault();
    e.returnValue = '';
  });
}
