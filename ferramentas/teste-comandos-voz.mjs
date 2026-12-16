// Confere os comandos de voz da leitura em voz alta ("errei, reescreva o inciso onze").
// Rodar na pasta do projeto:  node ferramentas/teste-comandos-voz.mjs

import { acharComando, aplicarComando } from '../src/lib/comandosVoz.js';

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

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
