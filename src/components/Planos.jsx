// 💎 Planos: compara o gratuito com o completo, mostra em qual a pessoa está e abre o pagamento.
// Também traz as duas peças usadas nas outras telas: o cartão "faz parte do plano completo"
// e a faixa de aviso do início.
import { useState } from 'react';
import { ASSINATURA_ONLINE, CONTATO, DIAS_TESTE, PLANO_PERIODO, PLANO_PRECO } from '../data/config.js';
import { MOTIVOS, NO_GRATUITO, SO_NO_COMPLETO } from '../data/planos.js';
import { supabase } from '../lib/store.js';

const fmtD = (d) => new Date(d).toLocaleDateString('pt-BR');
const dias = (n) => `${n} dia${n === 1 ? '' : 's'}`;
const lista = { listStyle: 'none', padding: 0, margin: '10px 0 0' };

// Assinar: o servidor cria o checkout no Asaas e devolve o endereço da tela de pagamento.
// Mandamos o token da sessão para ele saber qual conta liberar depois — o id nunca vai pelo
// navegador, para ninguém assinar no nome de outra pessoa.
function BotaoAssinar({ email }) {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');
  const assunto = encodeURIComponent('Quero assinar o EstudaAí');
  const corpo = encodeURIComponent(`Olá! Quero assinar o EstudaAí.\n\nMeu e-mail de cadastro: ${email || ''}\n`);
  const porEmail = `mailto:${CONTATO.email}?subject=${assunto}&body=${corpo}`;

  const assinar = async () => {
    setErro('');
    setIndo(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) throw new Error('Sua sessão expirou. Entre de novo e tente outra vez.');
      const r = await fetch('/api/assinar', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const resposta = await r.json().catch(() => ({}));
      if (!r.ok || !resposta.link) throw new Error(resposta.erro || 'Não consegui abrir a tela de pagamento.');
      window.location.href = resposta.link;
    } catch (e) {
      setErro(e.message);
      setIndo(false);
    }
  };

  const estilo = { display: 'block', width: '100%', textAlign: 'center', marginTop: 14 };
  if (!ASSINATURA_ONLINE) return <a className="btn pri" href={porEmail} style={estilo}>Quero assinar</a>;
  return (
    <>
      <button className="btn pri" onClick={assinar} disabled={indo} style={estilo}>
        {indo ? 'Abrindo o pagamento…' : 'Assinar agora'}
      </button>
      {erro && (
        <p className="aviso" role="alert" style={{ margin: '10px 0 0' }}>
          ✗ {erro} Se continuar, escreva para <a href={porEmail}>{CONTATO.email}</a>.
        </p>
      )}
    </>
  );
}

function situacaoEmTexto(acesso, plano) {
  if (acesso.situacao === 'admin') return 'Você é o administrador: acesso completo.';
  if (acesso.situacao === 'local') return 'Você está usando sem conta: tudo liberado e guardado só neste aparelho.';
  if (acesso.situacao === 'assinante') return `Você está no plano completo${plano?.ate ? `, válido até ${fmtD(plano.ate)}` : ''}.`;
  if (acesso.situacao === 'teste') {
    if (plano?.dias == null) return 'Você está com o plano completo liberado.';
    return `Você está testando o plano completo: ${plano.dias <= 1 ? 'termina em menos de 1 dia' : `faltam ${dias(plano.dias)}`}. Depois disso a conta continua no plano gratuito.`;
  }
  return 'Você está no plano gratuito.';
}

