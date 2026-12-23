// Página de apresentação do EstudaAí — é o que o visitante vê antes de criar a conta.
// Tudo aqui descreve o que a plataforma realmente faz: nada de depoimento, número de alunos
// ou promessa de aprovação. Se um recurso sair do ar, tire a linha dele daqui também.

import InstalarApp from './InstalarApp.jsx';
import Rodape from './Rodape.jsx';
import { CONTATO, DIAS_TESTE, PLANO_PERIODO, PLANO_PRECO } from '../data/config.js';

// ----- mexa aqui quando fechar os valores -----
export const PLANO = {
  preco: PLANO_PRECO,
  periodo: PLANO_PERIODO,
  diasTeste: DIAS_TESTE,
  contato: CONTATO.email,
};

const RECURSOS = [
  {
    ico: 'edital',
    titulo: 'Joga o edital em PDF, sai o cronograma',
    texto: 'A plataforma lê o edital, separa as matérias e os tópicos e monta um cronograma até o dia da prova, com o peso que cada matéria tem no edital.',
  },
  {
    ico: 'rotina',
    titulo: 'Cronograma que cabe na sua rotina',
    texto: 'Você diz os dias e os horários — ou só quantas horas tem naquele dia — e ele distribui as matérias. Faltou um dia? Replaneja sem perder o que já foi feito.',
  },
  {
    ico: 'filtro',
    titulo: 'Questões com filtro de verdade',
    texto: 'Filtra por matéria, assunto, banca, ano e dificuldade; separa as que você errou, as que marcou para revisar e monta simulado com o que escolher.',
  },
  {
    ico: 'cronometro',
    titulo: 'Cronômetro que vira registro',
    texto: 'Cronômetro livre, pomodoro ou timer com alarme. No fim você salva o que estudou — matéria, assunto, páginas lidas e horário — e aquilo entra no seu histórico.',
  },
  {
    ico: 'desempenho',
    titulo: 'Desempenho por matéria',
    texto: 'Acerto por matéria e por assunto, comparação com a meta, evolução por semana e as revisões espaçadas (1, 7, 14 e 30 dias) já marcadas no cronograma.',
  },
  {
    ico: 'discursiva',
    titulo: 'Discursivas e 2ª fase',
    texto: 'Peça prático-profissional e questões discursivas com espelho de resposta: você escreve, compara com o espelho e registra como foi.',
  },
  {
    ico: 'datas',
    titulo: 'As datas do edital no lugar certo',
    texto: 'Inscrição, isenção, locais de prova e o dia da prova com o horário do edital — inclusive convertido para o seu fuso. Dá para anotar tarefas em qualquer dia.',
  },
  {
    ico: 'camadas',
    titulo: 'Mais de um concurso ao mesmo tempo',
    texto: 'Estudando para dois? Junta os dois num cronograma só, define qual é a prioridade e cada matéria é estudada até a véspera da prova dela.',
  },
];

const PASSOS = [
  ['1', 'Crie a conta', `Leva um minuto. O teste é gratuito por ${PLANO.diasTeste} dias e não pede cartão.`],
  ['2', 'Importe o edital', 'Anexe o PDF do edital do seu concurso. As matérias, os tópicos e as datas são lidos automaticamente.'],
  ['3', 'Comece a estudar', 'O cronograma do dia aparece na tela inicial. Você estuda, responde questões e acompanha o desempenho.'],
];

const PERGUNTAS = [
  ['Preciso instalar alguma coisa?', 'Não. Funciona no navegador do celular, do tablet e do computador, com o mesmo login nos três.'],
  ['Serve para qualquer concurso?', 'Sim. O cronograma é montado a partir do edital que você importar. Também dá para cadastrar as matérias na mão.'],
  ['Meu histórico fica visível para outras pessoas?', 'Não. Cada conta enxerga só o próprio histórico de estudos e de desempenho. O banco de questões é compartilhado; o seu desempenho, não.'],
  ['Posso cancelar?', 'Pode cancelar quando quiser, sem multa. Você continua com acesso até o fim do período já pago.'],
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
  camadas: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
};
const Icone = ({ nome }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONES[nome]}</svg>
);

export default function Vitrine({ aoCriarConta, aoEntrar }) {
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
          <p className="vt-nota">Sem cartão de crédito para testar · cancele quando quiser</p>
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
        <div className="vt-recursos">
          {RECURSOS.map((r) => (
            <div key={r.titulo} className="vt-card vt-recurso">
              <div className="vt-ico"><Icone nome={r.ico} /></div>
              <h3>{r.titulo}</h3>
              <p className="sub">{r.texto}</p>
            </div>
          ))}
        </div>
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

      {/* plano */}
      <section className="vt-caixa vt-secao">
        <p className="vt-rotulo">Preço</p>
        <h2 className="vt-titulo">Quanto custa</h2>
        <div className="vt-preco">
          <div className="vt-preco-topo">
            <span className="vt-preco-selo">Plano único</span>
            <p className="vt-preco-valor">
              <b>{PLANO.preco}</b><span>{PLANO.periodo}</span>
            </p>
            <p className="vt-preco-teste">Comece com {PLANO.diasTeste} dias grátis</p>
          </div>
          <div className="vt-preco-corpo">
            <ul>
              {[
                'Todos os recursos, sem limite de concursos',
                'Cronograma, calendário e replanejamento',
                'Banco de questões, simulados e discursivas',
                'Cronômetro, registro de estudos e desempenho',
                'Acesso no celular e no computador',
              ].map((l) => (
                <li key={l}><span className="vt-check" aria-hidden="true">✓</span> {l}</li>
              ))}
            </ul>
            <button className="vt-btn vt-btn-ciano" style={{ width: '100%' }} onClick={aoCriarConta}>Começar agora</button>
            <p className="sub peq" style={{ margin: '8px 0 0' }}>Cancele quando quiser, sem multa.</p>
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
