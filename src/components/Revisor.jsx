// 🔎 Painel do revisor, dentro do editor do texto lido.
// Mostra as palavras que não existem em português (ou nomes de escritores mal escritos) e
// sugere a certa. Quem decide é sempre a pessoa: nada é trocado sem um clique.
import { useRef, useState } from 'react';
import { conferirAutor, linkBusca, TEXTO_CONFERENCIA } from '../lib/autoresWeb.js';
import { lugaresDe, revisar, sugestoesPara, topicosDo, trocarAchado } from '../lib/revisor.js';

const chave = (a) => a.palavra.toLowerCase();
const MOTIVO = { expressao: 'expressão que o ditado costuma errar', repetida: 'palavra repetida' };

/** A palavra com um pedaço da frase em volta, para a pessoa se situar. */
function Contexto({ texto, lugar }) {
  if (!lugar) return null;
  const a = Math.max(0, lugar.ini - 45);
  const b = Math.min(texto.length, lugar.fim + 45);
  const limpar = (t) => t.replace(/\*\*|==|__|#/g, '').replace(/\s+/g, ' ');
  return (
    <span className="sub peq">
      {a > 0 ? '…' : ''}{limpar(texto.slice(a, lugar.ini))}<b>{texto.slice(lugar.ini, lugar.fim)}</b>{limpar(texto.slice(lugar.fim, b))}{b < texto.length ? '…' : ''}
    </span>
  );
}

function NomeNaInternet({ palavra, aoTrocar }) {
  const [r, setR] = useState(null);
  const buscar = async () => {
    setR({ buscando: true });
    setR(await conferirAutor(palavra));
  };
  if (!r) return <button type="button" className="btn peq" onClick={buscar}>🌐 É um nome? Procurar</button>;
  if (r.buscando) return <span className="sub peq" role="status">Procurando…</span>;
  if (!r.achou) {
    return (
      <span className="sub peq">
        ✗ {TEXTO_CONFERENCIA[r.motivo] || 'Não deu para conferir agora.'}{' '}
        <a href={linkBusca(palavra)} target="_blank" rel="noopener noreferrer">procurar no Google</a>
      </span>
    );
  }
  return (
    <span className="sub peq">
      → <b>{r.nome}</b> — {r.resumo || 'sem resumo'}{' '}
      <button type="button" className="btn peq" onClick={() => aoTrocar(r.nome)}>Trocar para “{r.nome}”</button>
    </span>
  );
}

/**
 * `selecao()` devolve [início, fim] do que está selecionado no campo de texto;
 * `aoTrocar(textoNovo, mensagem)` aplica a correção; `aoMostrar(início, fim)` leva o cursor até lá.
 */
export default function Revisor({ texto, selecao, aoTrocar, aoMostrar, aoFechar, certas = [], aoAprender }) {
  const [onde, setOnde] = useState(() => {
    const [a, b] = selecao();
    return b - a > 1 ? 'selecao' : 'tudo';
  });
  const [estado, setEstado] = useState(null); // { fase, achados, trecho, erro }
  const vez = useRef(0);
  const topicos = topicosDo(texto);

  // O trecho revisado é reencontrado pelo conteúdo: assim a correção cai no lugar certo mesmo
  // que o texto de antes dele tenha mudado de tamanho.
  const limites = (trecho) => {
    if (trecho == null) return null;
    const ini = texto.indexOf(trecho);
    return ini < 0 ? null : [ini, ini + trecho.length];
  };

  const comecar = async () => {
    vez.current += 1;
    const minha = vez.current;
    let trecho = texto;
    if (onde === 'selecao') {
      const [a, b] = selecao();
      if (b - a < 2) {
        setEstado({ fase: 'erro', erro: 'Selecione antes, no texto, o trecho que você quer revisar.' });
        return;
      }
      trecho = texto.slice(a, b);
    } else if (onde !== 'tudo') {
      const t = topicos[Number(onde)];
      if (!t) return;
      trecho = texto.slice(t.ini, t.fim);
    }
    setEstado({ fase: 'revisando' });
    try {
      const achados = await revisar(trecho, { certas });
      if (vez.current !== minha) return;
      setEstado({ fase: 'pronto', achados, trecho, total: achados.length });
      // as sugestões vão aparecendo na ordem da lista
      for (const a of achados) {
        const sugestoes = await sugestoesPara(a);
        if (vez.current !== minha) return;
        setEstado((e) => ({ ...e, achados: e.achados.map((x) => (chave(x) === chave(a) ? { ...x, sugestoes } : x)) }));
      }
    } catch (e) {
      if (vez.current === minha) setEstado({ fase: 'erro', erro: `Não consegui abrir o dicionário (${e.message}). Confira a internet e tente de novo.` });
    }
  };

  const tirar = (a) => setEstado((e) => ({ ...e, achados: e.achados.filter((x) => chave(x) !== chave(a)) }));

  const trocar = (a, nova) => {
    const certa = nova.trim();
    const lim = limites(estado.trecho);
    if (!certa) return;
    if (!lim) {
      setEstado({ fase: 'erro', erro: 'O texto mudou depois da revisão. Clique em Revisar de novo.' });
      return;
    }
    const r = trocarAchado(estado.trecho, a, certa);
    aoTrocar(texto.slice(0, lim[0]) + r.texto + texto.slice(lim[1]), `✓ “${a.palavra}” virou “${certa}”${r.vezes > 1 ? ` em ${r.vezes} lugares` : ''}.`);
    setEstado((e) => ({ ...e, trecho: r.texto, achados: e.achados.filter((x) => chave(x) !== chave(a)) }));
  };

  const mostrar = (a) => {
    const lim = limites(estado.trecho);
    const l = lim && lugaresDe(a, estado.trecho)[0];
    if (l) aoMostrar(lim[0] + l.ini, lim[0] + l.fim);
  };

  const achados = estado?.achados || [];
  return (
    <section className="card revisor" aria-label="Revisor do texto">
      <div className="linha entre">
        <b>🔎 Revisor</b>
        <button type="button" className="btn peq" onClick={aoFechar}>✕ Fechar</button>
      </div>
      <div className="linha" style={{ gap: 6, margin: '8px 0', alignItems: 'end' }}>
        <label className="campo" style={{ flex: '1 1 200px', margin: 0 }}>O que revisar
          <select value={onde} onChange={(e) => setOnde(e.target.value)}>
            <option value="tudo">O texto todo</option>
            <option value="selecao">Só o que eu selecionei</option>
            {topicos.length > 0 && (
              <optgroup label="Um tópico">
                {topicos.map((t, i) => <option key={`${t.ini}-${t.titulo}`} value={String(i)}>{t.titulo}</option>)}
              </optgroup>
            )}
          </select>
        </label>
        <button type="button" className="btn pri" onMouseDown={(e) => e.preventDefault()} onClick={comecar} disabled={estado?.fase === 'revisando'}>
          {estado?.fase === 'revisando' ? 'Revisando…' : 'Revisar'}
        </button>
      </div>

      <div role="status" className="sub peq">
        {!estado && 'Na primeira vez o dicionário é baixado (perto de 2 MB). Seu texto não sai deste aparelho.'}
        {estado?.fase === 'revisando' && 'Abrindo o dicionário e lendo o texto…'}
        {estado?.fase === 'pronto' && (achados.length
          ? `${achados.length} ${achados.length === 1 ? 'palavra para conferir' : 'palavras para conferir'}. Nada é trocado sem o seu clique.`
          : estado.total ? '✓ Você conferiu tudo.' : '✓ Não achei palavra errada.')}
      </div>
      {estado?.fase === 'erro' && <p className="aviso" role="alert" style={{ marginBottom: 0 }}>⚠ {estado.erro}</p>}

      {achados.length > 0 && (
        <ul className="revisor-lista">
          {achados.map((a) => {
            const lugar = lugaresDe(a, estado.trecho)[0];
            return (
              <li key={chave(a)}>
                <div>
                  <b>{a.palavra}</b>
                  <span className="sub peq">
                    {a.vezes > 1 ? ` · ${a.vezes} vezes` : ''}
                    {a.nome ? ' · parece nome de escritor' : MOTIVO[a.tipo] ? ` · ${MOTIVO[a.tipo]}` : ''}
                  </span>
                </div>
                <Contexto texto={estado.trecho} lugar={lugar} />
                <div className="linha" style={{ gap: 6 }}>
                  {!a.sugestoes && <span className="sub peq">Procurando sugestões…</span>}
                  {a.sugestoes?.map((s) => (
                    <button key={s} type="button" className="btn peq pri" onClick={() => trocar(a, s)} aria-label={`Trocar ${a.palavra} por ${s}`}>{s}</button>
                  ))}
                  {a.sugestoes?.length === 0 && <span className="sub peq">Sem sugestão.</span>}
                </div>
                <div className="linha" style={{ gap: 6 }}>
                  <form className="linha" style={{ gap: 6, flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); trocar(a, new FormData(e.currentTarget).get('certa')); }}>
                    <input name="certa" type="text" placeholder="Escrever a certa" aria-label={`Escrever a forma certa de ${a.palavra}`} style={{ maxWidth: 170 }} />
                    <button type="submit" className="btn peq">Trocar</button>
                  </form>
                  <button type="button" className="btn peq" onClick={() => mostrar(a)}>👁 Mostrar</button>
                  <button type="button" className="btn peq" onClick={() => { if (a.tipo === 'palavra') aoAprender?.(a.palavra); tirar(a); }}>✓ Está certa</button>
                  {a.tipo === 'palavra' && <NomeNaInternet palavra={a.palavra} aoTrocar={(n) => trocar(a, n)} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="sub peq" style={{ marginBottom: 0 }}>
        O revisor acha palavras que não existem. Se o navegador escreveu uma palavra que existe, mas não é a que você leu, só a sua leitura percebe.
      </p>
    </section>
  );
}
