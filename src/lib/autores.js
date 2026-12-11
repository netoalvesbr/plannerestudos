// 📚 Lista de autores conhecidos, para a leitura em voz alta acertar a grafia do nome e
// deixá-lo em negrito.
//
// Para que serve: ao ler "a classificação de Pinto Ferreira", o navegador às vezes escreve
// "Pinto Ferreira", às vezes "pinto ferreira" e às vezes algo parecido ("Uad Lamego Bulos"
// em vez de "Uadi Lammêgo Bulos"). Com esta lista a plataforma conserta a grafia, marca o
// nome em negrito e ainda avisa quais nomes convém conferir na internet.
//
// Como crescer esta lista: basta acrescentar o nome na lista certa, do jeito correto de
// escrever. Nada mais precisa ser mudado no programa.

/** Nomes completos (duas palavras ou mais). A comparação perdoa pequenos erros de grafia. */
export const AUTORES = [
  // Constitucional e teoria do Estado
  'Pinto Ferreira', 'Uadi Lammêgo Bulos', 'José Afonso da Silva', 'Paulo Bonavides',
  'Pedro Lenza', 'Marcelo Novelino', 'Nathalia Masson', 'Bernardo Gonçalves Fernandes',
  'Gilmar Ferreira Mendes', 'Paulo Gustavo Gonet Branco', 'Luís Roberto Barroso',
  'Alexandre de Moraes', 'Manoel Gonçalves Ferreira Filho', 'Celso Ribeiro Bastos',
  'Dirley da Cunha Júnior', 'André Ramos Tavares', 'Kildare Gonçalves Carvalho',
  'Walber de Moura Agra', 'Ingo Wolfgang Sarlet', 'Daniel Sarmento', 'Virgílio Afonso da Silva',
  'Raul Machado Horta', 'Michel Temer', 'Zeno Veloso', 'Vicente Paulo', 'Marcelo Alexandrino',
  'José Joaquim Gomes Canotilho', 'Konrad Hesse', 'Carl Schmitt', 'Ferdinand Lassalle',
  'Peter Häberle', 'Karl Loewenstein', 'Georg Jellinek', 'Emmanuel Joseph Sieyès',
  'Hans Kelsen', 'Herbert Hart', 'Ronald Dworkin', 'Robert Alexy', 'Norberto Bobbio',
  'Jürgen Habermas', 'Niklas Luhmann', 'John Rawls', 'Luigi Ferrajoli', 'Mauro Cappelletti',
  'Gustav Radbruch', 'John Austin', 'Jeremy Bentham', 'Miguel Reale',
  'Tércio Sampaio Ferraz Júnior', 'Jean-Jacques Rousseau', 'Montesquieu', 'John Locke',
  'Thomas Hobbes', 'Alexis de Tocqueville',
  // Administrativo
  'Celso Antônio Bandeira de Mello', 'Maria Sylvia Zanella Di Pietro', 'Hely Lopes Meirelles',
  'José dos Santos Carvalho Filho', 'Matheus Carvalho', 'Rafael Carvalho Rezende Oliveira',
  'Marçal Justen Filho', 'Diógenes Gasparini', 'Odete Medauar', 'Lúcia Valle Figueiredo',
  'Gustavo Binenbojm', 'Fernanda Marinela', 'Alexandre Mazza', 'Ronny Charles',
  // Civil e processo civil
  'Pablo Stolze Gagliano', 'Flávio Tartuce', 'Carlos Roberto Gonçalves', 'Maria Helena Diniz',
  'Nelson Rosenvald', 'Cristiano Chaves de Farias', 'Orlando Gomes', 'Pontes de Miranda',
  'Clóvis Beviláqua', 'Caio Mário da Silva Pereira', 'Washington de Barros Monteiro',
  'Sérgio Cavalieri Filho', 'Sílvio de Salvo Venosa', 'Fredie Didier Júnior',
  'Nelson Nery Júnior', 'Humberto Theodoro Júnior', 'Cândido Rangel Dinamarco',
  'Ada Pellegrini Grinover', 'Alexandre Freitas Câmara', 'Daniel Amorim Assumpção Neves',
  'Marcus Vinicius Rios Gonçalves',
  // Penal e processo penal
  'Rogério Greco', 'Cezar Roberto Bitencourt', 'Guilherme de Souza Nucci',
  'Damásio Evangelista de Jesus', 'Fernando Capez', 'Cleber Masson', 'Rogério Sanches Cunha',
  'Renato Brasileiro de Lima', 'Aury Lopes Júnior', 'Eugênio Pacelli de Oliveira',
  'Norberto Avena', 'Luiz Regis Prado', 'Juarez Cirino dos Santos', 'Claus Roxin',
  'Günther Jakobs', 'Cesare Beccaria', 'Francisco de Assis Toledo',
  // Tributário e financeiro
  'Leandro Paulsen', 'Ricardo Alexandre', 'Eduardo Sabbag', 'Luciano Amaro',
  'Hugo de Brito Machado', 'Paulo de Barros Carvalho', 'Geraldo Ataliba',
  'Roque Antonio Carrazza', 'Aliomar Baleeiro', 'Harrison Leite',
  // Trabalho e previdenciário
  'Maurício Godinho Delgado', 'Amauri Mascaro Nascimento', 'Sérgio Pinto Martins',
  'Vólia Bomfim Cassar', 'Carlos Alberto Pereira de Castro', 'João Batista Lazzari',
  'Frederico Amado', 'Hermes Arrais Alencar', 'Wagner Balera', 'Fábio Zambitte Ibrahim',
  'Marisa Ferreira dos Santos',
];

