// Botão "Instalar no celular": instala com um toque onde o navegador deixa; senão mostra o passo a passo.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { estadoInstalacao, instalar, ouvirInstalacao, tipoAparelho } from '../lib/appCelular.js';

const PASSOS = {
  iphone: ['No iPhone ou iPad', ['Abra estudaaiconcursos.com.br no Safari.', 'Toque em Compartilhar (o quadrado com a seta para cima).', 'Escolha "Adicionar à Tela de Início" e toque em "Adicionar".']],
  android: ['No Android', ['Abra estudaaiconcursos.com.br no Chrome.', 'Toque nos três pontinhos, no canto de cima.', 'Escolha "Instalar app" ou "Adicionar à tela inicial" e confirme.']],
  computador: ['No computador', ['Abra estudaaiconcursos.com.br no Chrome ou no Edge.', 'Clique no ícone de instalar, no fim da barra de endereço.', 'Confirme em "Instalar".']],
};

export default function InstalarApp({ className = 'btn peq', rotulo = 'Instalar no celular', faixa = false }) {
  const estado = useSyncExternalStore(ouvirInstalacao, estadoInstalacao);
  const [aberto, setAberto] = useState(false);
  const [dispensado, setDispensado] = useState(() => {
    try { return !!localStorage.getItem('estudaai-instalar-depois'); } catch { return false; }
  });
  const fecharRef = useRef(null);
  const botaoRef = useRef(null);
  const aparelho = tipoAparelho();
  const fechar = () => {
    setAberto(false);
    setTimeout(() => botaoRef.current?.focus(), 0);
  };
  useEffect(() => {
    if (!aberto) return undefined;
    fecharRef.current?.focus();
    const tecla = (e) => e.key === 'Escape' && fechar();
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto]);

  if (estado === 'instalado') return null;
  if (faixa && (dispensado || aparelho === 'computador')) return null;

  const tocar = async () => {
    if (estado === 'pronto' && (await instalar())) return;
    setAberto(true);
  };
  const depois = () => {
    try { localStorage.setItem('estudaai-instalar-depois', '1'); } catch { /* sem armazenamento: some só nesta visita */ }
    setDispensado(true);
  };
  const botao = <button type="button" ref={botaoRef} className={className} onClick={tocar}>📲 {rotulo}</button>;

  return (
    <>
      {faixa ? (
        <div className="aviso" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', background: 'var(--pri-claro)', color: 'var(--txt)' }}>
          <span><b>Use o EstudaAí como aplicativo.</b> Ele fica com ícone na tela do celular e abre em tela cheia.</span>
          {botao}
          <button type="button" className="btn peq" onClick={depois}>Agora não</button>
        </div>
      ) : botao}
      {aberto && (
        <>
          <div className="ajuda-fundo" onClick={fechar} />
          <section className="ajuda-caixa" role="dialog" aria-modal="true" aria-labelledby="inst-t" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 id="inst-t" style={{ margin: 0, flex: 1, fontSize: '1.15rem' }}>📲 Instalar o EstudaAí</h2>
              <button type="button" ref={fecharRef} className="btn peq" onClick={fechar} aria-label="Fechar">✕</button>
            </div>
            {(aparelho === 'computador' ? ['iphone', 'android', 'computador'] : [aparelho]).map((k) => (
              <div key={k}>
                <h3 style={{ margin: '14px 0 4px', fontSize: '1rem' }}>{PASSOS[k][0]}</h3>
                <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 4 }}>{PASSOS[k][1].map((p) => <li key={p}>{p}</li>)}</ol>
              </div>
            ))}
            <p className="sub peq" style={{ margin: '14px 0 0' }}>É o mesmo site, com a mesma conta e o mesmo histórico. Não precisa de loja de aplicativos e se atualiza sozinho.</p>
          </section>
        </>
      )}
    </>
  );
}
