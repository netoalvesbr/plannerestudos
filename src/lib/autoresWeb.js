// 🔎 Conferência dos nomes de autores na internet, de graça.
//
// Para que serve: ao terminar a leitura, a plataforma mostra os nomes de doutrinadores que
// ouviu. Antes de guardar, ela procura cada nome na Wikipédia em português e devolve quem
// é aquela pessoa. Se o nome certo for um pouco diferente do que foi ouvido, a tela
// pergunta se a pessoa quer trocar. Isso importa porque, mais tarde, a questão elaborada a
// partir da leitura não pode citar o autor errado.
//
// Por que a Wikipédia: a API é aberta, não cobra, não precisa de cadastro nem de chave e
// libera a consulta direto do navegador (origin=*). Não usamos inteligência artificial
// aqui — é busca simples, e quem decide trocar o nome é sempre a pessoa.
//
// Limites honestos, que a tela precisa dizer: autor sem página na Wikipédia não é
// encontrado (não quer dizer que o nome esteja errado), e sem internet a conferência não
// acontece.

const API = 'https://pt.wikipedia.org/w/api.php';
const ESPERA = 8000;

// Palavras que mostram que a página achada é de uma pessoa que escreve sobre Direito.
const DE_AUTOR = /jurista|advogad|professor|doutrinador|escritor|fil[óo]sof|desembargador|ministr|magistrad|procurador|promotor|juiz|ju[íi]za|soci[óo]log|cientista pol[íi]tic|constitucionalista|penalista|civilista|tributarista|processualista|autor|autora|jurisconsulto/i;

const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const palavras = (t) => semAcento(t).replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2);

/** Quanto o nome achado parece com o nome lido (0 a 1), comparando as palavras. */
function parecido(lido, achado) {
  const a = palavras(lido);
  const b = palavras(achado);
  if (!a.length || !b.length) return 0;
  const iguais = a.filter((w) => b.includes(w)).length;
  return iguais / Math.max(a.length, b.length);
}

/**
 * Procura um nome na Wikipédia em português.
 * Devolve { achou, nome, resumo, link, ehAutor, igual } ou { achou: false, motivo }.
 */
export async function conferirAutor(nome, { sinal } = {}) {
  const busca = String(nome || '').trim();
  if (busca.length < 4) return { achou: false, motivo: 'curto' };
  const url = `${API}?action=query&generator=search&gsrsearch=${encodeURIComponent(busca)}`
    + '&gsrlimit=3&prop=extracts|info&exintro=1&explaintext=1&exlimit=max'
    + '&inprop=url&format=json&origin=*';
  const corta = new AbortController();
  const relogio = setTimeout(() => corta.abort(), ESPERA);
  try {
    const r = await fetch(url, { signal: sinal || corta.signal });
    if (!r.ok) return { achou: false, motivo: 'erro' };
    const dados = await r.json();
    const paginas = Object.values(dados?.query?.pages || {});
    if (!paginas.length) return { achou: false, motivo: 'nada' };
    const opcoes = paginas.map((p) => {
      const resumo = String(p.extract || '').split('\n')[0].trim();
      return {
        nome: p.title,
        resumo: resumo.length > 320 ? `${resumo.slice(0, 317)}…` : resumo,
        link: p.fullurl || `https://pt.wikipedia.org/wiki/${encodeURIComponent(p.title)}`,
        ehAutor: DE_AUTOR.test(resumo),
        semelhanca: parecido(busca, p.title),
      };
    }).filter((o) => o.semelhanca >= 0.34)
      .sort((a, b) => (b.ehAutor - a.ehAutor) || (b.semelhanca - a.semelhanca));
    if (!opcoes.length) return { achou: false, motivo: 'nada' };
    const melhor = opcoes[0];
    return {
      achou: true,
      ...melhor,
      igual: semAcento(melhor.nome) === semAcento(busca),
      outras: opcoes.slice(1, 3),
    };
  } catch (e) {
    return { achou: false, motivo: e.name === 'AbortError' ? 'demorou' : 'rede' };
  } finally {
    clearTimeout(relogio);
  }
}

export const TEXTO_CONFERENCIA = {
  curto: 'Nome curto demais para procurar.',
  nada: 'Não achei esse nome na Wikipédia. Pode estar certo e não ter página — vale conferir na mão.',
  erro: 'A Wikipédia não respondeu agora. Tente de novo mais tarde.',
  demorou: 'A busca demorou demais e foi cancelada.',
  rede: 'Sem internet para conferir os nomes agora.',
};

/** Confere vários nomes, um depois do outro, para não pesar na rede. */
export async function conferirVarios(nomes, { aoResultado, limite = 8 } = {}) {
  const saida = {};
  for (const nome of nomes.slice(0, limite)) {
    const r = await conferirAutor(nome);
    saida[nome] = r;
    aoResultado?.(nome, r);
  }
  return saida;
}

/** Link de busca no Google, para a pessoa conferir por fora. */
export const linkBusca = (nome) => `https://www.google.com/search?q=${encodeURIComponent(`${nome} doutrinador jurista`)}`;