/**
 * Sobrenomes que valem sozinhos ("segundo Kelsen"). Aqui a grafia tem de bater exatamente
 * (fora os acentos), porque palavra curta parecida demais confundiria com texto comum.
 */
export const AUTORES_CURTOS = [
  'Kelsen', 'Canotilho', 'Bulos', 'Hart', 'Dworkin', 'Alexy', 'Bobbio', 'Habermas',
  'Luhmann', 'Jellinek', 'Lassalle', 'Häberle', 'Loewenstein', 'Schmitt', 'Sieyès',
  'Montesquieu', 'Rousseau', 'Rawls', 'Ferrajoli', 'Cappelletti', 'Radbruch', 'Barroso',
  'Lenza', 'Novelino', 'Masson', 'Sarlet', 'Sarmento', 'Tartuce', 'Stolze', 'Sabbag',
  'Didier', 'Nucci', 'Greco', 'Bitencourt', 'Pacelli', 'Meirelles', 'Medauar', 'Gasparini',
  'Bonavides', 'Mazza', 'Marinela', 'Paulsen', 'Carrazza', 'Ataliba', 'Beccaria', 'Roxin',
  'Jakobs', 'Venosa', 'Dinamarco', 'Grinover', 'Beviláqua', 'Ihering', 'Savigny',
];

/**
 * Como o navegador costuma errar o nome. Serve para os casos em que a diferença é grande
 * demais para a comparação por semelhança resolver.
 * Escreva sempre em minúsculas e sem acento.
 */
export const GRAFIAS = {
  'uad lamego bulos': 'Uadi Lammêgo Bulos',
  'uadi lamego bulos': 'Uadi Lammêgo Bulos',
  'uade lamego bulos': 'Uadi Lammêgo Bulos',
  'wad lamego bulos': 'Uadi Lammêgo Bulos',
  'erbert hart': 'Herbert Hart',
  'herbert art': 'Herbert Hart',
  'erbert art': 'Herbert Hart',
  'rans kelsen': 'Hans Kelsen',
  'ans kelsen': 'Hans Kelsen',
  'pedro lenza': 'Pedro Lenza',
  'pedro lensa': 'Pedro Lenza',
  'canoti lho': 'José Joaquim Gomes Canotilho',
  'gomes canotilho': 'José Joaquim Gomes Canotilho',
  'pinto ferreira': 'Pinto Ferreira',
  'dirley da cunha junior': 'Dirley da Cunha Júnior',
  'di pietro': 'Maria Sylvia Zanella Di Pietro',
  'bandeira de mello': 'Celso Antônio Bandeira de Mello',
  'hely lopes': 'Hely Lopes Meirelles',
  'jose afonso': 'José Afonso da Silva',
  'gilmar mendes': 'Gilmar Ferreira Mendes',
  'gonet branco': 'Paulo Gustavo Gonet Branco',
  'barroso': 'Luís Roberto Barroso',
  'rubens limongi': 'Rubens Limongi França',
};

/**
 * Nomes que NÃO são autor, mesmo vindo depois de "segundo" ou "conforme". Evita deixar em
 * negrito o nome de tribunal, de lei ou de instituição.
 * Em minúsculas e sem acento.
 */
export const NAO_AUTOR = new Set([
  'supremo', 'superior', 'tribunal', 'stf', 'stj', 'tse', 'tst', 'tcu', 'constituicao',
  'carta', 'codigo', 'lei', 'decreto', 'emenda', 'sumula', 'congresso', 'senado', 'camara',
  'poder', 'uniao', 'estado', 'municipio', 'brasil', 'republica', 'presidente', 'ministerio',
  'ministro', 'procuradoria', 'defensoria', 'conselho', 'assembleia', 'direito', 'teoria',
  'doutrina', 'jurisprudencia', 'corte', 'juizado', 'justica', 'advocacia', 'oab', 'inss',
  'administracao', 'governo', 'comissao', 'secretaria', 'universidade', 'escola', 'banca',
  'cespe', 'cebraspe', 'fgv', 'idecan', 'vunesp', 'artigo', 'inciso', 'paragrafo', 'alinea',
  'capitulo', 'titulo', 'secao', 'topico', 'item', 'anexo', 'tabela', 'quadro', 'figura',
]);
