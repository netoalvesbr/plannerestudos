// Página de apresentação do EstudaAí — é o que o visitante vê antes de criar a conta.
// Tudo aqui descreve o que a plataforma realmente faz: nada de depoimento, número de alunos
// ou promessa de aprovação. Se um recurso sair do ar, tire a linha dele daqui também.

import { useEffect } from 'react';
import InstalarApp from './InstalarApp.jsx';
import Rodape from './Rodape.jsx';
import { NO_GRATUITO, SO_NO_COMPLETO } from '../data/planos.js';
import { CONTATO, DIAS_TESTE, PLANO_PERIODO, PLANO_PRECO } from '../data/config.js';

// ----- mexa aqui quando fechar os valores -----
export const PLANO = {
  preco: PLANO_PRECO,
  periodo: PLANO_PERIODO,
  diasTeste: DIAS_TESTE,
  contato: CONTATO.email,
};

// Cada recurso novo do app entra aqui, no grupo dele. Ao publicar outro lote de questões, atualize o número no card.
const RECURSOS = [
  {
    grupo: 'Planejar',
    itens: [
      {
        ico: 'edital',
        titulo: 'Joga o edital em PDF, sai o cronograma',
        texto: 'A plataforma lê o edital, separa os cargos, as matérias, os tópicos e as datas e monta um cronograma até o dia da prova, com o peso que cada matéria tem.',
      },
      {
        ico: 'rotina',
        titulo: 'Cronograma que cabe na sua rotina',
        texto: 'Você diz os dias e os horários — ou só quantas horas tem naquele dia — e ele distribui as matérias. Faltou um dia? Replaneja sem perder o que já foi feito.',
      },
      {
        ico: 'camadas',
        titulo: 'Mais de um concurso ao mesmo tempo',
        texto: 'Estudando para dois? Junta os dois num cronograma só, define qual é a prioridade e cada matéria é estudada até a véspera da prova dela.',
      },
      {
        ico: 'datas',
        titulo: 'As datas do edital no lugar certo',
        texto: 'Inscrição, isenção, locais de prova e o dia da prova com o horário do edital — inclusive convertido para o seu fuso. Dá para anotar tarefas em qualquer dia.',
      },
    ],
  },
  {
    grupo: 'Estudar',
    itens: [
      {
        ico: 'leis',
        titulo: 'Leis para ler artigo por artigo',
        texto: 'Texto copiado do site do Planalto, sem os trechos revogados. Dá para buscar, navegar pelos artigos e juntar súmula, jurisprudência e anotação em cada um.',
      },
      {
        ico: 'cartoes',
        titulo: 'Flashcards que voltam na hora certa',
        texto: 'Crie os seus cartões ou transforme em cartão as questões que você errou. O que você acerta demora mais para voltar; o que você erra volta logo.',
      },
      {
        ico: 'voz',
        titulo: 'Leitura em voz alta',
        texto: 'Você lê o livro em voz alta e a plataforma transcreve, grava e conta só o tempo de leitura de verdade. Funciona no Chrome e no Edge, no computador e no Android.',
      },
      {
        ico: 'biblioteca',
        titulo: 'Biblioteca de materiais',
        texto: 'Guarde PDF, imagem e Word separados por matéria. Você escolhe se o arquivo fica só para você ou se compartilha com os outros usuários.',
      },
    ],
  },
  {
    grupo: 'Treinar',
    itens: [
      {
        ico: 'filtro',
        titulo: 'Questões com filtro de verdade',
        texto: 'Filtra por matéria, assunto, banca, ano e dificuldade; separa as que você errou, as que marcou para revisar e monta simulado com o que escolher.',
      },
      {
        ico: 'receita',
        titulo: 'Receita Federal: 140 questões inéditas',
        texto: 'Elaboradas a partir do edital, no estilo da banca, com comentário e fundamentação. Aparecem para quem importa o edital da Receita Federal.',
      },
      {
        ico: 'discursiva',
        titulo: '2ª fase da OAB e discursivas',
        texto: '70 treinos de Direito Constitucional: você monta a peça etapa por etapa e responde às questões com fundamentação. Discursivas têm espelho para comparar.',
      },
      {
        ico: 'importar',
        titulo: 'Traga a sua prova em PDF',
        texto: 'Tem uma prova antiga ou uma lista de questões? Importe o PDF com o gabarito e resolva dentro da plataforma, com correção na hora.',
      },
    ],
  },
  {
    grupo: 'Acompanhar',
    itens: [
      {
        ico: 'desempenho',
        titulo: 'Desempenho por matéria',
        texto: 'Acerto por matéria e por assunto, comparação com a meta, evolução por semana e as revisões espaçadas (1, 7, 14 e 30 dias) já marcadas no cronograma.',
      },
      {
        ico: 'conteudo',
        titulo: 'Conteúdo do edital, tópico por tópico',
        texto: 'A lista do que o seu edital pede, matéria por matéria. Você marca o que já estudou e vê na hora o que ainda falta.',
      },
      {
        ico: 'cronometro',
        titulo: 'Cronômetro que vira registro',
        texto: 'Cronômetro livre, pomodoro ou timer com alarme. No fim você salva o que estudou — matéria, assunto, páginas lidas e horário — e aquilo entra no seu histórico.',
      },
      {
        ico: 'celular',
        titulo: 'Abre no celular como aplicativo',
        texto: 'Instale direto do navegador, sem loja de aplicativos: o ícone fica na tela inicial e abre em tela cheia, com o mesmo login do computador.',
      },
    ],
  },
];

