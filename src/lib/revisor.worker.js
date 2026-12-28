// O dicionário trabalha aqui, fora da tela: procurar sugestões leva tempo e travaria a página.
// Hunspell é o mesmo motor de revisão do LibreOffice e do Firefox; o dicionário é o VERO, do
// projeto brasileiro do LibreOffice (licença em public/dicionario/LICENCA.txt).
// A versão "esm" do pacote chama um módulo como se fosse função e quebra no navegador; a cjs funciona.
// (O build ainda avisa do mesmo defeito em mountBuffer: só afeta arquivo sem nome, e aqui todos têm.)
import { loadModule } from 'hunspell-asm/dist/cjs/index.js';

let pronto = null;

async function carregar(base) {
  const baixar = async (nome) => {
    const r = await fetch(new URL(nome, base));
    if (!r.ok) throw new Error(`dicionário indisponível (${r.status})`);
    return new Uint8Array(await r.arrayBuffer());
  };
  const [fabrica, aff, dic] = await Promise.all([loadModule(), baixar('pt-BR.aff.txt'), baixar('pt-BR.dic.txt')]);
  return fabrica.create(fabrica.mountBuffer(aff, 'pt.aff'), fabrica.mountBuffer(dic, 'pt.dic'));
}

self.onmessage = async ({ data: { id, tipo, base, palavras, palavra } }) => {
  try {
    pronto ||= carregar(base);
    const h = await pronto;
    const r = tipo === 'conferir' ? palavras.map((p) => h.spell(p)) : h.suggest(palavra);
    self.postMessage({ id, r });
  } catch (e) {
    pronto = null; // a próxima tentativa baixa de novo
    self.postMessage({ id, erro: e.message || 'falha ao abrir o dicionário' });
  }
};
