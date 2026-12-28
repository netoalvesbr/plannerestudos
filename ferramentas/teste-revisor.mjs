// Confere o revisor do texto lido com o dicionário de verdade.
// Rodar na pasta do projeto:  node ferramentas/teste-revisor.mjs

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { lugaresDe, revisar, sugestoesPara, topicosDo, trocarAchado } from '../src/lib/revisor.js';

const { loadModule } = createRequire(import.meta.url)('hunspell-asm');
const f = await loadModule();
const abrir = (n) => f.mountBuffer(readFileSync(new URL(`../public/dicionario/pt-BR.${n}.txt`, import.meta.url)), n);
const h = f.create(abrir('aff'), abrir('dic'));
const dic = { conferir: async (ps) => ps.map((p) => h.spell(p)), sugerir: async (p) => h.suggest(p) };

let erros = 0;
const conferir = (nome, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) erros++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} | ${nome}`);
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        veio:     ${JSON.stringify(real)}`);
};

// ---------- texto certo não pode ser apontado
const CERTO = `Tópico 4.1 – Interpretação conforme a Constituição

A hermenêutica **juspositivista** de Hans Kelsen e de Zagrebelsky, segundo o STF (ADPF 54, art. 5º, inciso XIV), é ==infraconstitucional== e __transconstitucional__. Torná-la, fazê-las, diferenciá-lo e reformá-la. O habeas corpus tem efeito erga omnes e ex tunc. Os estados-membros, o vice-presidente e o pós-positivismo. Checks and balances, backlash, accountability. O mandado de segurança e o iminente perigo.`;
conferir('texto certo passa limpo', (await revisar(CERTO, { dic })).map((a) => a.palavra), []);

// ---------- erros tirados de leituras reais: a sugestão certa vem primeiro
for (const [errada, certa] of [
  ['deverc', 'dever'], ['montesquie', 'Montesquieu'], ['derrida', 'Derrida'], ['habermas', 'Habermas'],
  ['Hanskel', 'Hans Kelsen'], ['uadbolos', 'Uadi Lammêgo Bulos'], ['gutember', 'Gutenberg'], ['savini', 'Savigny'],
  ['durkeim', 'Durkheim'], ['ponderaveis', 'ponderáveis'], ['constituitivo', 'constitutivo'], ['bionívoca', 'biunívoca'],
  ['emendaáveis', 'emendáveis'], ['infraestratais', 'infraestatais'], ['Constituitivo', 'Constitutivo'],
]) {
  const [a] = await revisar(`sobre ${errada} aqui`, { dic });
  conferir(`${errada} → ${certa}`, a && (await sugestoesPara(a, dic))[0], certa);
}
for (const [errada, certa] of [
  ['mandamento de ontológico', 'deontológico'], ['o jus positivismo', 'juspositivismo'], ['efeito ex tunk', 'ex tunc'],
  ['as cláusulas pétrias', 'cláusulas pétreas'], ['a cláusula pétria', 'cláusula pétrea'], ['norma de de direito', 'de'],
]) {
  const [a] = await revisar(errada, { dic });
  conferir(`${errada} → ${certa}`, a?.sugestoes[0], certa);
}

// ---------- trocar
const T = 'Montesquie disse. Para montesquie, ==montesquie== vale; montesquiez não.';
const [m] = await revisar(T, { dic });
conferir('conta as vezes', m.vezes, 3);
conferir('acha os lugares', lugaresDe(m, T).length, 3);
conferir('troca em todos, sem mexer na marca', trocarAchado(T, m, 'Montesquieu').texto, 'Montesquieu disse. Para Montesquieu, ==Montesquieu== vale; montesquiez não.');
conferir('respeita a maiúscula', trocarAchado('Deverc e deverc', { tipo: 'palavra', palavra: 'deverc' }, 'dever').texto, 'Dever e dever');
conferir('palavra aprendida não volta', (await revisar('o sergitada', { dic, certas: ['sergitada'] })).length, 0);

// ---------- tópicos
const D = 'Início.\n\nTópico 1 – Conceito\n\nTexto a.\n\n# Título\n\nTexto b.';
conferir('tópicos', topicosDo(D).map((t) => [t.titulo, D.slice(t.ini, t.fim).trim()]), [['Tópico 1 – Conceito', 'Tópico 1 – Conceito\n\nTexto a.'], ['Título', '# Título\n\nTexto b.']]);

console.log(erros ? `\n${erros} falha(s)` : '\nTodos passaram.');
if (erros) process.exit(1);
