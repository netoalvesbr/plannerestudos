// Editor do texto lido em voz alta: corrigir palavras, tirar repetições e organizar em
// parágrafos. Usado na revisão antes de guardar e nas leituras já guardadas.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { corrigirRepeticoes, lerTopico, organizarParagrafos, paragrafosDe, textoDoTopico } from '../lib/textoLeitura.js';
import Revisor from './Revisor.jsx';
import { arrumarDitado } from '../lib/ditado.js';
import { marcarPonto } from '../lib/pontos.js';
import { marcarTopico, marcarTrecho, pedacosDoTexto, semMarcas } from '../lib/marcas.js';

/**
 * Uma linha do texto lido. As marcas (** autor, == amarelo, __ sublinhado) ficam no texto
 * guardado e aparecem aqui já com a aparência certa, sem os sinais.
 */
export function Linha({ texto }) {
  return pedacosDoTexto(texto).map((p, i) => {
    let el = p.texto;
    if (p.negrito) el = <strong className="autor-lido">{el}</strong>;
    if (p.sublinhado) el = <u>{el}</u>;
    if (p.amarelo) el = <mark className="grifo">{el}</mark>;
    return <span key={i}>{el}</span>;
  });
}

const MARCAS = [
  { tipo: 'topico', rotulo: '📌 Tópico', feito: '✓ Marcado como tópico: virou título.', tirado: '✓ Deixou de ser tópico.' },
  { tipo: 'ponto', rotulo: '🔢 Ponto', feito: '✓ Marcado como ponto, em negrito e sublinhado.', tirado: '✓ Deixou de ser ponto.' },
  { tipo: 'autor', rotulo: '👤 Autor', feito: '✓ Marcado como autor, em negrito.', tirado: '✓ Deixou de ser autor.' },
  { tipo: 'amarelo', rotulo: '🖍️ Amarelo', feito: '✓ Grifado de amarelo.', tirado: '✓ Amarelo retirado.' },
  { tipo: 'sublinhado', rotulo: 'S̲ Sublinhar', feito: '✓ Sublinhado.', tirado: '✓ Sublinhado retirado.' },
  { tipo: 'limpar', rotulo: '✕ Tirar marcas', feito: '', tirado: '✓ Marcas retiradas do trecho.' },
];

/** Cópia do texto por trás do campo de edição: é ela que mostra as cores enquanto se edita. */
function FundoMarcado({ texto }) {
  return texto.split(/(\n\s*\n)/).map((par, i) => {
    if (i % 2) return par;
    const partes = par.split(/(==(?:(?!==)[\s\S])+==|__(?:(?!__)[\s\S])+__|\*\*[^*]+\*\*)/g).map((t, k) => {
      if (k % 2 === 0) return t;
      if (t.startsWith('**')) return <span key={k} className="f-negrito">{t}</span>;
      const amarelo = t.startsWith('==');
      const dentro = amarelo ? /__(?:(?!__)[\s\S])+__/.test(t) : false;
      const forte = /^(?:==)?__\*\*[^*]+\*\*__(?:==)?$/.test(t); // ponto da lista: negrito e sublinhado
      return <span key={k} className={`${amarelo ? 'f-amarelo' : 'f-sublinhado'}${dentro ? ' f-sublinhado' : ''}${forte ? ' f-negrito' : ''}`}>{t}</span>;
    });
    // o mesmo critério do texto pronto: tópico marcado com # ou reconhecido ("Tópico 4.1 – …")
    return lerTopico(par) ? <span key={i} className="f-topico">{partes}</span> : <span key={i}>{partes}</span>;
  });
}

/**
 * O texto lido, em parágrafos e justificado. Com tópicos, cada um abre e fecha num clique.
 * `acoes(i, titulo)` desenha os botões de cada tópico.
 */
