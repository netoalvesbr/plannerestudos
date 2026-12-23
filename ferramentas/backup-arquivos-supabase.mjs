// Baixa todos os arquivos do armazenamento (Storage) de um projeto Supabase e confere o tamanho de cada um.
// Uso: SUPABASE_URL=... SUPABASE_CHAVE=... node ferramentas/backup-arquivos-supabase.mjs <pasta-de-saida>
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const chave = process.env.SUPABASE_CHAVE;
const saida = process.argv[2];
if (!url || !chave || !saida) {
  console.error("Faltam SUPABASE_URL, SUPABASE_CHAVE ou a pasta de saída.");
  process.exit(1);
}
const raiz = path.resolve(saida);
const cabecalhos = { apikey: chave, Authorization: `Bearer ${chave}` };
const PAGINA = 100;

async function pedir(caminho, opcoes = {}) {
  for (let tentativa = 1; ; tentativa++) {
    let erro;
    try {
      const r = await fetch(`${url}/storage/v1/${caminho}`, {
        ...opcoes,
        headers: { ...cabecalhos, ...opcoes.headers },
        signal: AbortSignal.timeout(120_000),
      });
      const corpo = Buffer.from(await r.arrayBuffer());
      if (r.ok) return corpo;
      erro = new Error(`Resposta ${r.status} do armazenamento`);
      if (r.status < 500 && r.status !== 429) tentativa = 4;
    } catch (e) {
      erro = e;
    }
    if (tentativa >= 4) throw erro;
    await new Promise((ok) => setTimeout(ok, 1000 * 2 ** tentativa));
  }
}

async function* listar(balde, prefixo = "") {
  for (let offset = 0; ; offset += PAGINA) {
    const itens = JSON.parse(
      await pedir(`object/list/${encodeURIComponent(balde)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefix: prefixo, limit: PAGINA, offset, sortBy: { column: "name", order: "asc" } }),
      }),
    );
    for (const item of itens) {
      const nome = prefixo ? `${prefixo}/${item.name}` : item.name;
      if (item.id === null) yield* listar(balde, nome); // pasta
      else yield { nome, tamanho: item.metadata?.size };
    }
    if (itens.length < PAGINA) return;
  }
}

const baldes = JSON.parse(await pedir("bucket"));
if (!baldes.length) throw new Error("Nenhuma pasta encontrada: confira a chave.");
let total = 0;
let bytes = 0;
for (const { id } of baldes) {
  let n = 0;
  for await (const { nome, tamanho } of listar(id)) {
    const destino = path.resolve(raiz, id, nome);
    if (!destino.startsWith(raiz + path.sep)) throw new Error("Nome de arquivo inválido no armazenamento.");
    const codificado = nome.split("/").map(encodeURIComponent).join("/");
    const corpo = await pedir(`object/${encodeURIComponent(id)}/${codificado}`);
    if (tamanho != null && corpo.length !== Number(tamanho)) throw new Error(`Um arquivo de "${id}" veio incompleto.`);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, corpo);
    n++;
    bytes += corpo.length;
  }
  console.log(`${id}: ${n} arquivo(s)`);
  total += n;
}
if (!total) throw new Error("Nenhum arquivo copiado.");
console.log(`Total: ${total} arquivo(s), ${(bytes / 1e6).toFixed(1)} MB`);
