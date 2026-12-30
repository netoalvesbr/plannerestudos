// Página de apresentação do EstudaAí — é o que o visitante vê antes de criar a conta.
// Tudo aqui descreve o que a plataforma realmente faz: nada de depoimento, número de alunos
// ou promessa de aprovação. Se um recurso sair do ar, tire a linha dele daqui também.

import { useEffect } from 'react';
import InstalarApp from './InstalarApp.jsx';
import Rodape from './Rodape.jsx';
import telaPainel from '../assets/telas/painel.webp';
import telaCelular from '../assets/telas/celular.webp';
import telaCronograma from '../assets/telas/cronograma.webp';
import telaQuestao from '../assets/telas/questao.webp';
import telaDesempenho from '../assets/telas/desempenho.webp';
import telaLeitura from '../assets/telas/leitura.webp';
import { NO_GRATUITO, SO_NO_COMPLETO } from '../data/planos.js';
import { CONTATO, DIAS_TESTE, PLANO_PERIODO, PLANO_PRECO } from '../data/config.js';

// ----- mexa aqui quando fechar os valores -----
export const PLANO = {
  preco: PLANO_PRECO,
  periodo: PLANO_PERIODO,
  diasTeste: DIAS_TESTE,
  contato: CONTATO.email,
};

// Telas reais do app, tiradas com dados de exemplo (nenhum dado de usuário). Mudou muito a tela? Tire a imagem de novo.
// Os quatro destaques aparecem com imagem; recurso novo entra, em uma frase, na lista MAIS_RECURSOS.
const DESTAQUES = [
  {
    titulo: 'O edital em PDF vira cronograma',
    texto: 'A plataforma lê as matérias, os tópicos e as datas e distribui tudo nos seus horários, até o dia da prova. Perdeu um dia? É só replanejar.',
    img: telaCronograma,
    alt: 'Tela do cronograma: os estudos de hoje com horário e tópico, e as revisões marcadas para o dia.',
  },
  {
    titulo: 'Questões com correção na hora',
    texto: 'Filtre por matéria, assunto, banca, ano e dificuldade. Depois de responder, veja a opção correta e o comentário.',
    img: telaQuestao,
    alt: 'Tela de uma questão de Língua Portuguesa respondida, com a resposta marcada e a opção correta em destaque.',
  },
  {
    titulo: 'Você vê onde está errando',
    texto: 'Acerto por matéria e por assunto, comparado com a sua meta. O que está abaixo dela aparece primeiro.',
    img: telaDesempenho,
    alt: 'Tela de desempenho: barras com o acerto em cada disciplina e aviso nas que estão abaixo da meta.',
  },
  {
    titulo: 'Leitura em voz alta',
    selo: 'Plano completo',
    texto: 'Leia o livro em voz alta: a plataforma escreve o que você leu e soma só o tempo de leitura. Funciona no Chrome e no Edge, no computador e no Android.',
    img: telaLeitura,
    alt: 'Tela da leitura em voz alta: resumo diário com o tempo lido em cada dia.',
  },
];