const PASSOS = [
  ['1', 'Crie a conta', `Leva um minuto e não pede cartão. Você começa com ${PLANO.diasTeste} dias do plano completo e depois continua no gratuito, se quiser.`],
  ['2', 'Importe o edital', 'Anexe o PDF do edital do seu concurso. As matérias, os tópicos e as datas são lidos automaticamente.'],
  ['3', 'Comece a estudar', 'O cronograma do dia aparece na tela inicial. Você estuda, responde questões e acompanha o desempenho.'],
];

const PERGUNTAS = [
  ['Preciso instalar alguma coisa?', 'Não. Funciona no navegador do celular, do tablet e do computador, com o mesmo login nos três. Se preferir, dá para instalar no celular pelo próprio navegador e abrir como aplicativo. Precisa de internet para usar.'],
  ['Serve para qualquer concurso?', 'Sim. O cronograma é montado a partir do edital que você importar. Também dá para cadastrar as matérias na mão.'],
  ['Meu histórico fica visível para outras pessoas?', 'Não. Cada conta enxerga só o próprio histórico de estudos e de desempenho. O banco de questões é compartilhado; o seu desempenho, não.'],
  ['O plano gratuito é gratuito mesmo?', `É, e não tem prazo para acabar. Conta nova começa com ${PLANO.diasTeste} dias do plano completo, sem cartão. Depois ela passa sozinha para o gratuito, e você só paga se decidir assinar.`],
  ['O que acontece com os meus dados se eu não assinar?', 'Nada é apagado. As respostas, os cronogramas, os arquivos e as leituras que você já guardou continuam na sua conta.'],
  ['Posso cancelar?', 'Pode cancelar quando quiser, sem multa. Você continua com o plano completo até o fim do período já pago e depois fica no gratuito.'],
  ['E se eu perder dias de estudo?', 'O cronograma tem replanejamento: o que já foi feito sai da fila e o restante é redistribuído a partir de hoje, sem apagar o seu histórico.'],
];

