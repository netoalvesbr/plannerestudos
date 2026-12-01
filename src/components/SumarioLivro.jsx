// 📑 Sumário do livro (dentro da 🎙️ Leitura em voz alta).
//
// A pessoa carrega o PDF; a plataforma acha as páginas de sumário do próprio livro e mostra
// do jeito que estão lá — mesmas cores, fontes e diagramação — com cada linha clicável. Nada
// fica guardado até a pessoa clicar em "Salvar sumário": aí a lista vai para a conta e as
// fotos das páginas vão para o espaço privado dela (ou para este aparelho, sem conta).
import { useEffect, useMemo, useState } from 'react';
import { apagarFotosSumario, linkFotoSumario, salvarFotosSumario } from '../lib/remoto.js';
import { escreverFaixas, faixaDe, juntarFaixas, lerFaixas, progressoDoSumario, tirarFaixa } from '../lib/sumario.js';

const chaveObra = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const fmtData = (d) => (d ? new Date(d).toLocaleDateString('pt-BR') : '');
const ORIGEM = {
  pagina: 'copiado da página de sumário do livro',
  marcadores: 'lido do índice embutido no PDF',
  texto: 'lido da página de sumário',
  foto: 'só a imagem das páginas (o texto não pôde ser lido)',
};

function BotaoPdf({ texto, peq, novo, carregando, aoLer }) {
  return (
    <label className={`btn${peq ? ' peq' : ''}`} style={{ display: 'inline-block', cursor: carregando ? 'wait' : 'pointer' }}>
      {carregando ? 'Lendo o PDF…' : texto}
      <input type="file" accept="application/pdf,.pdf" disabled={carregando}
        onChange={(e) => { aoLer(e.target.files?.[0], null, novo); e.target.value = ''; }} style={{ display: 'none' }} />
    </label>
  );
}

