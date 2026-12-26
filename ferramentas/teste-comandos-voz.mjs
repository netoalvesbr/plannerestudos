// Confere os comandos de voz da leitura em voz alta ("errei, reescreva o inciso onze").
// Rodar na pasta do projeto:  node ferramentas/teste-comandos-voz.mjs

import { acharComando, aplicarComando, comandoNosPalpites, corridoDe, reencaixar } from '../src/lib/comandosVoz.js';

const t = (texto) => ({ texto });
let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = real === esperado;
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};

// 1) o caso real: inciso lido ao contrário
let trechos = [t('Compete privativamente à União legislar sobre o inciso XI transporte e trânsito.')];
let cmd = acharComando('errei, reescreva o inciso onze');
conferir('acha o comando com referência', cmd?.descricao, 'inciso XI');
let r = aplicarComando(trechos, cmd);
conferir('apaga do inciso XI em diante', r.trechos[0].texto, 'Compete privativamente à União legislar sobre o');
conferir('diz o que apagou', r.apagado, 'inciso XI transporte e trânsito.');

// 2) "errei" sozinho apaga o último trecho
trechos = [t('Primeira parte certa.'), t('segunda parte errada')];
cmd = acharComando('errei');
r = aplicarComando(trechos, cmd);
conferir('errei sozinho apaga o último trecho', r.trechos.map((x) => x.texto).join(' | '), 'Primeira parte certa.');

// 3) texto comum não vira comando
conferir('texto comum não aciona', acharComando('o Estado errou ao não prever a hipótese'), null);
conferir('leitura normal não aciona', acharComando('inciso XI trata de trânsito e transporte'), null);

// 4) o que foi dito antes do gatilho é mantido
cmd = acharComando('e também o transporte. Errei, reescreva o inciso onze');
conferir('guarda o que veio antes', cmd?.antes, 'e também o transporte.');

// 5) última frase
trechos = [t('Frase certa. Frase errada aqui.')];
cmd = acharComando('me enganei, apaga a última frase');
r = aplicarComando(trechos, cmd);
conferir('apaga a última frase', r.trechos[0].texto, 'Frase certa.');

// 6) artigo e parágrafo
trechos = [t('Conforme o artigo 5º a casa é asilo inviolável')];
r = aplicarComando(trechos, acharComando('errei, refaz o artigo quinto'));
conferir('apaga do artigo 5º', r.trechos[0].texto, 'Conforme o');
trechos = [t('Está no § 2º do mesmo dispositivo')];
r = aplicarComando(trechos, acharComando('errei, reescreva o parágrafo segundo'));
conferir('apaga do § 2º', r.trechos[0].texto, 'Está no');

// 7) referência que não existe cai no seguro
trechos = [t('Primeiro trecho.'), t('Segundo trecho.')];
r = aplicarComando(trechos, acharComando('errei, reescreva o inciso quarenta'));
conferir('referência inexistente apaga o último', r.trechos.map((x) => x.texto).join(' | '), 'Primeiro trecho.');

// 8) como as pessoas falam de verdade: muletas em volta do "errei"
const texto = (xs) => xs.map((x) => x.texto).join(' | ');
const base = () => [t('Frase certa.'), t('A casa é asilo violável.')];
const falar = (fala, trechos = base()) => {
  const c = acharComando(fala, corridoDe(trechos));
  if (!c) return 'NÃO É COMANDO';
  if (c.tipo === 'troca') return c.texto;
  const b = c.antes ? [...trechos, t(c.antes)] : trechos;
  const s = aplicarComando(b, c).trechos;
  return texto(c.releitura ? [...s, t(c.releitura)] : s);
};
for (const f of ['ah, errei, perdão', 'ah errei perdão', 'opa, errei', 'não, errei', 'me confundi', 'errei aqui', 'perdão', 'ah, desculpa', 'Perdão.', 'apaga o último trecho', 'errei, apaga isso']) {
  conferir(`"${f}" apaga o último trecho`, falar(f), 'Frase certa.');
}
conferir('apaga a última palavra', falar('apaga a última palavra'), 'Frase certa. | A casa é asilo');
conferir('errei a última palavra', falar('errei a última palavra'), 'Frase certa. | A casa é asilo');
conferir('apaga as últimas duas palavras', falar('apaga as últimas duas palavras'), 'Frase certa. | A casa é');
conferir('apaga as três últimas palavras', falar('apaga as três últimas palavras'), 'Frase certa. | A casa');
conferir('errei a palavra asilo', falar('errei a palavra asilo'), 'Frase certa. | A casa é');

// 9) a releitura na mesma fala não se perde e encaixa no ponto certo
conferir('relê do começo', falar('errei, a casa é asilo inviolável'), 'Frase certa. | a casa é asilo inviolável');
conferir('relê do meio', falar('errei, perdão, asilo inviolável do indivíduo'), 'Frase certa. | A casa é | asilo inviolável do indivíduo');
conferir('relê só a palavra', falar('errei, inviolável'), 'Frase certa. | A casa é asilo | inviolável');
conferir('o "não" da releitura fica', falar('errei, não será concedida extradição'), 'Frase certa. | não será concedida extradição');
conferir('inciso com o texto junto', falar('errei, inciso onze trânsito e transporte', [t('Legislar sobre inciso XI transporte.')]), 'Legislar sobre | inciso onze trânsito e transporte');

// 10) "perdão" no meio da leitura (as duas primeiras são de leituras reais)
conferir('século 17 18 perdão', falar('ao fim do século 17 18 perdão e início do século 19'), 'ao fim do século 18 e início do século 19');
conferir('incisos 52 57 perdão', falar('artigo 5º incisos 52 57 perdão da Constituição Federal'), 'artigo 5º incisos 57 da Constituição Federal');
conferir('17 perdão 18', falar('ao fim do século 17 perdão 18'), 'ao fim do século 18');
for (const f of ['o perdão judicial extingue a punibilidade', 'extingue-se pela renúncia ou perdão aceito', 'perdão do ofendido', 'graça anistia perdão indulto', 'perdão judicial nos casos previstos em lei', 'o juiz pode conceder perdão e o réu pode recusar']) {
  conferir(`matéria, não comando: "${f}"`, falar(f), 'NÃO É COMANDO');
}

// 11) trecho enorme: não apaga tudo, e a releitura seguinte acerta o ponto
const longo = 'A norma jurídica estabelece o mandamento deontológico e não se confunde com o texto normativo no qual está prevista isto é a norma não se confunde com o enunciado';
r = aplicarComando([t(`${longo}.`)], acharComando('errei'));
conferir('trecho longo: saem só as últimas 12 palavras', r.apagado.split(' ').length, 12);
conferir('a fala seguinte reencaixa', texto(reencaixar([t(`${longo}.`)], 'texto normativo no qual ela foi prevista').trechos), 'A norma jurídica estabelece o mandamento deontológico e não se confunde com o');
conferir('fala sem relação não mexe em mais nada', reencaixar([t(`${longo}.`)], 'direito administrativo sancionador'), null);

// 12) segundo palpite do navegador
conferir('"é rei" com palpite "errei"', comandoNosPalpites('é rei', ['errei'])?.tipo, 'trecho');
conferir('fala longa não usa palpite', comandoNosPalpites('o monarca é rei de todos', ['errei']), null);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