// Ícones de linha no estilo da Netraxis Tech (traço ciano), no lugar dos emojis.
const ICONES = {
  edital: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /><path d="M8 13h8M8 17h5" /></>,
  rotina: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="M12 13v3l2 1" /></>,
  filtro: <><path d="M3 5h18l-7 8v6l-4 2v-8z" /></>,
  cronometro: <><circle cx="12" cy="14" r="7.5" /><path d="M12 10v4l2.5 1.5M9.5 2.5h5M12 2.5v4" /></>,
  desempenho: <><path d="M4 20h16" /><path d="M7 16v-4M12 16V8M17 16V5" /></>,
  discursiva: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  datas: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="M9 15.5l2 2 4-4" /></>,
  leis: <><path d="M12 3v18M7 21h10M5 7h14" /><path d="M5 7l-3 7h6zM19 7l-3 7h6z" /></>,
  cartoes: <><rect x="3" y="8" width="13" height="12" rx="2" /><path d="M8 8V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3" /></>,
  voz: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></>,
  biblioteca: <><path d="M4 4h4v16H4zM10 4h4v16h-4z" /><path d="M16 5l3.5-1 3 15-3.5 1z" /></>,
  receita: <><path d="M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10" /><path d="M3 10l9-6 9 6z" /></>,
  importar: <><path d="M12 3v11M8 10l4 4 4-4" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>,
  conteudo: <><path d="M10 6h11M10 12h11M10 18h11" /><path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" /></>,
  celular: <><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
  camadas: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
};
const Icone = ({ nome }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONES[nome]}</svg>
);

