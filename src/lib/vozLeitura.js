// Reconhecimento de fala para a leitura em voz alta.
//
// Usa a Web Speech API, que já vem no navegador — não há servidor nosso nem custo por minuto.
// Duas limitações que o aplicativo precisa avisar para a pessoa, e não esconder:
//  1. Só existe no Chrome, no Edge e no Chrome do Android. No Firefox não existe, e no
//     Safari do iPhone é instável.
//  2. No Chrome o áudio é enviado ao serviço de transcrição do Google. Por isso precisa de
//     internet, e por isso está declarado na política de privacidade.
//
// O navegador corta a escuta sozinho depois de um tempo de silêncio ou de alguns minutos de
// fala. Para a pessoa poder ler um capítulo inteiro sem ficar clicando, religamos a escuta
// automaticamente enquanto a sessão estiver ativa (ver `religar`).

import { soOPonto } from './pontos.js';

const Reconhecimento = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

// Por que a leitura pode não funcionar neste navegador. Mensagem pronta para mostrar na tela.
export function suporteVoz() {
  if (typeof window === 'undefined') return { ok: false, motivo: 'indisponivel' };
  if (!Reconhecimento) {
    const ua = navigator.userAgent || '';
    const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (/Firefox/.test(ua)) return { ok: false, motivo: 'firefox' };
    if (iOS) return { ok: false, motivo: 'ios' };
    return { ok: false, motivo: 'navegador' };
  }
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, motivo: 'microfone' };
  return { ok: true };
}

export const TEXTO_SUPORTE = {
  firefox: 'O Firefox não tem reconhecimento de fala. Abra o EstudaAí no Chrome ou no Edge para usar a leitura em voz alta.',
  ios: 'O Safari do iPhone e do iPad não reconhece a fala de forma confiável. Use o Chrome no computador ou no Android.',
  navegador: 'Este navegador não reconhece a fala. Use o Chrome ou o Edge, no computador ou no Android.',
  microfone: 'Este navegador não deu acesso ao microfone. Verifique se o endereço do site começa com https.',
  indisponivel: 'A leitura em voz alta funciona apenas no navegador.',
};

export const TEXTO_ERRO = {
  'not-allowed': 'O microfone foi bloqueado. Clique no ícone de cadeado ao lado do endereço do site e libere o microfone.',
  'service-not-allowed': 'O navegador bloqueou o serviço de transcrição. Verifique as permissões do site.',
  'audio-capture': 'Nenhum microfone foi encontrado. Verifique se ele está conectado e não está em uso por outro programa.',
  network: 'Sem conexão com o serviço de transcrição. A leitura em voz alta precisa de internet.',
  'language-not-supported': 'O português não está disponível para transcrição neste navegador.',
};

// Abaixo disso, o trecho vai marcado na tela para a pessoa conferir.
// 0,75 é um meio-termo: mais alto enche o texto de marcação, mais baixo deixa erro passar.
export const CONFIANCA_MINIMA = 0.75;

// Quanto esperar pelas últimas palavras depois de mandar parar.
const MS_ULTIMAS_PALAVRAS = 2000;

// Conta palavras de verdade: ignora espaços repetidos e pontuação solta.
export function contarPalavras(texto) {
  const limpo = String(texto || '').trim();
  if (!limpo) return 0;
  return limpo.split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
}

// Palavras por minuto, para a pessoa acompanhar o próprio ritmo de leitura.
export function porMinuto(palavras, segundos) {
  if (!segundos) return 0;
  return Math.round((palavras / segundos) * 60);
}

