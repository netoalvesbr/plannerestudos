import { lerEdital } from '../lib/leitura.js';
import { textoDoPdf } from '../lib/leitorPdf.js';
import { useState } from 'react';
import { todosConcursos } from '../data/concursos.js';
import { siteDaBanca } from '../lib/bancas.js';
import Calendario, { ProximaData } from './Calendario.jsx';
import { anteriorDe, DATAS_PADRAO, datasDoEdital, eventosDoAluno, nomeAnterior, proximaDoAnterior } from '../lib/exameAnterior.js';
import EditalVerticalizado from './EditalVerticalizado.jsx';
import MenuDivulgar from './Divulgar.jsx';
import Vitrine from './Vitrine.jsx';
import { aplicarRepescagem, ehOAB, eventosRepescagem } from '../data/modelos.js';
import { enviarEdital } from '../lib/remoto.js';
import { vespera } from '../lib/cronograma.js';
import { disciplinasDo, questoesDo } from '../lib/dados.js';
import { concursosArquivados, proximasDatas, ultimaProva } from '../lib/meusConcursos.js';
import { diasAte, fmtData, fmtPct, resumo } from '../lib/stats.js';
import { PROVEDORES_LOGIN } from '../data/config.js';
import { getModo, criarConta, entrarComProvedor, definirNovaSenha, entrarComSenha, entrarLocal, recuperarSenha } from '../lib/store.js';

export function Login({ aoEntrar }) {
  // quem chega sem conta vê primeiro a apresentação da plataforma; o formulário abre a partir dela
  const vitrinePrimeiro = getModo() === 'conta' || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('vitrine'));
  const [tela, setTela] = useState(vitrinePrimeiro ? 'vitrine' : 'form');
  const [abaInicial, setAbaInicial] = useState('entrar');
  const abrir = (aba) => { setAbaInicial(aba); setTela('form'); };
  if (tela === 'vitrine') return <Vitrine aoCriarConta={() => abrir('criar')} aoEntrar={() => abrir('entrar')} />;
  return (
    <div>
      <MenuDivulgar />
      <LoginForm aoEntrar={aoEntrar} abaInicial={abaInicial} aoVoltar={vitrinePrimeiro ? () => setTela('vitrine') : null} />
    </div>
  );
}

function LoginForm({ aoEntrar, abaInicial, aoVoltar }) {
  const [nome, setNome] = useState('');

  if (getModo() !== 'conta') {
    return (
      <form
        className="card login"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!nome.trim()) return;
          await entrarLocal(nome);
          aoEntrar();
        }}
      >
        {aoVoltar && (
          <button type="button" className="btn peq" onClick={aoVoltar} style={{ marginBottom: 10 }}>← Conhecer a plataforma</button>
        )}
        <h1>Bem-vindo ao EstudaAí</h1>
        <p className="sub">Banco de questões, mapas mentais e desempenho para concursos.</p>
        {getModo() === 'local' && <p className="aviso">Respostas salvas apenas neste aparelho.</p>}
        <label className="campo">
          Como você quer ser chamado?
          <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus placeholder="Seu nome" />
        </label>
        <button className="btn pri" style={{ marginTop: 12, width: '100%' }}>Entrar</button>
      </form>
    );
  }

  return <LoginConta aoEntrar={aoEntrar} abaInicial={abaInicial} aoVoltar={aoVoltar} />;
}