export function TextoLido({ texto, vazio = 'Sem texto.', topicosAbertos = false, acoes = null }) {
  const pars = paragrafosDe(texto);
  // separa em seções: o que vem antes do primeiro tópico e um bloco por tópico
  const inicio = [];
  const secoes = [];
  for (const p of pars) {
    const t = lerTopico(p);
    // `resto` é o texto que a pessoa leu na mesma frase do título, depois dele
    if (t) secoes.push({ titulo: textoDoTopico(t), pars: t.resto ? [t.resto] : [] });
    else if (secoes.length) secoes[secoes.length - 1].pars.push(p);
    else inicio.push(p);
  }
  const [abertos, setAbertos] = useState(() => new Set(topicosAbertos ? secoes.map((_, i) => i) : []));
  if (!pars.length) return <p className="sub">{vazio}</p>;

  const alternar = (i) => setAbertos((v) => {
    const n = new Set(v);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    return n;
  });
  const todosAbertos = secoes.length > 0 && secoes.every((_, i) => abertos.has(i));
  const palavras = (lista) => semMarcas(lista.join(' ')).split(/\s+/).filter(Boolean).length;

  return (
    <div className="texto-lido" lang="pt-BR">
      {inicio.map((p, i) => <p key={`i${i}`}><Linha texto={p} /></p>)}
      {secoes.length > 1 && (
        <div className="linha entre" style={{ margin: '0 0 6px' }}>
          <span className="sub peq">{secoes.length} tópicos · clique num tópico para ver o que foi lido nele</span>
          <button type="button" className="btn peq" onClick={() => setAbertos(todosAbertos ? new Set() : new Set(secoes.map((_, i) => i)))}>
            {todosAbertos ? '▴ Fechar todos' : '▾ Abrir todos'}
          </button>
        </div>
      )}
      {secoes.map((sec, i) => {
        const aberto = abertos.has(i);
        const id = `topico-${i}-${sec.titulo.length}`;
        return (
          <section key={i} className={`secao-topico${aberto ? ' aberta' : ''}`}>
            <h4 className="topico-lido" style={{ margin: 0 }}>
              <button type="button" className="topico-botao" onClick={() => alternar(i)} aria-expanded={aberto} aria-controls={id}>
                <span aria-hidden="true" className="topico-seta">{aberto ? '▾' : '▸'}</span>
                <span style={{ flex: 1 }}><Linha texto={sec.titulo} /></span>
                <span className="topico-info">{sec.pars.length ? `${palavras(sec.pars)} palavras` : 'sem texto'} · {aberto ? 'fechar' : 'abrir'}</span>
              </button>
            </h4>
            {aberto && (
              <div id={id} className="topico-conteudo">
                {sec.pars.length ? sec.pars.map((p, j) => <p key={j}><Linha texto={p} /></p>) : <p className="sub peq">Nada foi lido depois deste tópico.</p>}
                {acoes?.(i, sec.titulo)}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function EditorTexto({ valor, aoMudar, aoSalvar, aoCancelar, salvando = false, palavrasCertas, aoAprender }) {
  const [anteriores, setAnteriores] = useState([]);
  const [aviso, setAviso] = useState(null);
  const [verComo, setVerComo] = useState(false);
  const [revisor, setRevisor] = useState(false);

  // ----- marcar o trecho selecionado -----
  const campo = useRef(null);
  const fundo = useRef(null);
  const selecao = useRef(null);     // seleção a devolver depois que o texto mudar
  const menuRef = useRef(null);
  const [menu, setMenu] = useState(null); // { x, y } do menu do botão direito

  const acertarFundo = () => { if (fundo.current && campo.current) fundo.current.scrollTop = campo.current.scrollTop; };
  useLayoutEffect(() => {
    const s = selecao.current;
    selecao.current = null;
    if (s && campo.current) {
      campo.current.focus({ preventScroll: true });
      campo.current.setSelectionRange(s.ini, s.fim);
      campo.current.scrollTop = s.rolagem;
    }
    acertarFundo();
  }, [valor, verComo]);

  useEffect(() => {
    if (!menu) return undefined;
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true });
    const fora = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(null); };
    const tecla = (e) => { if (e.key === 'Escape') { setMenu(null); campo.current?.focus(); } };
    const fechar = () => setMenu(null);
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    window.addEventListener('scroll', fechar);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
      window.removeEventListener('scroll', fechar);
    };
  }, [menu]);

  const marcar = ({ tipo, feito, tirado }) => {
    setMenu(null);
    const el = campo.current;
    if (!el) return;
    const { selectionStart: ini, selectionEnd: fim } = el;
    let r;
    if (tipo === 'topico') r = marcarTopico(valor, ini, fim);
    else if (ini !== fim) r = tipo === 'ponto' ? marcarPonto(valor, ini, fim) : marcarTrecho(valor, ini, fim, tipo);
    if (!r) {
      setAviso({ texto: 'Selecione antes, no texto, o trecho que você quer marcar.' });
      return;
    }
    selecao.current = { ini: r.ini, fim: r.fim, rolagem: el.scrollTop };
    trocar(r.texto, { feito: r.marcou ? feito : tirado, semMudanca: 'Este trecho não tem marca para tirar.' });
    if (r.texto === valor) selecao.current = null;
  };

  // Seleciona um pedaço do texto e rola o campo até ele. A cópia de trás tem as mesmas linhas,
  // então ela diz em que altura o pedaço está.
  const mostrar = (ini, fim) => {
    const el = campo.current;
    if (!el) return;
    const nos = document.createTreeWalker(fundo.current, NodeFilter.SHOW_TEXT);
    let falta = ini;
    let no = nos.nextNode();
    while (no && falta >= no.length) {
      falta -= no.length;
      no = nos.nextNode();
    }
    el.focus({ preventScroll: true });
    el.setSelectionRange(ini, fim);
    if (no) {
      const r = document.createRange();
      r.setStart(no, falta);
      r.setEnd(no, falta + 1);
      const topo = r.getBoundingClientRect().top - fundo.current.getBoundingClientRect().top + fundo.current.scrollTop;
      el.scrollTop = topo - el.clientHeight / 2;
    }
    acertarFundo();
    el.scrollIntoView({ block: 'center' });
  };

  const copiar = () => {
    const el = campo.current;
    navigator.clipboard?.writeText(semMarcas(valor.slice(el.selectionStart, el.selectionEnd)));
    setMenu(null);
    el.focus({ preventScroll: true });
  };

  // No celular, segurar o dedo abre o menu do próprio aparelho (copiar, colar): não mexemos
  // nele, e as marcas ficam nos botões acima do texto.
  const botaoDireito = (e) => {
    const toque = e.nativeEvent.pointerType ? e.nativeEvent.pointerType !== 'mouse' : window.matchMedia('(pointer: coarse)').matches;
    if (toque || e.target.selectionStart === e.target.selectionEnd) return;
    e.preventDefault();
    setMenu({ x: Math.max(8, Math.min(e.clientX, window.innerWidth - 220)), y: Math.max(8, Math.min(e.clientY, window.innerHeight - 300)) });
  };

  const trocar = (novo, msg) => {
    if (novo === valor) {
      setAviso({ texto: msg.semMudanca });
      return;
    }
    setAnteriores((v) => [...v.slice(-19), valor]);
    aoMudar(novo);
    setAviso({ texto: msg.feito, lista: msg.lista });
  };

  const organizar = () => trocar(organizarParagrafos(valor), {
    feito: `✓ Texto organizado em ${paragrafosDe(organizarParagrafos(valor)).length} parágrafos.`,
    semMudanca: 'O texto já está organizado em parágrafos.',
  });

  const tirarRepeticoes = () => {
    const r = corrigirRepeticoes(valor);
    trocar(r.texto, {
      feito: `✓ ${r.correcoes.length} repetiç${r.correcoes.length === 1 ? 'ão corrigida' : 'ões corrigidas'}.`,
      lista: r.correcoes,
      semMudanca: 'Não achei palavras repetidas em seguida.',
    });
  };

  const arrumar = () => {
    const r = arrumarDitado(valor);
    const quantos = r.correcoes.length;
    trocar(r.texto, {
      feito: `✓ ${quantos} ajuste${quantos === 1 ? '' : 's'} na transcrição`
        + (r.autores.length ? ` · ${r.autores.length} nome${r.autores.length === 1 ? '' : 's'} de autor em negrito` : '')
        + '.',
      lista: r.correcoes,
      semMudanca: 'Não achei pontuação ditada, ponto de lista, inciso em número nem nome de autor para arrumar.',
    });
  };

  const desfazer = () => {
    if (!anteriores.length) return;
    aoMudar(anteriores[anteriores.length - 1]);
    setAnteriores((v) => v.slice(0, -1));
    setAviso({ texto: '↩ Desfeito.' });
  };

  return (
    <div className="editor-texto">
      <div className="linha" style={{ gap: 6, marginBottom: 6 }}>
        <button type="button" className="btn peq" onClick={organizar}>¶ Organizar em parágrafos</button>
        <button type="button" className="btn peq" onClick={tirarRepeticoes}>🔁 Tirar palavras repetidas</button>
        <button type="button" className="btn peq" onClick={arrumar} title="Vírgula, dois pontos, parêntese, número um em romano, inciso em romano, artigo com º e nome de autor em negrito">🎙️ Arrumar o ditado</button>
        <button type="button" className="btn peq" onMouseDown={(e) => e.preventDefault()} onClick={() => { setVerComo(false); setRevisor(!revisor); }} aria-expanded={revisor}>🔎 Revisar palavras</button>
        <button type="button" className="btn peq" onClick={desfazer} disabled={!anteriores.length}>↩ Desfazer</button>
        <button type="button" className="btn peq" onClick={() => setVerComo(!verComo)} aria-pressed={verComo}>
          {verComo ? '✏️ Voltar a editar' : '👁 Ver como vai ficar'}
        </button>
      </div>
      {verComo
        ? <div className="card" style={{ marginBottom: 0 }}><TextoLido texto={valor} topicosAbertos /></div>
        : (
          <>
            <div className="linha barra-marcas" role="toolbar" aria-label="Marcar o trecho selecionado">
              <span className="sub peq">Selecione um trecho e marque:</span>
              {MARCAS.map((m) => (
                // o mousedown não pode tirar a seleção do texto
                <button key={m.tipo} type="button" className="btn peq" onMouseDown={(e) => e.preventDefault()} onClick={() => marcar(m)}>{m.rotulo}</button>
              ))}
            </div>
            <div className="campo-marcado">
              <div ref={fundo} className="texto-editavel fundo-marcado" aria-hidden="true"><FundoMarcado texto={valor} />{'\n'}</div>
              <textarea ref={campo} rows={14} value={valor} onChange={(e) => aoMudar(e.target.value)} className="texto-editavel"
                onScroll={acertarFundo} onContextMenu={botaoDireito} lang="pt-BR" spellCheck aria-label="Texto lido (pode editar)" />
            </div>
            {menu && (
              <div ref={menuRef} className="menu-marcas" role="menu" aria-label="Marcar como" style={{ left: menu.x, top: menu.y }}>
                {MARCAS.map((m) => <button key={m.tipo} type="button" role="menuitem" onClick={() => marcar(m)}>{m.rotulo}</button>)}
                <button type="button" role="menuitem" onClick={copiar}>📋 Copiar</button>
              </div>
            )}
            <p className="sub peq" style={{ margin: '4px 0 0' }}>
              Clique no texto e corrija o que quiser. No computador, o botão direito sobre o trecho selecionado abre as mesmas marcas.
              Clicar de novo na mesma marca desfaz. Para separar parágrafos, deixe uma linha em branco entre eles.
              Os tópicos aparecem em negrito, com fundo colorido. Os sinais #, **, == e __ são as marcas: eles somem no texto pronto.
            </p>
          </>
        )}
      {revisor && !verComo && (
        <Revisor texto={valor} certas={palavrasCertas} aoAprender={aoAprender} aoFechar={() => setRevisor(false)} aoMostrar={mostrar}
          selecao={() => (campo.current ? [campo.current.selectionStart, campo.current.selectionEnd] : [0, 0])}
          aoTrocar={(novo, feito) => trocar(novo, { feito, semMudanca: 'Nada mudou: a palavra já estava assim.' })} />
      )}
      {aviso && (
        <div className="aviso" role="status" style={{ marginTop: 8, background: 'var(--ok-bg)', color: 'var(--ok)' }}>
          {aviso.texto}
          {aviso.lista?.length > 0 && (
            <details style={{ marginTop: 4 }}>
              <summary>Ver o que mudou</summary>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{aviso.lista.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </details>
          )}
        </div>
      )}
      {(aoSalvar || aoCancelar) && (
        <div className="linha" style={{ marginTop: 8 }}>
          {aoSalvar && <button type="button" className="btn pri" onClick={aoSalvar} disabled={salvando}>{salvando ? 'Salvando…' : '💾 Salvar o texto'}</button>}
          {aoCancelar && <button type="button" className="btn" onClick={aoCancelar} disabled={salvando}>Cancelar</button>}
        </div>
      )}
    </div>
  );
}