// Primeira letra maiúscula e ponto no fim, para o registro não virar um bloco sem respiro.
// Não corrige o conteúdo: só arruma a aparência do que o navegador devolveu.
//
// `continuacao` serve para quando o trecho anterior acabou numa vírgula, em dois pontos ou
// num parêntese aberto: aí a frase continua e não se põe maiúscula no começo.
export function arrumarTrecho(trecho, { continuacao = false } = {}) {
  const t = String(trecho || '').trim();
  if (!t) return '';
  // "a)" é item de lista (alínea): a letra fica minúscula, como manda a técnica legislativa
  const item = /^[a-z]\)/.test(t);
  // só o anúncio do ponto ("I –", "a)"): o que vem depois da pausa continua nele
  if (soOPonto(t)) return t;
  const comMaiuscula = (continuacao || item) ? t : t.charAt(0).toUpperCase() + t.slice(1);
  // Quem ditou a pontuação manda: terminou em sinal, fica como está.
  return /[.!?…,;:—([{“‘/-]$/.test(comMaiuscula) ? comMaiuscula : `${comMaiuscula}.`;
}

/**
 * O trecho anterior deixou a frase em aberto? Então o próximo é continuação dela.
 * Todo trecho recebe um ponto no fim; se não tem, foi cortado por um "errei".
 */
export const deixouAberto = (texto) => {
  const t = String(texto || '').trim();
  return t !== '' && !/[.!?…]$/.test(t);
};

/**
 * Cria o leitor. Devolve { iniciar, parar, ativo }. `parar` devolve uma promessa que se
 * cumpre quando o navegador entregou as últimas palavras.
 *
 * aoTrecho(texto)   — chamado a cada pedaço que o navegador considera pronto
 * aoParcial(texto)  — o que está sendo falado agora, ainda pode mudar
 * aoErro(codigo)    — código da Web Speech API; use TEXTO_ERRO para a mensagem
 * aoParar()         — a escuta terminou e não vai religar (erro grave ou parada pedida)
 */
export function criarLeitor({ idioma = 'pt-BR', aoTrecho, aoParcial, aoErro, aoParar } = {}) {
  let rec = null;
  let querendoOuvir = false;
  let religando = null;
  let ultimoParcial = '';
  let ligado = false;        // o navegador ainda pode entregar palavras
  let aoDesligar = null;

  // Erros em que não faz sentido insistir: religar só repetiria o mesmo bloqueio.
  const fatal = (e) => ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e);

  const montar = () => {
    const r = new Reconhecimento();
    r.lang = idioma;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 3;

    r.onresult = (ev) => {
      let parcial = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const texto = res[0]?.transcript || '';
        if (res.isFinal) {
          // `confidence` é o quanto o navegador confia no que ouviu (0 a 1). As outras
          // alternativas são o segundo e o terceiro palpite dele, úteis quando erra.
          const alternativas = [];
          for (let a = 1; a < res.length && a < 3; a++) {
            const alt = res[a]?.transcript?.trim();
            if (alt && alt !== texto.trim()) alternativas.push(alt);
          }
          aoTrecho?.({
            texto: texto.trim(),
            confianca: typeof res[0]?.confidence === 'number' ? res[0].confidence : null,
            alternativas,
          });
        } else {
          parcial += texto;
        }
      }
      const limpo = parcial.trim();
      // Só avisamos quando o texto parcial mudou de verdade. O Chrome repete o mesmo
      // parcial várias vezes por segundo, e tratar repetição como fala fazia o
      // detector de silêncio nunca disparar — era o motivo de a pausa não ser notada.
      if (limpo !== ultimoParcial) {
        ultimoParcial = limpo;
        aoParcial?.(limpo);
      }
    };

    r.onerror = (ev) => {
      // 'no-speech' e 'aborted' são rotina: a pessoa parou para virar a página.
      if (ev.error === 'no-speech' || ev.error === 'aborted') return;
      aoErro?.(ev.error);
      if (fatal(ev.error)) {
        querendoOuvir = false;
        aoParar?.();
      }
    };

    // O navegador encerra sozinho; enquanto a sessão estiver ativa, religamos.
    r.onend = () => {
      // Palavras que estavam na tela e o navegador não chegou a confirmar (queda de rede, por
      // exemplo) sumiam aqui. Agora entram com confiança zero, marcadas para conferir.
      const pendente = ultimoParcial;
      ultimoParcial = '';
      aoParcial?.('');
      if (pendente) aoTrecho?.({ texto: pendente, confianca: 0, alternativas: [] });
      if (r === rec) {
        ligado = false;
        aoDesligar?.();
      }
      if (!querendoOuvir) {
        aoParar?.();
        return;
      }
      clearTimeout(religando);
      religando = setTimeout(() => {
        if (!querendoOuvir) return;
        try {
          rec.start();
          ligado = true;
        } catch {
          // já estava ligado: nada a fazer
        }
      }, 300);
    };

    return r;
  };

  return {
    iniciar() {
      if (!Reconhecimento) throw new Error(TEXTO_SUPORTE.navegador);
      if (querendoOuvir) return;
      querendoOuvir = true;
      rec = montar();
      try {
        rec.start();
        ligado = true;
      } catch (e) {
        querendoOuvir = false;
        throw e;
      }
    },
    parar() {
      querendoOuvir = false;
      clearTimeout(religando);
      try {
        rec?.stop();
      } catch {
        // já estava parado
      }
      if (!ligado) return Promise.resolve();
      return new Promise((ok) => {
        aoDesligar = ok;
        setTimeout(ok, MS_ULTIMAS_PALAVRAS);
      });
    },
    ativo: () => querendoOuvir,
  };
}