export default function SumarioLivro({ obra, setObra, sumarios, setPrefs, aoEscolher }) {
  const sumAtual = sumarios[chaveObra(obra)] || null;
  const salvos = useMemo(
    () => Object.values(sumarios).filter((s) => s?.itens).sort((a, b) => String(a.obra).localeCompare(String(b.obra), 'pt-BR')),
    [sumarios],
  );

  const [carregando, setCarregando] = useState(false);
  const [progresso, setProgresso] = useState('');
  const [aviso, setAviso] = useState(null);
  const [rascunho, setRascunho] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [vista, setVista] = useState('livro');
  const [escolhido, setEscolhido] = useState(null);
  const [manual, setManual] = useState(null); // { ini, fim } quando a pessoa indica as páginas
  const [urlsSalvo, setUrlsSalvo] = useState([]);
  const [ultimo, setUltimo] = useState(null); // { arquivo, novo }: para tentar de novo com as páginas certas

  // o que está na tela: o rascunho (ainda não salvo) ou o sumário salvo
  const atual = rascunho || sumAtual;
  const urls = rascunho ? rascunho.urls : urlsSalvo;
  const temFotos = Boolean(atual?.folhas?.length);

  // fotos do sumário salvo: só buscamos quando a pessoa abre a vista do livro
  useEffect(() => {
    if (rascunho || !aberto || vista !== 'livro' || !sumAtual?.folhas?.length) return undefined;
    let vivo = true;
    let criadas = [];
    Promise.all(sumAtual.folhas.map((f) => linkFotoSumario(f.ref).catch(() => null))).then((lista) => {
      criadas = lista.filter((u) => u?.startsWith('blob:'));
      if (vivo) setUrlsSalvo(lista);
      else criadas.forEach((u) => URL.revokeObjectURL(u));
    });
    return () => {
      vivo = false;
      criadas.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [rascunho, aberto, vista, sumAtual]);

  useEffect(() => () => rascunho?.urls?.forEach((u) => URL.revokeObjectURL(u)), [rascunho]);

  const ler = async (arquivo, paginas = null, novo = false) => {
    if (!arquivo) return;
    setUltimo({ arquivo, novo });
    setAviso(null);
    setCarregando(true);
    setProgresso('Abrindo o PDF…');
    try {
      const { lerSumarioReal } = await import('../lib/sumarioPdf.js');
      const r = await lerSumarioReal(arquivo, { paginas, aoProgredir: setProgresso });
      if (!r.itens.length && !r.folhas.length) {
        setManual({ ini: '', fim: '', total: r.totalPaginas });
        setAviso({ ok: false, texto: 'Não achei sozinho a página de sumário deste PDF. Diga em quais páginas do PDF ela está e eu copio de lá.' });
        return;
      }
      const nome = (!novo && obra.trim()) || arquivo.name.replace(/\.pdf$/i, '');
      setRascunho({
        obra: nome, itens: r.itens, folhas: r.folhas, origem: r.origem,
        urls: r.folhas.map((f) => URL.createObjectURL(f.blob)), totalPaginas: r.totalPaginas,
      });
      setManual(null);
      setAberto(true);
      setVista(r.folhas.length ? 'livro' : 'lista');
      setEscolhido(null);
      const pags = r.folhas.length ? ` nas páginas ${r.folhas[0].pdfPagina}${r.folhas.length > 1 ? ` a ${r.folhas[r.folhas.length - 1].pdfPagina}` : ''} do PDF` : '';
      setAviso({
        ok: true,
        texto: r.itens.length
          ? `✓ Achei o sumário${pags}: ${r.itens.length} itens. Confira e clique em "Salvar sumário" para guardar.`
          : `✓ Copiei o sumário${pags ? ` (${pags.trim().replace(/^nas /, '')})` : ''}, mas o texto dele não pôde ser lido (PDF escaneado). Dá para salvar e consultar a imagem; o assunto e as páginas você digita.`,
      });
    } catch (e) {
      setAviso({ ok: false, texto: `Não foi possível ler o PDF: ${e.message}` });
    } finally {
      setCarregando(false);
      setProgresso('');
    }
  };

  const salvar = async () => {
    if (!rascunho) return;
    const nome = rascunho.obra.trim();
    if (!nome) {
      setAviso({ ok: false, texto: 'Dê um nome ao livro antes de salvar.' });
      return;
    }
    setSalvando(true);
    try {
      const { refs, aviso: obs } = rascunho.folhas.length
        ? await salvarFotosSumario(rascunho.folhas.map((f) => f.blob))
        : { refs: [], aviso: null };
      const antigo = sumarios[chaveObra(nome)];
      const novo = {
        obra: nome,
        itens: rascunho.itens,
        origem: rascunho.origem,
        lidas: juntarFaixas([...(antigo?.lidas || []), ...(rascunho.lidas || [])]),
        folhas: rascunho.folhas.map((f, i) => ({ ref: refs[i], largura: f.largura, altura: f.altura, pdfPagina: f.pdfPagina })),
        em: new Date().toISOString(),
      };
      setPrefs({ sumarios: { ...sumarios, [chaveObra(nome)]: novo } });
      if (antigo?.folhas?.length) apagarFotosSumario(antigo.folhas.map((f) => f.ref).filter(Boolean)).catch(() => {});
      setObra(nome);
      setRascunho(null);
      setAviso({ ok: true, texto: `✓ Sumário de "${nome}" salvo na plataforma.${obs ? ` ⚠ ${obs}` : ''}` });
    } catch (e) {
      setAviso({ ok: false, texto: e.message });
    }
    setSalvando(false);
  };

  const descartarRascunho = () => {
    setRascunho(null);
    setAviso(null);
    setEscolhido(null);
  };

  const apagar = () => {
    if (!sumAtual || !window.confirm(`Apagar o sumário salvo de "${sumAtual.obra}"?`)) return;
    const resto = { ...sumarios };
    delete resto[chaveObra(obra)];
    setPrefs({ sumarios: resto });
    apagarFotosSumario((sumAtual.folhas || []).map((f) => f.ref).filter(Boolean)).catch(() => {});
    setAviso(null);
    setAberto(false);
  };

  // ----- páginas já lidas -----
  // O texto do campo vale na hora (a marcação ✓ aparece enquanto você digita); vai para a
  // conta quando você sai do campo ou aperta Enter.
  // a edição vale só para o sumário em que foi feita: trocar de livro não carrega o texto junto
  const chaveAtual = rascunho ? '#rascunho' : chaveObra(obra);
  const [edicao, setEdicao] = useState(null); // { chave, texto }
  const textoLidas = edicao?.chave === chaveAtual ? edicao.texto : null;
  const setTextoLidas = (texto) => setEdicao(texto == null ? null : { chave: chaveAtual, texto });
  const [qtdLidas, setQtdLidas] = useState('');
  const faixasGuardadas = useMemo(() => atual?.lidas || [], [atual]);
  const faixas = useMemo(() => (textoLidas != null ? lerFaixas(textoLidas) : faixasGuardadas), [textoLidas, faixasGuardadas]);
  const prog = useMemo(() => progressoDoSumario(atual?.itens || [], faixas), [atual, faixas]);

  const guardarLidas = (novas, aviso = null) => {
    const lidas = juntarFaixas(novas);
    if (rascunho) setRascunho({ ...rascunho, lidas });
    else if (sumAtual) setPrefs({ sumarios: { ...sumarios, [chaveObra(obra)]: { ...sumAtual, lidas, lidasEm: new Date().toISOString() } } });
    setTextoLidas(null);
    if (aviso) setAviso({ ok: true, texto: aviso });
  };
  const confirmarTexto = () => { if (textoLidas != null) guardarLidas(lerFaixas(textoLidas)); };

  // "Já li 189 páginas": conta a partir da primeira página do sumário
  const inicioLivro = prog.ini || 1;
  const qtd = Math.max(0, Math.floor(Number(qtdLidas) || 0));
  const registrarQtd = () => {
    if (!qtd) return;
    const fim = inicioLivro + qtd - 1;
    guardarLidas([...faixas, [inicioLivro, fim]], `✓ Registrado: ${qtd} páginas lidas (páginas ${inicioLivro} a ${fim}).`);
    setQtdLidas('');
  };

  const alternarLido = (i) => {
    const x = prog.itens[i];
    if (!x || x.ini == null) return;
    if (x.situacao === 'lido') guardarLidas(tirarFaixa(faixas, x.ini, x.fim));
    else guardarLidas([...faixas, [x.ini, x.fim]]);
  };

  const removerItem = (i) => {
    const itens = atual.itens.filter((_, j) => j !== i);
    if (rascunho) setRascunho({ ...rascunho, itens });
    else setPrefs({ sumarios: { ...sumarios, [chaveObra(obra)]: { ...sumAtual, itens } } });
    setEscolhido(null);
  };

  const escolher = (i) => {
    const it = atual.itens[i];
    const f = faixaDe(atual.itens, i);
    setEscolhido(i);
    aoEscolher({ titulo: it.titulo, ini: f.ini, fim: f.fim });
  };

  return (
    <div className="card">
      <div className="linha entre">
        <b>📑 Sumário do livro</b>
        {atual && (
          <button className="btn peq" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
            {aberto ? 'Esconder' : `Abrir o sumário (${atual.itens.length} itens)`}
          </button>
        )}
      </div>

      {salvos.length > 0 && !rascunho && (
        <label className="campo" style={{ marginTop: 8 }}>Sumários salvos
          <select value={sumAtual ? chaveObra(obra) : ''} onChange={(e) => { const s = sumarios[e.target.value]; if (s) { setObra(s.obra); setAberto(true); setEscolhido(null); } }}>
            <option value="">{sumAtual ? '' : 'Escolha um livro…'}</option>
            {salvos.map((s) => <option key={chaveObra(s.obra)} value={chaveObra(s.obra)}>{s.obra} · {s.itens.length} itens</option>)}
          </select>
        </label>
      )}

      {!atual && (
        <>
          <p className="sub peq">
            Carregue o PDF do livro: a plataforma acha a página de sumário e mostra igual ao
            livro, com as cores e o formato originais. Você clica no capítulo que vai ler e o
            assunto e as páginas se preenchem sozinhos. Depois é só salvar.
          </p>
          <div className="linha">
            <BotaoPdf texto="📄 Carregar o sumário de um PDF" carregando={carregando} aoLer={ler} />
          </div>
        </>
      )}

      {carregando && <p className="sub peq" role="status">⏳ {progresso}</p>}

      {manual && !carregando && (
        <div className="card" style={{ background: 'var(--pri-claro)', marginTop: 10 }}>
          <b>Em quais páginas do PDF está o sumário?</b>
          <p className="sub peq" style={{ margin: '4px 0' }}>
            Use o número que o leitor de PDF mostra (a contagem do arquivo, não a impressa no livro)
            {manual.total ? ` — o arquivo tem ${manual.total} páginas` : ''}.
          </p>
          <div className="linha">
            <label className="campo" style={{ maxWidth: 110 }}>Da página
              <input type="text" inputMode="numeric" value={manual.ini} onChange={(e) => setManual({ ...manual, ini: e.target.value })} />
            </label>
            <label className="campo" style={{ maxWidth: 110 }}>até a
              <input type="text" inputMode="numeric" value={manual.fim} onChange={(e) => setManual({ ...manual, fim: e.target.value })} />
            </label>
            <button className="btn pri" disabled={!manual.ini || !ultimo}
              onClick={() => ler(ultimo.arquivo, [manual.ini, manual.fim || manual.ini], ultimo.novo)}>
              Copiar estas páginas
            </button>
            <button className="btn peq" onClick={() => setManual(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {rascunho && (
        <div className="aviso" role="status" style={{ background: 'var(--alerta-bg)', color: 'var(--alerta)', marginTop: 10 }}>
          ⚠ Este sumário ainda <b>não está salvo</b>. Confira e clique em <b>💾 Salvar sumário</b>.
        </div>
      )}

      {atual && (
        <>
          {rascunho ? (
            <label className="campo" style={{ marginTop: 8 }}>Nome do livro
              <input type="text" value={rascunho.obra} onChange={(e) => setRascunho({ ...rascunho, obra: e.target.value })} />
            </label>
          ) : (
            <p className="sub peq" style={{ margin: '6px 0' }}>
              {atual.obra} · {atual.itens.length} itens · {ORIGEM[atual.origem] || ORIGEM.texto}
              {atual.em ? ` · salvo em ${fmtData(atual.em)}` : ''}
            </p>
          )}

          {prog.itensTotal > 0 && (
            <div className="sum-progresso">
              <div className="linha entre" style={{ gap: 6 }}>
                <b>📈 Progresso do livro: {prog.pct}%</b>
                <span className="sub peq">{prog.lidas} de {prog.total} páginas · {prog.itensLidos} de {prog.itensTotal} itens lidos</span>
              </div>
              <div className="sum-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.pct} aria-label="Progresso do livro">
                <div style={{ width: `${prog.pct}%` }} />
              </div>
              <div className="filtros" style={{ marginTop: 8 }}>
                <label className="campo">Páginas já lidas
                  <input type="text" value={textoLidas ?? escreverFaixas(faixasGuardadas)} placeholder="Ex.: 15-120, 130, 140-189"
                    onChange={(e) => setTextoLidas(e.target.value)} onBlur={confirmarTexto}
                    onKeyDown={(e) => { if (e.key === 'Enter') confirmarTexto(); }} />
                </label>
                <label className="campo">Ou: já li quantas páginas desde o começo?
                  <span className="linha" style={{ gap: 6, flexWrap: 'nowrap' }}>
                    <input type="text" inputMode="numeric" value={qtdLidas} placeholder="Ex.: 189" style={{ maxWidth: 110 }}
                      onChange={(e) => setQtdLidas(e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => { if (e.key === 'Enter') registrarQtd(); }} />
                    <button type="button" className="btn peq" disabled={!qtd} onClick={registrarQtd}>Registrar</button>
                  </span>
                </label>
              </div>
              <p className="sub peq" style={{ margin: '2px 0 0' }}>
                {qtd ? `= páginas ${inicioLivro} a ${inicioLivro + qtd - 1} do livro (a contagem começa na página ${inicioLivro}, onde o sumário começa).`
                  : 'Use os números impressos nas páginas do livro. Cada capítulo com todas as páginas lidas ganha "✓ lido" no sumário. As leituras em voz alta guardadas também entram aqui sozinhas.'}
                {textoLidas != null && ' Saia do campo ou aperte Enter para guardar.'}
              </p>
            </div>
          )}

          {aberto && (
            <>
              {temFotos && (
                <div className="linha" role="tablist" aria-label="Como ver o sumário" style={{ gap: 6, margin: '8px 0' }}>
                  {[['livro', '📖 Como no livro'], ['lista', '☰ Lista']].map(([k, t]) => (
                    <button key={k} role="tab" aria-selected={vista === k} className="btn peq" onClick={() => setVista(k)}
                      style={vista === k ? { background: 'var(--pri)', color: 'var(--pri-txt)', borderColor: 'var(--pri)' } : undefined}>
                      {vista === k ? '✓ ' : ''}{t}
                    </button>
                  ))}
                </div>
              )}

              {temFotos && vista === 'livro' ? (
                <>
                  <p className="sub peq" style={{ margin: '0 0 6px' }}>
                    Clique na linha do capítulo que você vai ler. A linha escolhida ganha um contorno e o sinal ▶; as já lidas mostram ✓ lido na margem.
                  </p>
                  <div className="sum-folhas">
                    {atual.folhas.map((f, fi) => (
                      <div key={fi} className="sum-folha" style={{ aspectRatio: `${f.largura} / ${f.altura}` }}>
                        {urls[fi]
                          ? <img src={urls[fi]} alt={`Página ${f.pdfPagina} do PDF: sumário do livro`} />
                          : <span className="sub peq" style={{ padding: 12 }}>Carregando a página {fi + 1}…</span>}
                        {atual.itens.map((it, i) => (it.folha === fi && it.caixa ? (
                          <button
                            key={i}
                            type="button"
                            className={`sum-alvo${escolhido === i ? ' escolhido' : ''}${prog.itens[i]?.situacao === 'lido' ? ' lido' : ''}`}
                            style={{ left: `${it.caixa.x * 100}%`, top: `${it.caixa.y * 100}%`, width: `${it.caixa.w * 100}%`, height: `${it.caixa.h * 100}%` }}
                            onClick={() => escolher(i)}
                            aria-label={`Vou ler: ${it.titulo}${it.pagina != null ? `, página ${it.pagina}` : ''}${prog.itens[i]?.situacao === 'lido' ? ' (já lido)' : ''}`}
                            title={`${it.titulo}${it.pagina != null ? ` · p. ${it.pagina}` : ''}`}
                          >
                            {escolhido === i ? <span className="sum-ok">▶ vou ler</span>
                              : prog.itens[i]?.situacao === 'lido' ? <span className="sum-ok sum-lido">✓ lido</span>
                                : prog.itens[i]?.situacao === 'parcial' ? <span className="sum-ok sum-parcial">◐ {Math.round((prog.itens[i].lidas / prog.itens[i].total) * 100)}%</span> : null}
                          </button>
                        ) : null))}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="sum-papel">
                  {atual.itens.map((it, i) => {
                    const e = it.estilo || {};
                    return (
                      <div key={`${it.titulo}-${it.pagina}-${i}`} className={`sum-item${escolhido === i ? ' escolhido' : ''}`}
                        style={{ paddingLeft: 8 + (it.nivel - 1) * 18, background: e.fundo || undefined }}>
                        <button type="button" className="sum-texto" onClick={() => escolher(i)}
                          aria-label={`Vou ler: ${it.titulo}${it.pagina != null ? `, página ${it.pagina}` : ''}`}
                          style={{
                            color: e.cor || undefined,
                            fontWeight: e.negrito ? 700 : (it.nivel === 1 && !it.estilo ? 700 : 400),
                            fontStyle: e.italico ? 'italic' : undefined,
                            fontSize: `${Math.min(1.35, Math.max(0.85, e.tamanho || 1))}em`,
                          }}>
                          <span className="sum-titulo">{escolhido === i ? '✓ ' : ''}{it.titulo}</span>
                          <span className="sum-pontos" aria-hidden="true" />
                          <span className="sum-pag">{it.pagina ?? ''}</span>
                        </button>
                        {prog.itens[i]?.ini != null && (
                          <button type="button" className={`btn peq sum-marca ${prog.itens[i].situacao}`} onClick={() => alternarLido(i)}
                            aria-label={prog.itens[i].situacao === 'lido' ? `Desmarcar "${it.titulo}" como lido` : `Marcar "${it.titulo}" como lido`}
                            title={prog.itens[i].situacao === 'lido' ? 'Clique para desmarcar' : `Marcar as páginas ${prog.itens[i].ini} a ${prog.itens[i].fim} como lidas`}>
                            {prog.itens[i].situacao === 'lido' ? '✓ lido'
                              : prog.itens[i].situacao === 'parcial' ? `◐ ${Math.round((prog.itens[i].lidas / prog.itens[i].total) * 100)}%` : '○ ler'}
                          </button>
                        )}
                        <button className="btn peq" onClick={() => removerItem(i)} aria-label={`Tirar "${it.titulo}" do sumário`}>✕</button>
                      </div>
                    );
                  })}
                  {!atual.itens.length && <p className="sub peq" style={{ padding: 8 }}>O texto deste sumário não pôde ser lido. Use a vista "Como no livro".</p>}
                </div>
              )}
            </>
          )}

          <div className="linha" style={{ marginTop: 10 }}>
            {rascunho ? (
              <>
                <button className="btn pri" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : '💾 Salvar sumário'}</button>
                <button className="btn peq" onClick={() => setManual({ ini: rascunho.folhas[0]?.pdfPagina || '', fim: rascunho.folhas[rascunho.folhas.length - 1]?.pdfPagina || '', total: rascunho.totalPaginas })}>
                  Não é esta a página? Escolher à mão
                </button>
                <button className="btn peq perigo" onClick={descartarRascunho} disabled={salvando}>Descartar</button>
              </>
            ) : (
              <>
                <BotaoPdf texto="Trocar o PDF" peq carregando={carregando} aoLer={ler} />
                <BotaoPdf texto="➕ Sumário de outro livro" peq novo carregando={carregando} aoLer={ler} />
                <button className="btn peq perigo" onClick={apagar}>Apagar este sumário</button>
              </>
            )}
          </div>
        </>
      )}

      {aviso && (
        <p className="aviso" role="status" style={aviso.ok ? { background: 'var(--ok-bg)', color: 'var(--ok)', marginTop: 10 } : { marginTop: 10 }}>
          {aviso.ok ? '' : '✗ '}{aviso.texto}
        </p>
      )}
    </div>
  );
}
