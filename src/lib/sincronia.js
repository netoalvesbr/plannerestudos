// Guarda as preferências do aluno (cronogramas, marcações, tempos…) na conta sem perder nada.
// Regras:
//  1. Nunca grava na conta antes de ter lido o que está lá: uma leitura que falha não pode virar
//     "a conta está vazia" e apagar tudo.
//  2. O que foi feito sem conexão fica marcado neste aparelho e sobe quando a conexão volta.
//  3. Se outro aparelho mudou a conta nesse meio tempo, junta as duas versões: compara cada uma com a
//     última versão em comum (a "base") e aproveita o que mudou de cada lado.
// Não conhece o Supabase: quem usa passa as funções de ler e gravar (ver store.js e o teste em ferramentas/).

const ehObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

// igualdade que ignora a ordem das chaves (o banco devolve em outra ordem)
export function igual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => igual(x, b[i]));
  if (!ehObj(a) || !ehObj(b)) return false;
  const k = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...k].every((x) => igual(a[x], b[x]));
}

// listas de textos ou de registros (concursos seguidos, sessões de estudo): soma o que entrou e tira o que saiu
const ehLista = (x) => Array.isArray(x) && x.every((i) => typeof i === 'string' || ehObj(i));
function mesclarListas(base, daqui, conta) {
  const tem = (l, x) => l.some((y) => igual(x, y));
  const ficam = conta.filter((x) => tem(daqui, x) || !tem(base, x));
  return [...ficam, ...daqui.filter((x) => !tem(base, x) && !tem(conta, x))];
}

// base: última versão em comum; daqui: a deste aparelho; conta: a da conta
export function mesclar(base, daqui, conta, caminho = []) {
  if (igual(daqui, conta)) return conta;
  if (igual(daqui, base)) return conta;
  if (igual(conta, base)) return daqui;
  if (ehObj(daqui) && ehObj(conta)) {
    const b = ehObj(base) ? base : {};
    const r = {};
    for (const k of new Set([...Object.keys(conta), ...Object.keys(daqui)])) {
      const v = mesclar(b[k], daqui[k], conta[k], [...caminho, k]);
      if (v !== undefined) r[k] = v;
    }
    return r;
  }
  if (ehLista(daqui) && ehLista(conta)) return mesclarListas(ehLista(base) ? base : [], daqui, conta);
  // segundos estudados no mesmo dia em dois aparelhos: soma
  if (caminho[0] === 'tempos' && typeof daqui === 'number' && typeof conta === 'number') return conta + Math.max(0, daqui - (base || 0));
  return daqui === undefined ? conta : daqui; // apagado aqui e mudado lá: fica o que existe
}

// io: { ler() -> { dados, versao } | null (ainda não há nada na conta); lança erro se falhar
//       gravar(dados, versao) -> nova versão; null se a conta mudou desde "versao"; lança erro se falhar
//       guardar({ prefs, base, primeira }) -> cópia neste aparelho; aoReceber(origem, prefs) -> a tela recebe o que veio da conta }
export function criarSincronia(io, { prefs = {}, base = null, primeira = false } = {}) {
  let daqui = prefs;
  let comum = base;
  // primeira vez com este formato e já havia cópia no aparelho: não dá para saber o que mudou de que lado
  let primeiraLeitura = primeira || base === null;
  let versao; // undefined = a conta ainda não foi lida nesta sessão
  let andamento = null;

  const guardar = () => io.guardar({ prefs: daqui, base: comum, primeira: primeiraLeitura });
  if (base === null) comum = daqui;

  function juntar(dados) {
    const antes = daqui;
    // igual ao que já era feito: a conta vale mais, e o que só existe aqui é mantido. Se mudou algo
    // aqui depois de abrir (a conta estava fora do ar), essa mudança também é mantida.
    daqui = primeiraLeitura ? mesclar(comum, daqui, { ...comum, ...dados }) : mesclar(comum, daqui, dados);
    primeiraLeitura = false;
    comum = dados;
    guardar();
    if (!igual(antes, daqui)) io.aoReceber?.(antes, daqui);
  }

  async function rodar() {
    for (let i = 0; i < 20; i++) {
      if (versao === undefined) {
        const c = await io.ler();
        if (c) {
          juntar(c.dados || {});
          versao = c.versao;
        } else {
          versao = null; // conta nova: nada para juntar
          comum = {};
          primeiraLeitura = false;
        }
      }
      if (versao !== null && igual(daqui, comum)) return;
      if (versao === null && !Object.keys(daqui).length) return;
      const enviado = daqui;
      const nova = await io.gravar(enviado, versao);
      if (nova === null) { versao = undefined; continue; } // outro aparelho gravou antes: lê e junta
      versao = nova;
      comum = enviado;
      guardar();
    }
  }

  // uma gravação por vez; o que mudar no meio vai na volta seguinte. Devolve true se está tudo na conta.
  const enviar = () => {
    andamento ||= rodar().then(() => true, (e) => { console.warn('Falha ao sincronizar com a conta', e); return false; })
      .finally(() => { andamento = null; });
    return andamento;
  };

  return {
    salvar(novas) {
      daqui = novas;
      guardar();
      const indo = andamento;
      return indo ? indo.then((ok) => (ok && igual(daqui, comum) ? true : enviar())) : enviar();
    },
    // confere de novo o que está na conta (outro aparelho pode ter mudado)
    async buscar() {
      if (andamento) await andamento;
      versao = undefined;
      return enviar();
    },
    enviar,
    atuais: () => daqui,
    emDia: () => versao !== undefined && igual(daqui, comum),
  };
}