function LoginConta({ aoEntrar, abaInicial, aoVoltar }) {
  const [aba, setAba] = useState(abaInicial || 'entrar'); // entrar | criar | esqueci
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [msg, setMsg] = useState(null);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    setMsg(null);
    setOcupado(true);
    try {
      if (aba === 'entrar') {
        await entrarComSenha(email.trim(), senha);
        aoEntrar();
      } else if (aba === 'criar') {
        if (!nome.trim()) throw new Error('Informe o seu nome.');
        const entrou = await criarConta(nome.trim(), email.trim(), senha);
        if (entrou) aoEntrar();
        else setMsg('Conta criada! Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, volte aqui e clique em "Entrar".');
      } else {
        await recuperarSenha(email.trim());
        setMsg('Se este e-mail tiver conta, você vai receber um link para criar uma nova senha.');
      }
    } catch (er) {
      setErro(er.message);
    } finally {
      setOcupado(false);
    }
  }

  const titulo = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Recuperar senha' }[aba];
  const BOTOES = {
    google: { rotulo: 'Continuar com Google', icone: <IconeGoogle /> },
    azure: { rotulo: 'Continuar com Hotmail / Outlook', icone: <IconeMicrosoft /> },
    apple: { rotulo: 'Continuar com Apple', icone: <span aria-hidden="true"></span> },
  };
  return (
    <div className="login">
      {aoVoltar && (
        <button type="button" className="btn peq" onClick={aoVoltar} style={{ marginBottom: 10 }}>← Conhecer a plataforma</button>
      )}
      <div className="centro" style={{ marginBottom: 16 }}>
        <div className="logo" style={{ fontSize: '2rem' }}>📚 EstudaAí</div>
        <p className="sub">Banco de questões, provas diárias, mapas mentais e desempenho para concursos.</p>
      </div>
      <form className="card" onSubmit={enviar}>
        {aba !== 'esqueci' && (
          <div className="abas" role="tablist">
            <button type="button" role="tab" aria-selected={aba === 'entrar'} onClick={() => { setAba('entrar'); setErro(null); setMsg(null); }}>Entrar</button>
            <button type="button" role="tab" aria-selected={aba === 'criar'} onClick={() => { setAba('criar'); setErro(null); setMsg(null); }}>Criar conta</button>
          </div>
        )}
        <h1>{titulo}</h1>
        {aba !== 'esqueci' && PROVEDORES_LOGIN.length > 0 && (
          <>
            <div className="escolha" style={{ gap: 8 }}>
              {PROVEDORES_LOGIN.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={() => { setErro(null); entrarComProvedor(p).catch((er) => setErro(er.message)); }}
                >
                  {BOTOES[p]?.icone} {BOTOES[p]?.rotulo || p}
                </button>
              ))}
            </div>
            <div className="sub peq centro" style={{ margin: '12px 0 4px' }}>ou com e-mail e senha</div>
          </>
        )}
        {aba === 'criar' && (
          <label className="campo">
            Seu nome
            <input type="text" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como quer ser chamado" />
          </label>
        )}
        <label className="campo" style={{ marginTop: 10 }}>
          E-mail
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
        </label>
        {aba !== 'esqueci' && (
          <label className="campo" style={{ marginTop: 10 }}>
            Senha {aba === 'criar' && <span>(mínimo de 6 caracteres)</span>}
            <input
              type="password"
              required
              minLength={6}
              autoComplete={aba === 'criar' ? 'new-password' : 'current-password'}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              style={{ minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--borda)', background: 'var(--card)', width: '100%' }}
            />
          </label>
        )}
        <button className="btn pri" disabled={ocupado} style={{ marginTop: 14, width: '100%' }}>
          {ocupado ? 'Aguarde…' : aba === 'entrar' ? 'Entrar' : aba === 'criar' ? 'Criar minha conta' : 'Enviar link'}
        </button>
        {erro && <p className="aviso" role="alert" style={{ marginTop: 12 }}>{erro}</p>}
        {msg && <p className="aviso" role="status" style={{ marginTop: 12, background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</p>}
        <div className="centro" style={{ marginTop: 10 }}>
          {aba === 'entrar' && <button type="button" className="praticar" onClick={() => { setAba('esqueci'); setErro(null); }}>Esqueci minha senha</button>}
          {aba === 'esqueci' && <button type="button" className="praticar" onClick={() => setAba('entrar')}>← Voltar para entrar</button>}
        </div>
      </form>
      <p className="sub centro peq">
        Cada pessoa tem a própria conta, com o próprio histórico de estudos. Ninguém vê o desempenho de outra pessoa.
        <br />
        <a href="/privacidade.html">Política de Privacidade</a> · <a href="/termos.html">Termos de Uso</a>
      </p>
    </div>
  );
}

export function NovaSenha({ aoConcluir }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(null);
  return (
    <form
      className="card login"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await definirNovaSenha(senha);
          aoConcluir();
        } catch (er) {
          setErro(er.message);
        }
      }}
    >
      <h1>Criar nova senha</h1>
      <label className="campo">
        Nova senha (mínimo de 6 caracteres)
        <input type="password" required minLength={6} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)}
          style={{ minHeight: 44, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--borda)', background: 'var(--card)', width: '100%' }} />
      </label>
      <button className="btn pri" style={{ marginTop: 12, width: '100%' }}>Salvar nova senha</button>
      {erro && <p className="aviso" style={{ marginTop: 12 }}>{erro}</p>}
    </form>
  );
}

