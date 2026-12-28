// 🔊 Cópia de segurança da gravação, no próprio aparelho.
//
// O áudio da leitura ficava só na memória da página: se ela recarregasse antes de a pessoa
// guardar, a gravação inteira se perdia. Agora cada pedaço vai para o IndexedDB (o depósito
// de arquivos do navegador) assim que é gravado, e some de lá quando a leitura é guardada.
// Nada disto vai para a nuvem. Se o navegador não deixar gravar, a leitura segue sem a cópia.

const BANCO = 'estudaai-audio';
const PEDACOS = 'pedacos';

function abrir() {
  return new Promise((ok, falha) => {
    if (typeof indexedDB === 'undefined') {
      falha(new Error('sem IndexedDB'));
      return;
    }
    const p = indexedDB.open(BANCO, 1);
    p.onupgradeneeded = () => p.result.createObjectStore(PEDACOS, { autoIncrement: true }).createIndex('sessao', 'sessao');
    p.onsuccess = () => ok(p.result);
    p.onerror = () => falha(p.error);
  });
}

async function comDeposito(modo, fazer) {
  const db = await abrir();
  try {
    return await new Promise((ok, falha) => {
      const tx = db.transaction(PEDACOS, modo);
      const pedido = fazer(tx.objectStore(PEDACOS));
      tx.oncomplete = () => ok(pedido?.result);
      tx.onerror = () => falha(tx.error);
      tx.onabort = () => falha(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Guarda mais um pedaço da gravação da sessão (`sessao` = a hora em que ela começou). */
export const guardarPedaco = (sessao, blob, { ext, mime }) => comDeposito('readwrite', (d) => d.add({ sessao, blob, ext, mime })).catch(() => {});

/** A gravação que ficou no aparelho: { blob, ext, mime, bytes } ou null. */
export async function lerAudioGuardado(sessao) {
  try {
    const lista = await comDeposito('readonly', (d) => d.index('sessao').getAll(sessao));
    if (!lista?.length) return null;
    const { ext, mime } = lista[0];
    // copia para a memória: o depósito pode ser limpo antes de o download terminar
    const partes = await Promise.all(lista.map((x) => x.blob.arrayBuffer()));
    const blob = new Blob(partes, { type: mime });
    return { blob, ext, mime, bytes: blob.size };
  } catch {
    return null;
  }
}

export const limparAudioGuardado = () => comDeposito('readwrite', (d) => d.clear()).catch(() => {});
