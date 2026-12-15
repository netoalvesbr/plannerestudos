// Botão flutuante "Posso ajudar?" — fica no canto inferior direito de TODAS as telas
// (entrada, página de vendas e dentro do app). A pessoa escreve a dúvida e escolhe
// mandar pelo WhatsApp ou por e-mail; os contatos vêm de src/data/config.js (CONTATO).
// As páginas estáticas de public/ têm a mesma coisa em public/ajuda.js.
import { useEffect, useRef, useState } from 'react';
import { CONTATO, NOME_PLATAFORMA } from '../data/config.js';

export default function PossoAjudar() {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState('');
  const [duvida, setDuvida] = useState('');
  const [faltou, setFaltou] = useState(false);
  const campo = useRef(null);
  const botao = useRef(null);

  const fechar = () => {
    setAberto(false);
    setFaltou(false);
    setTimeout(() => botao.current?.focus(), 0);
  };

  useEffect(() => {
    if (!aberto) return undefined;
    campo.current?.focus();
    const tecla = (e) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto]);

  const texto = () => {
    const linhas = [`Olá! Tenho uma dúvida sobre o ${NOME_PLATAFORMA}.`, ''];
    if (nome.trim()) linhas.push(`Nome: ${nome.trim()}`, '');
    linhas.push(duvida.trim());
    return linhas.join('\n');
  };

  const enviar = (canal) => {
    if (!duvida.trim()) {
      setFaltou(true);
      campo.current?.focus();
      return;
    }
    const msg = texto();
    const url = canal === 'whatsapp'
      ? `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent(msg)}`
      : `mailto:${CONTATO.email}?subject=${encodeURIComponent(`Dúvida – ${NOME_PLATAFORMA}`)}&body=${encodeURIComponent(msg)}`;
    if (canal === 'whatsapp') window.open(url, '_blank', 'noopener');
    else window.location.href = url;
    setDuvida('');
    fechar();
  };

  return (
    <>
      {aberto && <div className="ajuda-fundo" onClick={fechar} aria-hidden="true" />}
      {aberto && (
        <section className="ajuda-caixa" role="dialog" aria-modal="true" aria-labelledby="ajuda-titulo">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <h2 id="ajuda-titulo" style={{ margin: 0, fontSize: '1.1rem', flex: 1 }}>💬 Posso ajudar?</h2>
            <button type="button" className="btn peq" onClick={fechar} aria-label="Fechar ajuda">✕</button>
          </div>
          <p className="sub peq" style={{ margin: '0 0 12px', color: 'var(--sub)' }}>
            Escreva sua dúvida e escolha por onde quer enviar. Respondemos em {CONTATO.prazoResposta}.
          </p>
          <label style={{ display: 'grid', gap: 4, marginBottom: 10 }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Seu nome (opcional)</span>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
          </label>
          <label style={{ display: 'grid', gap: 4, marginBottom: 6 }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Sua dúvida</span>
            <textarea
              ref={campo}
              rows={5}
              value={duvida}
              onChange={(e) => { setDuvida(e.target.value); if (faltou) setFaltou(false); }}
              aria-invalid={faltou}
              aria-describedby={faltou ? 'ajuda-erro' : undefined}
              placeholder="Ex.: não estou conseguindo importar o edital do meu concurso…"
            />
          </label>
          {faltou && <p id="ajuda-erro" role="alert" style={{ color: 'var(--erro)', margin: '0 0 8px', fontSize: '0.9rem' }}>✗ Escreva sua dúvida antes de enviar.</p>}
          <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
            {CONTATO.whatsapp && (
              <button type="button" className="btn pri" onClick={() => enviar('whatsapp')}>📱 Enviar pelo WhatsApp</button>
            )}
            <button type="button" className="btn" onClick={() => enviar('email')}>✉️ Enviar por e-mail</button>
          </div>
          <p className="sub peq" style={{ margin: '10px 0 0', color: 'var(--sub)', fontSize: '0.82rem' }}>
            O WhatsApp ou o seu aplicativo de e-mail abre com a mensagem pronta — é só tocar em enviar.
            {' '}E-mail: <a href={`mailto:${CONTATO.email}`}>{CONTATO.email}</a>
          </p>
        </section>
      )}
      {!aberto && (
        <button ref={botao} type="button" className="ajuda-fab" onClick={() => setAberto(true)} aria-haspopup="dialog">
          <span aria-hidden="true">💬</span> Posso ajudar?
        </button>
      )}
    </>
  );
}
