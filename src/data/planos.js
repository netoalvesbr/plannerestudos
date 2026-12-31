// O que cada plano dá direito. É a ÚNICA lista: a página de vendas, a tela 💎 Planos e os
// avisos dentro do app leem daqui. Mudou a regra? Mude aqui e confira também o bloqueio no
// banco (supabase/020_plano_gratuito.sql), que protege o que ocupa espaço no servidor.
//
// Critério: fica no gratuito o que quase não pesa no servidor e já ajuda a estudar;
// fica no completo o que guarda arquivo ou texto na nuvem e as ferramentas de treino avançado.

// Quantos concursos a pessoa acompanha ao mesmo tempo no plano gratuito.
export const CONCURSOS_GRATIS = 1;
// Treinos da 2ª fase da OAB abertos no gratuito (do nº 1 até este número).
export const TREINOS_OAB_GRATIS = 3;

export const NO_GRATUITO = [
  '1 concurso por vez, com o edital importado em PDF',
  'Cronograma com replanejamento e calendário das datas',
  'Estudar agora: aula, resumo, questões e revisão em sequência, com opção de ouvir a aula',
  'Banco de questões e prova do dia, com comentário',
  'Refazer as questões erradas e revisão do dia',
  'Treino de lei seca: completar os artigos com as palavras da lei',
  'Lembretes no celular: revisão do dia e datas dos concursos',
  'Leis, flashcards, mapas mentais e PDF interativo',
  'Cronômetro, registro de estudos e desempenho por matéria',
  'Biblioteca: abrir e baixar os materiais compartilhados',
  `2ª fase da OAB: os ${TREINOS_OAB_GRATIS} primeiros treinos`,
];

export const SO_NO_COMPLETO = [
  'Leitura em voz alta, com o texto guardado na sua conta',
  'Quantos concursos quiser e cronograma combinado',
  'Simulados com tempo',
  'Importar provas em PDF para resolver na plataforma',
  'Enviar os seus arquivos para a biblioteca',
  '2ª fase da OAB: todos os 70 treinos',
];

// Texto mostrado quando a pessoa do gratuito toca em algo do plano completo.
export const MOTIVOS = {
  voz: ['Leitura em voz alta', 'Você lê o livro em voz alta e a plataforma escreve o que você leu, conta o tempo e guarda o texto na sua conta.'],
  concursos: ['Mais de um concurso', `No plano gratuito você acompanha ${CONCURSOS_GRATIS} concurso por vez. Para trocar, toque em “Deixar de acompanhar” ou “Arquivar” no concurso atual, em 🏆 Concursos.`],
  combinado: ['Cronograma combinado', 'Junta as matérias de dois ou mais concursos em um cronograma só.'],
  simulado: ['Simulados com tempo', 'No plano gratuito você continua resolvendo as mesmas questões em “Praticar”, sem limite.'],
  importar: ['Importar provas em PDF', 'Transforma a prova e o gabarito em questões para resolver aqui dentro.'],
  biblioteca: ['Enviar arquivos para a biblioteca', 'No plano gratuito você continua abrindo e baixando os materiais compartilhados.'],
  oab2: ['Todos os 70 treinos da 2ª fase', `No plano gratuito os treinos 1 a ${TREINOS_OAB_GRATIS} ficam abertos por inteiro.`],
};