export function MeusConcursos({ ctx }) {
  const { prefs, setPrefs, respostas, abrirFicha, abrirNovoConcurso, abrirImportarProva, abrirEditarConcurso, excluir, ocultar, restaurar, arquivar, desarquivar, abrirCalendario, usuario } = ctx;
  const seguindo = prefs.seguindo || [];
  const [busca, setBusca] = useState('');
  const [confirmar, setConfirmar] = useState(null);
  const [verOcultos, setVerOcultos] = useState(false);
  const ocultos = (prefs.ocultos || []).filter((id) => todosConcursos().some((c) => c.id === id));
  const arquivados = concursosArquivados(prefs);
  const todos = todosConcursos().filter((c) => !ocultos.includes(c.id) && !arquivados.includes(c));
  const termo = busca.trim().toLowerCase();
  const lista = todos
    .filter((c) => !termo || `${c.sigla} ${c.nome} ${c.banca} ${c.orgao || ''}`.toLowerCase().includes(termo))
    .sort((a, b) => Number(seguindo.includes(b.id)) - Number(seguindo.includes(a.id)));
  return (
    <div>
      <div className="linha entre" style={{ marginBottom: 6 }}>
        <h1 style={{ margin: 0 }}>Concursos</h1>
        <div className="linha">
          <button className="btn pri" onClick={abrirNovoConcurso}>{ctx.cabeMaisConcurso ? '+' : '🔒'} Adicionar concurso</button>
          <button className="btn" onClick={() => abrirImportarProva()}>{ctx.acesso.completo ? '📥' : '🔒'} Importar prova</button>
        </div>
      </div>
      <p className="sub">
        Seus concursos são <b>só seus</b> (fases, matérias, datas, cronograma e desempenho). Use <b>+ Adicionar concurso</b> para cadastrar os que você vai fazer.
        Compartilhado entre todos é apenas o banco de questões e os editais verticalizados que cada um decidir compartilhar.
      </p>
      <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="🔎 Procurar concurso (sigla, nome, banca)…" style={{ marginBottom: 12 }} aria-label="Procurar concurso" />
      <div className="grade">
        {lista.map((c) => {
          const seg = seguindo.includes(c.id);
          const pc = prefs.concursos?.[c.id] || {};
          const s = resumo(questoesDo(c.id, pc.cargo || 'ambos', pc.fase, { area: pc.area }), respostas);
          const nQ = questoesDo(c.id, 'ambos', null).length;
          const fase = c.fases?.find((f) => f.id === pc.fase);
          // a data que importa é a da fase que a pessoa está estudando (ex.: só a 2ª fase da OAB)
          const dataSua = (seg && fase?.data) || c.dataProva;
          const faltam = dataSua ? diasAte(dataSua) : null;
          const outrasFases = seg && fase?.data ? (c.fases || []).filter((f) => f.id !== fase.id && f.data) : [];
          const so2fase = seg && c.fases?.length > 1 && fase && c.fases[0].id !== fase.id;
          return (
            <div key={c.id} className="card" style={{ borderColor: seg ? 'var(--pri)' : undefined }}>
              <h2>{c.sigla} – {c.nome}</h2>
              <p className="sub">
                {[c.banca, c.cargos?.length ? c.cargos.map((x) => x.nome).join(' / ') : null].filter(Boolean).join(' · ')}
                {c.fases?.length > 0 && <><br />Fases: {c.fases.map((f) => f.nome).join(' · ')}</>}
                <br />
                {dataSua ? (
                  <>
                    {seg && fase?.data ? <>Sua prova ({fase.nome.split(' – ')[0]}): <b>{fmtData(dataSua)}</b></> : <>Prova em {fmtData(dataSua)}</>}{' '}
                    {faltam >= 0 && <span className="contagem">· faltam {faltam} dias</span>}
                  </>
                ) : (
                  'Data da prova a definir'
                )}
                {outrasFases.map((f) => (
                  <span key={f.id} className="peq" style={{ display: 'block' }}>
                    {f.nome.split(' – ')[0]}: {fmtData(f.data)}{so2fase && f.id === c.fases[0].id ? ' – você não vai fazer' : ''}
                  </span>
                ))}
                {so2fase && (
                  <span className="peq" style={{ display: 'block' }}>
                    ℹ️ Você estuda só a {fase.nome.split(' – ')[0]}{c.modelo === 'oab' || ehOAB(c) ? ' (reaproveitamento da 1ª fase / repescagem, se não passar no exame anterior)' : ''}.
                  </span>
                )}
                <br />
                {nQ} questões no banco{c.editalUrl ? ' · edital em PDF' : ''}
                {anteriorDe(prefs, c.id) && (
                  <span className="peq" style={{ display: 'block' }}>
                    {anteriorDe(prefs, c.id).resultado === 'aprovado' ? <>🎉 Aprovado no {anteriorDe(prefs, c.id).exame}.</> : anteriorDe(prefs, c.id).resultado === 'reprovado' ? <>🔁 Não aprovado no {anteriorDe(prefs, c.id).exame}: esta é a sua repescagem.</> : (
                      <>⏳ Aguardando o resultado do {anteriorDe(prefs, c.id).exame}{proximaDoAnterior(prefs, c) ? <> – {proximaDoAnterior(prefs, c).titulo.split(': ').slice(1).join(': ')}: <b>{fmtData(proximaDoAnterior(prefs, c).data)}</b></> : null}</>
                    )}
                  </span>
                )}
                {c.repescagem && <><br /><b>🔁 Repescagem: 2ª fase do {c.repescagem.exame}{c.repescagem.data ? ` em ${fmtData(c.repescagem.data)}` : ''}</b></>}
              </p>
              {seg && (
                <p>
                  {fase && <>Estudando: <b>{fase.nome}</b>{fase.areas?.find((a) => a.id === pc.area) ? <> – <b>{fase.areas.find((a) => a.id === pc.area).nome}</b></> : null}<br /></>}
                  Acerto geral: <b>{fmtPct(s.pct)}</b> <span className="sub">({s.resolvidas} resolvidas)</span>
                </p>
              )}
              <div className="linha">
                {seg ? (
                  <>
                    <button className="btn pri" disabled={prefs.ativo === c.id} onClick={() => { setPrefs({ ativo: c.id }); ctx.irInicio(); }}>
                      {prefs.ativo === c.id ? '✓ Ativo' : 'Estudar este'}
                    </button>
                    <button className="btn peq" onClick={() => setPrefs({ seguindo: seguindo.filter((x) => x !== c.id), ativo: prefs.ativo === c.id ? seguindo.find((x) => x !== c.id) || null : prefs.ativo })}>
                      Deixar de acompanhar
                    </button>
                    <button className="btn peq" onClick={() => arquivar(c.id)} title="Sai do estudo, mas as datas continuam no calendário">🗄️ Arquivar</button>
                  </>
                ) : (
                  <button className="btn pri" onClick={() => { if (!ctx.cabeMaisConcurso) return ctx.verPlanos('concursos'); setPrefs({ seguindo: [...seguindo, c.id], ativo: c.id }); return ctx.irInicio(); }}>{ctx.cabeMaisConcurso ? '+' : '🔒'} Acompanhar</button>
                )}
                <button className="btn peq" onClick={() => abrirFicha(c.id)}>Ficha e edital</button>
              </div>
              <div className="linha" style={{ marginTop: 8 }}>
                {podeEditarConcurso(c, usuario) ? (
                  <>
                    <button className="btn peq" onClick={() => abrirEditarConcurso(c.id)}>✏️ Editar / reimportar edital</button>
                    <button className="btn peq perigo" onClick={() => setConfirmar(c.id)}>🗑️ Excluir</button>
                  </>
                ) : (
                  <button className="btn peq perigo" onClick={() => setConfirmar(c.id)}>🗑️ Remover da minha lista</button>
                )}
              </div>
              {confirmar === c.id && (
                <div className="aviso" role="alert" style={{ marginTop: 8 }}>
                  {podeEditarConcurso(c, usuario) ? (
                    <p style={{ margin: '0 0 8px' }}>Excluir <b>{c.sigla}</b>? O concurso, o cronograma e as marcações do edital serão apagados. As questões importadas continuam no banco e o seu histórico de respostas não é apagado.</p>
                  ) : (
                    <p style={{ margin: '0 0 8px' }}>Tirar <b>{c.sigla}</b> da sua lista? Ele é um concurso pronto da plataforma, então não é apagado: você pode restaurá-lo depois em "Concursos removidos". Seu histórico de respostas é mantido.</p>
                  )}
                  <div className="linha">
                    <button className="btn perigo" onClick={() => { setConfirmar(null); podeEditarConcurso(c, usuario) ? excluir(c.id) : ocultar(c.id); }}>{podeEditarConcurso(c, usuario) ? 'Sim, excluir' : 'Sim, remover'}</button>
                    <button className="btn" onClick={() => setConfirmar(null)}>Cancelar</button>
                  </div>
                </div>
              )}
              {!c.remoto && <p className="peq sub" style={{ marginTop: 6 }}>Concurso pronto da plataforma (datas e matérias atualizadas pela plataforma)</p>}
            </div>
          );
        })}
      </div>
      {!lista.length && <p className="card sub">Nenhum concurso encontrado. Use <b>+ Adicionar concurso</b> para cadastrar.</p>}
      {arquivados.length > 0 && (
        <section className="card" aria-label="Concursos arquivados">
          <h2 style={{ marginTop: 0 }}>🗄️ Concursos arquivados ({arquivados.length})</h2>
          <p className="sub" style={{ marginTop: 0 }}>Não entram no estudo nem nos cronogramas, mas as datas das publicações continuam no 📅 Calendário.</p>
          <ul className="lista-limpa">
            {arquivados.map((c) => {
              const prova = ultimaProva(c, prefs);
              const prox = proximasDatas(c, prefs);
              return (
                <li key={c.id} style={{ padding: '10px 0', borderTop: '1px solid var(--borda)' }}>
                  <b>{c.sigla} – {c.nome}</b>
                  <div className="peq sub">{[prova && `prova em ${fmtData(prova)}`, `arquivado em ${fmtData(prefs.arquivados[c.id])}`].filter(Boolean).join(' · ')}</div>
                  {prox.length ? (
                    <ul className="peq" style={{ margin: '6px 0' }}>
                      {prox.map((e, i) => <li key={i}><b>{fmtData(e.data)}{e.fim && e.fim !== e.data ? ` a ${fmtData(e.fim)}` : ''}</b> – {e.titulo}</li>)}
                    </ul>
                  ) : <p className="peq sub" style={{ margin: '6px 0' }}>Nenhuma data futura no edital.</p>}
                  <div className="linha">
                    <button className="btn peq" onClick={() => abrirCalendario(c.id)}>📅 Ver no calendário</button>
                    <button className="btn peq" onClick={() => abrirFicha(c.id)}>Ficha e edital</button>
                    <button className="btn peq" onClick={() => desarquivar(c.id)}>↩ Desarquivar</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {ocultos.length > 0 && (
        <section className="card">
          <button className="btn peq" onClick={() => setVerOcultos(!verOcultos)} aria-expanded={verOcultos}>{verOcultos ? '▾' : '▸'} Concursos removidos ({ocultos.length})</button>
          {verOcultos && (
            <ul>
              {ocultos.map((id) => {
                const c = todosConcursos().find((x) => x.id === id);
                return <li key={id} style={{ margin: '6px 0' }}>{c.sigla} – {c.nome} <button className="btn peq" onClick={() => restaurar(id)}>↩ Restaurar</button></li>;
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

const podeEditarConcurso = (c, usuario) => c.remoto && (c.criadoPor === usuario?.id || usuario?.admin);

function EscolhaConfirmada({ titulo, texto, opcoes, aoConfirmar, rotuloBotao }) {
  const [sel, setSel] = useState(null);
  return (
    <section className="card login" style={{ maxWidth: 560 }}>
      <h1>{titulo}</h1>
      <p className="sub">{texto}</p>
      <div className="escolha" role="radiogroup">
        {opcoes.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={sel === o.id}
            className="card bloco-card"
            style={{ borderColor: sel === o.id ? 'var(--pri)' : undefined, borderWidth: 2, background: sel === o.id ? 'var(--pri-claro)' : undefined, margin: 0 }}
            onClick={() => setSel(o.id)}
          >
            <h2 style={{ marginBottom: 2 }}>{sel === o.id ? '◉' : '○'} {o.nome}</h2>
            {o.desc && <p className="sub" style={{ margin: 0 }}>{o.desc}</p>}
          </button>
        ))}
      </div>
      <button className="btn pri" style={{ marginTop: 14, width: '100%' }} disabled={!sel} onClick={() => aoConfirmar(sel)}>
        {sel ? rotuloBotao : 'Selecione uma opção'}
      </button>
    </section>
  );
}

export function EscolhaArea({ concurso, fase, aoEscolher }) {
  return (
    <EscolhaConfirmada
      titulo={`${concurso.sigla} · ${fase.nome}`}
      texto="Qual matéria você vai fazer na 2ª fase? Você estuda só o conteúdo dela (direito material, processual e as peças). Depois de confirmar, sugerimos o seu cronograma."
      opcoes={fase.areas.map((a) => ({ id: a.id, nome: a.nome }))}
      rotuloBotao="Confirmar e montar meu cronograma"
      aoConfirmar={aoEscolher}
    />
  );
}

export function EscolhaFase({ concurso, aoEscolher }) {
  const desc = { 'A-E': 'Múltipla escolha (A a E)', 'A-D': 'Múltipla escolha (A a D)', CE: 'Certo ou Errado', discursiva: 'Discursiva / peça' };
  return (
    <EscolhaConfirmada
      titulo={`${concurso.sigla}: para qual fase você vai estudar?`}
      texto="As matérias, as questões e o cronograma seguem esta escolha. Você pode trocar depois na ficha do concurso."
      opcoes={concurso.fases.map((f) => ({
        id: f.id,
        nome: f.nome,
        desc: [desc[f.formato], f.data ? `prova em ${fmtData(f.data)}` : null, f.areas?.length ? `escolha entre ${f.areas.length} matérias` : 'todas as matérias'].filter(Boolean).join(' · '),
      }))}
      rotuloBotao="Confirmar"
      aoConfirmar={aoEscolher}
    />
  );
}

export function EscolhaCargo({ concurso, aoEscolher }) {
  const [sel, setSel] = useState([]);
  const alternar = (id) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  return (
    <section className="card login" style={{ maxWidth: 560 }}>
      <h1>{concurso.sigla}: para qual cargo você vai concorrer?</h1>
      <p className="sub">Pode marcar mais de um. As provas diárias e as matérias específicas seguem esta escolha (dá para mudar depois em Provas diárias).</p>
      <div className="escolha">
        {concurso.cargos.map((c) => (
          <button key={c.id} role="checkbox" aria-checked={sel.includes(c.id)} className="card bloco-card" style={{ margin: 0, borderWidth: 2, borderColor: sel.includes(c.id) ? 'var(--pri)' : undefined, background: sel.includes(c.id) ? 'var(--pri-claro)' : undefined }} onClick={() => alternar(c.id)}>
            <h2 style={{ marginBottom: 2 }}>{sel.includes(c.id) ? '☑' : '☐'} {c.nome}</h2>
            <p className="sub" style={{ margin: 0 }}>{c.horario}</p>
          </button>
        ))}
      </div>
      <button className="btn pri" style={{ marginTop: 14, width: '100%' }} disabled={!sel.length} onClick={() => aoEscolher(sel.length === concurso.cargos.length ? 'ambos' : sel.length === 1 ? sel[0] : sel)}>
        {sel.length ? 'Confirmar' : 'Marque pelo menos um cargo'}
      </button>
    </section>
  );
}

export function Ficha({ ctx, concurso, voltar }) {
  const { prefs, setPrefs, usuario, abrirEditarConcurso, abrirImportarProva, excluir } = ctx;
  const pc = prefs.concursos?.[concurso.id] || {};
  const cargo = pc.cargo || 'ambos';
  const fase = pc.fase || '';
  const faseObj = concurso.fases?.find((f) => f.id === fase);
  const area = faseObj?.areas?.length ? pc.area || '' : '';
  const marcados = prefs.edital?.[concurso.id] || {};
  const [confirmar, setConfirmar] = useState(false);
  const podeEditar = podeEditarConcurso(concurso, usuario);
  const setPc = (parcial) => setPrefs({ concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, ...parcial } } });
  const marcar = (disc, i) => {
    const atual = new Set(marcados[disc] || []);
    atual.has(i) ? atual.delete(i) : atual.add(i);
    setPrefs({ edital: { ...(prefs.edital || {}), [concurso.id]: { ...marcados, [disc]: [...atual] } } });
  };
  const discs = disciplinasDo(concurso.id, cargo, fase || null, area || null);
  const feitosD = discs.filter((d) => (marcados.__disciplinas || []).includes(d.nome)).length;
  const marcarDisc = (nome) => {
    const atual = new Set(marcados.__disciplinas || []);
    atual.has(nome) ? atual.delete(nome) : atual.add(nome);
    setPrefs({ edital: { ...(prefs.edital || {}), [concurso.id]: { ...marcados, __disciplinas: [...atual] } } });
  };
  const totalT = discs.reduce((s, d) => s + (d.topicos?.length || 0), 0);
  const feitosT = discs.reduce((s, d) => s + (marcados[d.nome]?.filter((i) => i < (d.topicos?.length || 0)).length || 0), 0);
  const p = concurso.prova;
  return (
    <div>
      <button className="btn peq" onClick={voltar} style={{ marginBottom: 10 }}>← Voltar</button>
      <section className="card">
        <h1>{concurso.nome} ({concurso.sigla})</h1>
        <p className="sub">
          {[concurso.banca && `Banca ${concurso.banca}`, concurso.orgao].filter(Boolean).join(' · ')}
          {concurso.banca && (() => {
            const s = siteDaBanca(concurso.banca);
            return s ? (
              <> · <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.oficial ? `Abrir o site da banca ${concurso.banca} em nova aba` : `Procurar o site da banca ${concurso.banca} em nova aba`}>
                🔗 {s.oficial ? 'site da banca' : 'procurar o site'}
              </a></>
            ) : null;
          })()}
        </p>
        <div className="linha">
          <button className="btn" onClick={() => abrirImportarProva(concurso.id, fase, area)}>📥 Importar prova</button>
          {podeEditar && <button className="btn" onClick={() => abrirEditarConcurso(concurso.id)}>✏️ Editar / reimportar edital</button>}
          {podeEditar && !confirmar && <button className="btn perigo" onClick={() => setConfirmar(true)}>🗑️ Excluir</button>}
          {confirmar && (
            <span className="linha" role="alert">
              <span>Excluir este concurso? O cronograma e as marcações do edital serão apagados; as questões continuam no banco e o histórico de respostas é mantido.</span>
              <button className="btn perigo" onClick={() => excluir(concurso.id)}>Sim, excluir</button>
              <button className="btn" onClick={() => setConfirmar(false)}>Cancelar</button>
            </span>
          )}
        </div>
        <div className="filtros" style={{ marginTop: 12 }}>
          {concurso.fases?.length > 0 && (
            <label className="campo">Fase que estou estudando
              <select value={fase} onChange={(e) => setPc({ fase: e.target.value, area: null })}>
                {concurso.fases.map((f) => <option key={f.id} value={f.id}>{f.nome}{f.concluida ? ' (✓ aprovado)' : ''}</option>)}
              </select>
            </label>
          )}
          {faseObj?.areas?.length > 0 && (
            <label className="campo">Minha área
              <select value={area} onChange={(e) => setPc({ area: e.target.value })}>
                <option value="" disabled>Escolha…</option>
                {faseObj.areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </label>
          )}
          {concurso.cargos?.length > 1 && (
            <label className="campo">Meu cargo
              <select value={cargo} onChange={(e) => setPc({ cargo: e.target.value })}>
                {concurso.cargos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                <option value="ambos">Todos os cargos</option>
              </select>
            </label>
          )}
        </div>
      </section>

      {(concurso.modelo === 'oab' || ehOAB(concurso)) && <ExameAnterior ctx={ctx} concurso={concurso} />}
      {podeEditar && (concurso.modelo === 'oab' || ehOAB(concurso)) && <Repescagem ctx={ctx} concurso={concurso} />}

      <section className="card">
        <h2>📅 Datas importantes</h2>
        <ProximaData eventos={eventosDoAluno(concurso, prefs)} />
        <Calendario eventos={eventosDoAluno(concurso, prefs)} />
        {concurso.editalUrl && <p className="peq" style={{ marginTop: 10 }}><a href={concurso.editalUrl} target="_blank" rel="noreferrer">📄 Edital de abertura (PDF)</a></p>}
      </section>

      <section className="card">
        <h2>📋 Edital verticalizado{faseObj ? ` – ${faseObj.nome}` : ''}{faseObj?.areas?.find((a) => a.id === area) ? ` – ${faseObj.areas.find((a) => a.id === area).nome}` : ''}</h2>
        {faseObj?.areas?.length > 0 && !area ? (
          <p className="sub">Escolha a sua área acima para montar o edital verticalizado.</p>
        ) : (
          <EditalVerticalizado key={[concurso.id, fase, area].join('|')} ctx={ctx} concurso={concurso} cargo={cargo} fase={fase || null} area={area || null} />
        )}
      </section>

      {concurso.cargos?.map((c) => (
        <section key={c.id} className="card">
          <h2>{c.nome}</h2>
          <p>
            {c.vagas && <><b>Vagas:</b> {c.vagas}<br /></>}
            {c.remuneracao && <><b>Remuneração:</b> {c.remuneracao}<br /></>}
            {c.requisitos && <><b>Requisitos:</b> {c.requisitos}<br /></>}
            {c.horario && <><b>Horário:</b> {c.horario}</>}
          </p>
        </section>
      ))}
      {p?.blocos && (
        <section className="card">
          <h2>Prova objetiva</h2>
          <p>{p.totalQuestoes} questões · {p.totalPontos} pontos</p>
          <table>
            <thead><tr><th>Bloco</th><th>Questões</th><th>Peso</th><th>Mínimo</th></tr></thead>
            <tbody>
              {p.blocos.map((b) => (
                <tr key={b.nome}><td>{b.nome}</td><td>{b.questoes}</td><td>{b.peso}</td><td style={{ whiteSpace: 'normal' }}>{b.minimo}</td></tr>
              ))}
            </tbody>
          </table>
          <p style={{ marginTop: 8 }}><b>Aprovação:</b> {p.aprovacao}<br /><b>Discursiva:</b> {p.discursiva}</p>
        </section>
      )}
    </div>
  );
}

// OAB: exame anterior cujo resultado o candidato ainda aguarda. As datas entram no calendário e nas datas do concurso.
function ExameAnterior({ ctx, concurso }) {
  const { prefs, setPrefs } = ctx;
  const salvo = anteriorDe(prefs, concurso.id);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState(null);
  const gravar = (v) => {
    const todos = { ...(prefs.exameAnterior || {}) };
    if (v) todos[concurso.id] = v;
    else delete todos[concurso.id];
    setPrefs({ exameAnterior: todos });
  };
  const editar = () => {
    setForm({ exame: salvo?.exame || nomeAnterior(concurso), datas: salvo?.datas?.length ? salvo.datas.map((d) => ({ ...d })) : DATAS_PADRAO.map((d) => ({ ...d })) });
    setAberto(true);
    setStatus(null);
  };
  const mudaData = (i, v) => setForm((f) => ({ ...f, datas: f.datas.map((d, j) => (j === i ? { ...d, ...v } : d)) }));
  const salvar = () => {
    const datas = form.datas.filter((d) => d.titulo.trim() && d.data).map((d) => ({ titulo: d.titulo.trim(), data: d.data, fim: d.fim && d.fim > d.data ? d.fim : '' }));
    gravar({ exame: form.exame.trim() || nomeAnterior(concurso), datas, resultado: salvo?.resultado || null });
    // quem aguarda o resultado da 2ª fase estuda, neste exame, só a 2ª fase
    const f2 = concurso.fases?.find((f) => /^2/.test(f.nome));
    const pc = prefs.concursos?.[concurso.id] || {};
    if (f2 && !pc.fase) setPrefs({ concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, fase: f2.id } } });
    setAberto(false);
  };
  async function lerPdf(f) {
    if (!f) return;
    setStatus('Lendo o edital…');
    try {
      const linhas = await textoDoPdf(f, (p, n) => setStatus(`Lendo página ${p} de ${n}…`));
      const r = lerEdital(linhas);
      const datas = datasDoEdital(r);
      if (!ehOAB(r) || !datas.length) throw new Error('Não encontrei as datas da 2ª fase neste PDF. Preencha as datas à mão.');
      setForm((fm) => ({ exame: r.nome?.replace(/ – OAB$/, '') || fm.exame, datas }));
      setStatus(`✓ ${datas.length} datas lidas do edital. Confira e salve.`);
    } catch (e) {
      setStatus('✗ ' + e.message);
    }
  }
  const prox = proximaDoAnterior(prefs, concurso);
  const hoje = new Date().toLocaleDateString('sv-SE');
  return (
    <section className="card" style={{ borderColor: salvo && !salvo.resultado ? 'var(--pri)' : undefined }}>
      <h2>⏳ Exame anterior (aguardando resultado)</h2>
      {!salvo && !aberto && (
        <>
          <p className="sub">Fez a 2ª fase do exame anterior e ainda aguarda o resultado? Registre aqui as datas (resultado preliminar, recurso, resultado definitivo). Elas aparecem no calendário e nas datas deste concurso. Se você não passar, a 2ª fase deste exame será a sua repescagem.</p>
          <button className="btn pri" onClick={editar}>➕ Registrar o exame anterior</button>
        </>
      )}
      {salvo && !aberto && (
        <>
          <p style={{ marginTop: 0 }}>
            <b>{salvo.exame}</b> – 1ª fase: ✓ aprovado · 2ª fase:{' '}
            {salvo.resultado === 'aprovado' ? <b className="sobe">✓ aprovado</b> : salvo.resultado === 'reprovado' ? <b className="desce">✗ não aprovado</b> : <b>⏳ aguardando resultado</b>}
          </p>
          <ul className="lista-limpa peq">
            {salvo.datas.map((d, i) => (
              <li key={i} style={{ padding: '4px 0', opacity: (d.fim || d.data) < hoje ? 0.6 : 1 }}>
                📌 <b>{fmtData(d.data)}{d.fim ? ` a ${fmtData(d.fim)}` : ''}</b> – {d.titulo}
                {(d.fim || d.data) < hoje ? ' (já passou)' : d.data <= hoje ? ' · é hoje' : ` · faltam ${diasAte(d.data)} ${diasAte(d.data) === 1 ? 'dia' : 'dias'}`}
              </li>
            ))}
            {!salvo.datas.length && <li className="sub">Nenhuma data registrada ainda.</li>}
          </ul>
          {!salvo.resultado && (
            <>
              <p className="peq sub">{prox ? 'Quando o resultado sair, marque abaixo.' : 'O resultado já saiu? Marque abaixo.'}</p>
              <div className="linha">
                <button className="btn peq" onClick={() => gravar({ ...salvo, resultado: 'aprovado' })}>✓ Passei</button>
                <button className="btn peq" onClick={() => gravar({ ...salvo, resultado: 'reprovado' })}>✗ Não passei (vou para a repescagem)</button>
              </div>
            </>
          )}
          {salvo.resultado === 'aprovado' && <p className="aviso" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>🎉 Parabéns pela aprovação! Você não precisa mais deste exame: pode tirá-lo da sua lista em 🏆 Concursos.</p>}
          {salvo.resultado === 'reprovado' && (
            <p className="aviso">
              🔁 Este exame é a sua repescagem: você faz só a 2ª fase{concurso.fases?.find((f) => /^2/.test(f.nome))?.data ? <> em <b>{fmtData(concurso.fases.find((f) => /^2/.test(f.nome)).data)}</b></> : ''}. Quando o edital de repescagem (reaproveitamento da 1ª fase) for publicado, anexe-o no quadro <b>🔁 Repescagem</b> logo abaixo: as datas de inscrição e pagamento são atualizadas.
            </p>
          )}
          <div className="linha" style={{ marginTop: 8 }}>
            <button className="btn peq" onClick={editar}>✎ Editar datas</button>
            {salvo.resultado && <button className="btn peq" onClick={() => gravar({ ...salvo, resultado: null })}>↩ Voltar para “aguardando”</button>}
            <button className="btn peq" onClick={() => gravar(null)}>🗑️ Remover</button>
          </div>
        </>
      )}
      {aberto && form && (
        <div>
          <label className="campo" style={{ maxWidth: 420 }}>Qual exame?<input value={form.exame} onChange={(e) => setForm({ ...form, exame: e.target.value })} /></label>
          <p className="peq sub" style={{ marginBottom: 4 }}>Datas que você está esperando (deixe em branco as que não souber):</p>
          {form.datas.map((d, i) => (
            <div key={i} className="filtros" style={{ alignItems: 'end', marginBottom: 6 }}>
              <label className="campo" style={{ flex: 2, minWidth: 200 }}>O que é<input value={d.titulo} onChange={(e) => mudaData(i, { titulo: e.target.value })} /></label>
              <label className="campo">Data<input type="date" value={d.data} onChange={(e) => mudaData(i, { data: e.target.value })} /></label>
              <label className="campo">Até (se for um período)<input type="date" value={d.fim || ''} onChange={(e) => mudaData(i, { fim: e.target.value })} /></label>
              <button className="btn peq" aria-label={`Remover a data ${d.titulo}`} onClick={() => setForm({ ...form, datas: form.datas.filter((_, j) => j !== i) })}>🗑️</button>
            </div>
          ))}
          <button className="btn peq" onClick={() => setForm({ ...form, datas: [...form.datas, { titulo: '', data: '', fim: '' }] })}>➕ Outra data</button>
          <label className="campo" style={{ marginTop: 10 }}>
            Ou leia as datas do edital do exame anterior (PDF, opcional)
            <input type="file" accept="application/pdf" onChange={(e) => lerPdf(e.target.files[0])} />
          </label>
          {status && <p className="aviso peq" role="status" style={{ background: 'var(--pri-claro)', color: 'var(--txt)' }}>{status}</p>}
          <div className="linha" style={{ marginTop: 10 }}>
            <button className="btn pri" onClick={salvar}>✓ Salvar</button>
            <button className="btn" onClick={() => setAberto(false)}>Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}

// OAB: quem passou na 1ª fase e não na 2ª pode fazer só a 2ª fase do exame seguinte (repescagem).
// O edital do novo exame atualiza as datas: inscrição, pagamento, locais, 2ª fase, resultado...
function Repescagem({ ctx, concurso }) {
  const { prefs, setPrefs, atualizarConcurso } = ctx;
  const [lido, setLido] = useState(null);
  const [arquivo, setArquivo] = useState(null);
  const [status, setStatus] = useState(null);
  const [erro, setErro] = useState(null);
  const rep = concurso.repescagem;

  async function ler(f) {
    if (!f) return;
    setErro(null);
    setLido(null);
    setArquivo(f);
    setStatus('Lendo o edital…');
    try {
      const linhas = await textoDoPdf(f, (p, n) => setStatus(`Lendo página ${p} de ${n}…`));
      const r = lerEdital(linhas);
      if (!ehOAB(r)) throw new Error('Este PDF não parece ser um edital do Exame de Ordem. Confira o arquivo.');
      if (!r.datasFases?.segunda) throw new Error('Não encontrei a data da 2ª fase neste edital. Confira o arquivo ou ajuste as datas em "Editar".');
      setLido(r);
      setStatus(null);
    } catch (e) {
      setErro(e.message);
      setStatus(null);
    }
  }

  async function aplicar() {
    setStatus('Atualizando as datas…');
    try {
      const url = await enviarEdital(arquivo).catch(() => null);
      const novo = aplicarRepescagem(concurso, lido, url, anteriorDe(prefs, concurso.id)?.exame || null);
      await atualizarConcurso(concurso.id, novo);
      // passa a estudar a 2ª fase e ajusta o fim dos cronogramas da 2ª fase para a véspera da nova prova
      const crs = { ...(prefs.cronogramas || {}) };
      for (const k of Object.keys(crs)) if (k.startsWith(`${concurso.id}|f2|`) && crs[k]?.cfg) crs[k] = { ...crs[k], cfg: { ...crs[k].cfg, fim: vespera(novo.repescagem.data) } };
      const pc = prefs.concursos?.[concurso.id] || {};
      setPrefs({ cronogramas: crs, concursos: { ...(prefs.concursos || {}), [concurso.id]: { ...pc, fase: 'f2' } } });
      setLido(null);
      setStatus(`✓ Repescagem registrada: 2ª fase do ${novo.repescagem.exame} em ${fmtData(novo.repescagem.data)}. Datas e cronograma atualizados.`);
    } catch (e) {
      setErro('Não foi possível salvar: ' + e.message);
      setStatus(null);
    }
  }

  const eventos = lido ? eventosRepescagem(lido) : [];
  return (
    <section className="card" style={{ borderColor: rep ? 'var(--pri)' : undefined }}>
      <h2>🔁 Repescagem (reaproveitamento da 1ª fase)</h2>
      {rep ? (
        <p>
          Você está na repescagem: <b>2ª fase do {rep.exame}</b>{rep.data ? <> em <b>{fmtData(rep.data)}</b> {diasAte(rep.data) >= 0 && <span className="contagem">· faltam {diasAte(rep.data)} dias</span>}</> : null}.
          <br />
          <span className="sub">1ª fase: aprovado no {rep.exameOriginal}.{rep.editalUrl && <> <a href={rep.editalUrl} target="_blank" rel="noreferrer">Abrir edital do {rep.exame}</a></>}</span>
        </p>
      ) : (
        <p className="sub">
          Passou na 1ª fase e não foi aprovado na 2ª? Você pode fazer só a 2ª fase do próximo Exame. Anexe aqui o <b>edital do próximo Exame</b> (ex.: 48º): a plataforma atualiza as datas de inscrição, pagamento, locais de prova, 2ª fase e resultados, e ajusta o seu cronograma.
        </p>
      )}
      <label className="campo">
        {rep ? 'Anexar uma retificação ou outro edital de repescagem' : 'Edital de repescagem (PDF)'}
        <input type="file" accept="application/pdf" onChange={(e) => ler(e.target.files[0])} />
      </label>
      {status && <p className="aviso" role="status" style={{ background: 'var(--pri-claro)', color: 'var(--txt)', marginTop: 8 }}>{status}</p>}
      {erro && <p className="aviso" role="alert" style={{ marginTop: 8 }}>✗ {erro}</p>}
      {lido && (
        <div style={{ marginTop: 10 }}>
          <p>
            Encontrei o <b>{lido.nome || lido.sigla}</b>. 2ª fase: <b>{fmtData(lido.datasFases.segunda)}</b>. Datas que entram no seu calendário:
          </p>
          <ul className="peq">
            {eventos.map((e, i) => <li key={i}>{fmtData(e.data)}{e.fim ? ` a ${fmtData(e.fim)}` : ''} – {e.evento}</li>)}
          </ul>
          <p className="sub peq">As datas da 1ª fase do novo exame ficam de fora (você está dispensado dela). As datas já passadas do seu exame atual continuam no histórico.</p>
          <div className="linha">
            <button className="btn pri" onClick={aplicar}>✓ Aplicar repescagem</button>
            <button className="btn" onClick={() => setLido(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}
function IconeGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
function IconeMicrosoft() {
  return (
    <svg width="18" height="18" viewBox="0 0 23 23" aria-hidden="true">
      <path fill="#f35325" d="M1 1h10v10H1z" />
      <path fill="#81bc06" d="M12 1h10v10H12z" />
      <path fill="#05a6f0" d="M1 12h10v10H1z" />
      <path fill="#ffba08" d="M12 12h10v10H12z" />
    </svg>
  );
}