export default function Planos({ ctx, plano, motivo = null, retorno = null }) {
  const { acesso, usuario } = ctx;
  const [baixando, setBaixando] = useState(false);
  const m = !acesso.completo && MOTIVOS[motivo];
  const podeAssinar = acesso.situacao === 'gratuito' || acesso.situacao === 'teste';

  const baixarHistorico = async () => {
    setBaixando(true);
    try {
      const url = URL.createObjectURL(new Blob([await ctx.historicoTexto()], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'meu-historico-estudaai.txt';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // se falhar, o caminho do suporte continua no rodapé
    }
    setBaixando(false);
  };

  return (
    <div>
      <h1>💎 Planos</h1>
      {retorno === 'ok' && (
        <p className="aviso" role="status" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>
          {acesso.situacao === 'assinante'
            ? '✓ Pagamento confirmado. O plano completo já está liberado.'
            : 'Recebemos o seu retorno do pagamento. Assim que ele for confirmado, o plano completo é liberado aqui sozinho, normalmente em poucos minutos.'}
        </p>
      )}
      {(retorno === 'cancelada' || retorno === 'expirada') && (
        <p className="aviso" role="status">O pagamento não foi concluído e nada foi cobrado. Você pode tentar de novo quando quiser.</p>
      )}
      {m && (
        <div className="card" role="status" style={{ borderColor: 'var(--pri)', borderWidth: 2 }}>
          <b>🔒 {m[0]} faz parte do plano completo</b>
          <p className="sub" style={{ margin: '4px 0 0' }}>{m[1]}</p>
        </div>
      )}
      <p><b>{situacaoEmTexto(acesso, plano)}</b></p>

      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', marginBottom: 12 }}>
        <section className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Gratuito</h2>
          <p style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>R$ 0</p>
          <p className="sub peq" style={{ marginTop: 2 }}>Sem prazo para acabar.</p>
          <ul style={lista}>{NO_GRATUITO.map((l) => <li key={l} style={{ padding: '3px 0' }}>✓ {l}</li>)}</ul>
        </section>
        <section className="card" style={{ margin: 0, borderColor: 'var(--pri)', borderWidth: 2 }}>
          <h2 style={{ marginTop: 0 }}>Completo</h2>
          <p style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            {PLANO_PRECO}<span className="sub" style={{ fontSize: '1rem', fontWeight: 400 }}>{PLANO_PERIODO}</span>
          </p>
          <p className="sub peq" style={{ marginTop: 2 }}>Sem fidelidade. Cancele quando quiser.</p>
          <ul style={lista}>
            <li style={{ padding: '3px 0' }}><b>✓ Tudo do gratuito e mais:</b></li>
            {SO_NO_COMPLETO.map((l) => <li key={l} style={{ padding: '3px 0' }}>✓ {l}</li>)}
          </ul>
          {podeAssinar && <BotaoAssinar email={usuario?.email} />}
        </section>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1rem' }}>Nada do que você estudou é apagado</h2>
        <p className="sub" style={{ marginBottom: 8 }}>
          Conta nova testa o plano completo por {DIAS_TESTE} dias. Quando o teste ou a assinatura termina, a conta passa
          para o gratuito com tudo guardado: respostas, cronogramas, arquivos e leituras. As leituras antigas continuam
          abertas para ler, copiar e apagar.
        </p>
        <button className="btn" onClick={baixarHistorico} disabled={baixando}>
          {baixando ? 'Preparando…' : '⬇️ Baixar o meu histórico'}
        </button>
      </div>
    </div>
  );
}

// Cartão que entra no lugar de uma ferramenta do plano completo.
export function SoNoCompleto({ ctx, motivo, children = null }) {
  const [titulo, texto] = MOTIVOS[motivo];
  return (
    <div className="card" style={{ borderColor: 'var(--pri)', borderWidth: 2 }}>
      <h3 style={{ marginTop: 0 }}>🔒 {titulo}: faz parte do plano completo</h3>
      <p className="sub">{texto}</p>
      {children}
      <button className="btn pri" onClick={() => ctx.verPlanos(motivo)}>💎 Ver o plano completo ({PLANO_PRECO}{PLANO_PERIODO})</button>
    </div>
  );
}

// Faixa do início: últimos dias do teste ou conta no plano gratuito.
export function AvisoPlano({ acesso, plano, naInicial, aoVerPlanos }) {
  let texto = null;
  if (acesso.situacao === 'teste' && plano?.dias != null && plano.dias <= 3) {
    texto = `${plano.dias <= 1 ? 'Seu teste do plano completo termina em menos de 1 dia.' : `Faltam ${dias(plano.dias)} do seu teste do plano completo.`} Depois a conta continua no gratuito, sem perder nada.`;
  } else if (acesso.situacao === 'gratuito' && naInicial) {
    texto = 'Você está no plano gratuito. Tudo o que você já estudou continua guardado.';
  }
  if (!texto) return null;
  return (
    <p className="aviso" role="status" style={{ background: 'var(--pri-claro)', color: 'var(--txt)' }}>
      {texto} <button className="btn peq" style={{ marginLeft: 6 }} onClick={aoVerPlanos}>💎 Ver planos</button>
    </p>
  );
}