// Ao publicar outro lote de questões, atualize o número aqui.
const MAIS_RECURSOS = [
  ['camadas', 'Mais de um concurso', 'num cronograma só, com prioridade'],
  ['datas', 'Datas do edital', 'no calendário, no seu fuso'],
  ['leis', 'Lei seca', 'com treino de completar os artigos'],
  ['cartoes', 'Flashcards', 'que voltam na hora de revisar'],
  ['rotina', 'Revisões espaçadas', 'em 1, 7, 14 e 30 dias'],
  ['conteudo', 'Edital por tópico', 'para marcar o que já estudou'],
  ['cronometro', 'Cronômetro e pomodoro', 'que viram registro de estudo'],
  ['biblioteca', 'Biblioteca', 'de PDF, imagem e Word por matéria'],
  ['importar', 'Sua prova em PDF', 'vira questões para resolver'],
  ['discursiva', '2ª fase da OAB', '70 treinos de Constitucional'],
  ['receita', 'Receita Federal', '140 questões inéditas'],
  ['celular', 'No celular', 'aplicativo com lembretes'],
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
  rotina: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="M12 13v3l2 1" /></>,
  cronometro: <><circle cx="12" cy="14" r="7.5" /><path d="M12 10v4l2.5 1.5M9.5 2.5h5M12 2.5v4" /></>,
  discursiva: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  datas: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="M9 15.5l2 2 4-4" /></>,
  leis: <><path d="M12 3v18M7 21h10M5 7h14" /><path d="M5 7l-3 7h6zM19 7l-3 7h6z" /></>,
  cartoes: <><rect x="3" y="8" width="13" height="12" rx="2" /><path d="M8 8V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3" /></>,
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
          <div className="vt-chamada-texto">
            <p className="vt-selo">Plataforma de estudos para concursos</p>
            <h1>
              Seu edital vira cronograma. <span>Seu estudo vira resultado.</span>
            </h1>
            <p className="vt-lead">
              Importe o edital, receba o cronograma até o dia da prova, resolva questões e acompanhe o seu desempenho
              matéria por matéria.
            </p>
            <div className="vt-botoes">
              <button className="vt-btn vt-btn-ciano vt-btn-grande" onClick={aoCriarConta}>
                Testar grátis por {PLANO.diasTeste} dias
              </button>
              <button className="vt-btn vt-btn-contorno vt-btn-grande" onClick={aoEntrar}>Já tenho conta</button>
            </div>
            <p className="vt-nota">Sem cartão de crédito. Depois do teste, continue no plano gratuito.</p>
          </div>
          <figure className="vt-telas">
            <div className="vt-monitor">
              <img src={telaPainel} width="1500" height="990" alt="Painel de desempenho do EstudaAí: tempo de estudo, questões resolvidas, acerto geral e estimativa de nota." />
            </div>
            <div className="vt-celular">
              <img src={telaCelular} width="600" height="1200" alt="Cronograma do dia no celular, com os estudos e as revisões de hoje." />
            </div>
            <figcaption>Telas do EstudaAí com dados de exemplo</figcaption>
          </figure>
        </section>
      </div>

      {/* recursos: quatro destaques com a tela e o resto em lista curta */}
      <section className="vt-caixa vt-secao">
        <h2 className="vt-titulo">O que você tem desde o primeiro dia</h2>
        <p className="vt-sub">Nos primeiros {PLANO.diasTeste} dias, tudo liberado. Depois, <a href="#planos">veja o que fica em cada plano</a>.</p>
        <div className="vt-destaques">
          {DESTAQUES.map((d) => (
            <article key={d.titulo} className="vt-destaque">
              <div className="vt-destaque-texto">
                {d.selo && <span className="vt-tag">{d.selo}</span>}
                <h3>{d.titulo}</h3>
                <p>{d.texto}</p>
              </div>
              <div className="vt-recorte">
                <img src={d.img} width="944" height="870" loading="lazy" alt={d.alt} />
              </div>
            </article>
          ))}
        </div>

        <h3 className="vt-mais-titulo">E também</h3>
        <ul className="vt-mais">
          {MAIS_RECURSOS.map(([ico, nome, resto]) => (
            <li key={nome}>
              <Icone nome={ico} />
              <span><b>{nome}</b> {resto}</span>
            </li>
          ))}
        </ul>
        <div className="vt-instalar"><InstalarApp className="vt-btn" /></div>
      </section>

      {/* como funciona */}
      <section className="vt-caixa vt-secao">
        <h2 className="vt-titulo">Comece em três passos</h2>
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
        <h2 className="vt-titulo">Comece grátis, assine se precisar de mais</h2>
        <div className="vt-planos">
          <div className="vt-preco vt-preco-gratis">
            <div className="vt-preco-topo">
              <span className="vt-preco-selo">Gratuito</span>
              <p className="vt-preco-valor"><b>R$ 0</b></p>
              <p className="vt-preco-teste">Sem prazo para acabar</p>
            </div>
            <div className="vt-preco-corpo">
              <ul>
                {NO_GRATUITO.map((l) => (
                  <li key={l}><span className="vt-check" aria-hidden="true">✓</span><span>{l}</span></li>
                ))}
              </ul>
              <button className="vt-btn vt-btn-claro" style={{ width: '100%' }} onClick={aoCriarConta}>Criar conta grátis</button>
              <p className="sub peq" style={{ margin: '8px 0 0' }}>Não pede cartão.</p>
            </div>
          </div>
          <div className="vt-preco vt-preco-completo">
            <p className="vt-preco-faixa">Todas as ferramentas</p>
            <div className="vt-preco-topo">
              <span className="vt-preco-selo">Completo</span>
              <p className="vt-preco-valor">
                <b>{PLANO.preco}</b><span>{PLANO.periodo}</span>
              </p>
              <p className="vt-preco-teste">Comece com {PLANO.diasTeste} dias grátis</p>
            </div>
            <div className="vt-preco-corpo">
              <ul>
                <li><span className="vt-check" aria-hidden="true">✓</span><b>Tudo do gratuito e mais:</b></li>
                {SO_NO_COMPLETO.map((l) => (
                  <li key={l}><span className="vt-check" aria-hidden="true">✓</span><span>{l}</span></li>
                ))}
              </ul>
              <button className="vt-btn vt-btn-ciano vt-btn-grande" style={{ width: '100%' }} onClick={aoCriarConta}>Testar por {PLANO.diasTeste} dias</button>
              <p className="sub peq" style={{ margin: '8px 0 0' }}>Cancele quando quiser, sem multa.</p>
            </div>
          </div>
        </div>
      </section>

      {/* dúvidas */}
      <section className="vt-caixa vt-secao">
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