export default function Vitrine({ aoCriarConta, aoEntrar }) {
  // link vindo de outra página (/#planos): a seção só existe depois que a página é montada
  useEffect(() => {
    if (window.location.hash === '#planos') document.getElementById('planos')?.scrollIntoView();
  }, []);
  return (
    <div className="vt">
      {/* faixa principal, no azul-marinho da Netraxis */}
      <div className="vt-hero">
        <header className="vt-caixa vt-topo">
          <div className="vt-logo">Estuda<span>Aí</span></div>
          <button className="vt-btn vt-btn-contorno peq" onClick={aoEntrar}>Entrar</button>
        </header>

        <section className="vt-caixa vt-chamada">
          <p className="vt-selo">Plataforma de estudos para concursos</p>
          <h1>
            Seu edital vira cronograma.<br /><span>Seu estudo vira resultado.</span>
          </h1>
          <p className="vt-lead">
            Uma plataforma só para quem estuda para concurso: importe o edital, receba o cronograma até o dia da prova,
            resolva questões e acompanhe o seu desempenho matéria por matéria.
          </p>
          <div className="vt-botoes">
            <button className="vt-btn vt-btn-ciano vt-btn-grande" onClick={aoCriarConta}>
              Testar grátis por {PLANO.diasTeste} dias
            </button>
            <button className="vt-btn vt-btn-contorno vt-btn-grande" onClick={aoEntrar}>Já tenho conta</button>
            <InstalarApp className="vt-btn vt-btn-contorno vt-btn-grande" />
          </div>
          <p className="vt-nota">Sem cartão de crédito · depois do teste, continue no plano gratuito</p>
        </section>
      </div>

      {/* o problema */}
      <section className="vt-caixa vt-secao">
        <div className="vt-problema">
          <p>
            Estudar para concurso dá trabalho antes mesmo de abrir o livro: ler o edital inteiro, montar o cronograma,
            lembrar das datas, anotar o que já foi feito, descobrir onde você está errando.
            <b> O EstudaAí cuida dessa parte</b> — o que sobra para você é estudar.
          </p>
        </div>
      </section>

      {/* recursos */}
      <section className="vt-caixa vt-secao">
        <p className="vt-rotulo">Recursos</p>
        <h2 className="vt-titulo">O que você tem desde o primeiro dia</h2>
        <p className="sub" style={{ textAlign: 'center' }}>Nos primeiros {PLANO.diasTeste} dias, tudo liberado. Depois, <a href="#planos">veja o que fica em cada plano</a>.</p>
        {RECURSOS.map(({ grupo, itens }) => (
          <div key={grupo} className="vt-grupo">
            <h3>{grupo}</h3>
            <div className="vt-recursos">
              {itens.map((r) => (
                <div key={r.titulo} className="vt-card vt-recurso">
                  <div className="vt-ico"><Icone nome={r.ico} /></div>
                  <h4>{r.titulo}</h4>
                  <p className="sub">{r.texto}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* como funciona */}
      <section className="vt-caixa vt-secao">
        <p className="vt-rotulo">Em três passos</p>
        <h2 className="vt-titulo">Como começa</h2>
        <ol className="vt-passos">
          {PASSOS.map(([n, t, d]) => (
            <li key={n} className="vt-card">
              <span className="vt-num" aria-hidden="true">{n}</span>
              <h3>{t}</h3>
              <p className="sub">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* planos: as listas vêm de src/data/planos.js */}
      <section className="vt-caixa vt-secao" id="planos">
        <p className="vt-rotulo">Planos</p>
        <h2 className="vt-titulo">Comece grátis, assine se precisar de mais</h2>
        <div className="vt-planos">
          <div className="vt-preco">
            <div className="vt-preco-topo">
              <span className="vt-preco-selo">Gratuito</span>
              <p className="vt-preco-valor"><b>R$ 0</b></p>
              <p className="vt-preco-teste">Sem prazo para acabar</p>
            </div>
            <div className="vt-preco-corpo">
              <ul>
                {NO_GRATUITO.map((l) => (
                  <li key={l}><span className="vt-check" aria-hidden="true">✓</span> {l}</li>
                ))}
              </ul>
              <button className="vt-btn" style={{ width: '100%' }} onClick={aoCriarConta}>Criar conta grátis</button>
              <p className="sub peq" style={{ margin: '8px 0 0' }}>Não pede cartão.</p>
            </div>
          </div>
          <div className="vt-preco">
            <div className="vt-preco-topo">
              <span className="vt-preco-selo">Completo</span>
              <p className="vt-preco-valor">
                <b>{PLANO.preco}</b><span>{PLANO.periodo}</span>
              </p>
              <p className="vt-preco-teste">Comece com {PLANO.diasTeste} dias grátis</p>
            </div>
            <div className="vt-preco-corpo">
              <ul>
                <li><span className="vt-check" aria-hidden="true">✓</span> <b>Tudo do gratuito e mais:</b></li>
                {SO_NO_COMPLETO.map((l) => (
                  <li key={l}><span className="vt-check" aria-hidden="true">✓</span> {l}</li>
                ))}
              </ul>
              <button className="vt-btn vt-btn-ciano" style={{ width: '100%' }} onClick={aoCriarConta}>Testar por {PLANO.diasTeste} dias</button>
              <p className="sub peq" style={{ margin: '8px 0 0' }}>Cancele quando quiser, sem multa.</p>
            </div>
          </div>
        </div>
      </section>

      {/* dúvidas */}
      <section className="vt-caixa vt-secao">
        <p className="vt-rotulo">Dúvidas</p>
        <h2 className="vt-titulo">Perguntas frequentes</h2>
        <div className="vt-card vt-faq">
          {PERGUNTAS.map(([p, r]) => (
            <details key={p}>
              <summary>{p}</summary>
              <p className="sub">{r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* chamada final */}
      <section className="vt-caixa vt-secao">
        <div className="vt-final">
          <h2>A sua prova tem data. <span>O seu cronograma não precisa esperar.</span></h2>
          <button className="vt-btn vt-btn-ciano vt-btn-grande" onClick={aoCriarConta}>
            Testar grátis por {PLANO.diasTeste} dias
          </button>
        </div>
      </section>

      {/* rodapé na faixa azul-marinho (as cores são trocadas só aqui, o rodapé de dentro do app não muda) */}
      <div className="vt-rodape">
        <div className="vt-caixa">
          <Rodape aoCriarConta={aoCriarConta} />
        </div>
      </div>
    </div>
  );
}
