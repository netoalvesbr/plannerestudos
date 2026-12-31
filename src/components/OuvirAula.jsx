import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { filaDaAula, temVoz, vozesPt } from '../lib/ouvir.js';

// 🔊 Barra para ouvir a aula. Nunca começa sozinha: só quando a pessoa toca em Ouvir.
const LS = 'estudaai.ouvir'; // velocidade e voz deste aparelho
const VELOCIDADES = [0.8, 1, 1.2, 1.4, 1.6];
const lerOpcoes = () => {
  try { return { vel: 1, voz: '', ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch { return { vel: 1, voz: '' }; }
};

export default function OuvirAula({ secoes, rotulos, pedido, aoMudarSecao }) {
  const fila = useMemo(() => filaDaAula(secoes, rotulos), [secoes, rotulos]);
  const [op, setOp] = useState(lerOpcoes);
  const [vozes, setVozes] = useState(() => (temVoz() ? vozesPt() : []));
  const [semPt, setSemPt] = useState(false);
  const [estado, setEstado] = useState('parado'); // parado | tocando | pausado
  const [pos, setPos] = useState(0);
  const [erro, setErro] = useState('');
  const vez = useRef(0); // muda a cada pausa ou salto: a fala antiga não continua a fila
  const opRef = useRef(op);

  useEffect(() => {
    if (!temVoz()) return undefined;
    const s = window.speechSynthesis;
    const atualizar = () => { const v = vozesPt(); setVozes(v); setSemPt(s.getVoices().length > 0 && !v.length); };
    atualizar();
    s.addEventListener?.('voiceschanged', atualizar);
    return () => { vez.current += 1; s.removeEventListener?.('voiceschanged', atualizar); s.cancel(); };
  }, []);

  const falar = useCallback((i) => {
    const s = window.speechSynthesis;
    const minha = ++vez.current;
    s.cancel();
    setErro('');
    const passo = (n) => {
      if (minha !== vez.current) return;
      if (n >= fila.length) { setEstado('parado'); setPos(0); aoMudarSecao?.(null); return; }
      setPos(n);
      aoMudarSecao?.(fila[n].secao);
      const u = new SpeechSynthesisUtterance(fila[n].texto);
      const voz = vozesPt().find((v) => v.voiceURI === opRef.current.voz) || vozesPt()[0];
      if (voz) u.voice = voz;
      u.lang = voz?.lang || 'pt-BR';
      u.rate = opRef.current.vel;
      u.onend = () => passo(n + 1);
      u.onerror = (e) => {
        if (minha !== vez.current || ['canceled', 'interrupted'].includes(e.error)) return;
        setEstado('pausado');
        setErro('A voz do aparelho parou. Toque em Continuar para tentar de novo.');
      };
      s.speak(u);
    };
    setEstado('tocando');
    passo(i);
  }, [fila, aoMudarSecao]);

  // "Ouvir desta parte", tocado dentro da aula
  useEffect(() => {
    if (!pedido) return;
    const i = fila.findIndex((f) => f.secao === pedido.secao);
    if (i >= 0) falar(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido]);

  if (!temVoz()) return <p className="peq sub">🔇 Este navegador não consegue ler a aula em voz alta. Tente pelo Chrome, Edge ou Safari.</p>;
  if (semPt) return <p className="peq sub">🔇 Este aparelho não tem voz em português instalada. Instale uma nas configurações de voz (texto para fala) do aparelho para ouvir a aula.</p>;
  if (!fila.length) return null;

  const pausar = () => { vez.current += 1; window.speechSynthesis.cancel(); setEstado('pausado'); };
  const secao = fila[Math.min(pos, fila.length - 1)].secao;
  const irPara = (s) => { const i = fila.findIndex((f) => f.secao === s); if (i >= 0) falar(i); };
  const mudar = (n) => {
    const novo = { ...op, ...n };
    opRef.current = novo;
    setOp(novo);
    try { localStorage.setItem(LS, JSON.stringify(novo)); } catch { /* segue só nesta tela */ }
    if (estado === 'tocando') falar(pos);
  };
  const ativo = estado !== 'parado';

  return (
    <div className="ouvir" role="group" aria-label="Ouvir a aula">
      <div className="linha">
        {estado === 'tocando'
          ? <button className="btn pri peq" onClick={pausar}>⏸ Pausar</button>
          : <button className="btn pri peq" onClick={() => falar(ativo ? pos : 0)}>{ativo ? '▶ Continuar' : '🔊 Ouvir a aula'}</button>}
        {ativo && <button className="btn peq" disabled={secao === 0} onClick={() => irPara(secao - 1)} aria-label="Parte anterior">⏮</button>}
        {ativo && <button className="btn peq" disabled={secao >= secoes.length - 1} onClick={() => irPara(secao + 1)} aria-label="Próxima parte">⏭</button>}
        <label className="peq">Velocidade{' '}
          <select value={op.vel} onChange={(e) => mudar({ vel: Number(e.target.value) })}>
            {VELOCIDADES.map((v) => <option key={v} value={v}>{String(v).replace('.', ',')}x</option>)}
          </select>
        </label>
        {vozes.length > 1 && (
          <label className="peq">Voz{' '}
            <select value={op.voz || vozes[0].voiceURI} onChange={(e) => mudar({ voz: e.target.value })}>
              {vozes.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {ativo && <div className="peq sub" role="status">{estado === 'tocando' ? 'Ouvindo' : 'Pausado em'}: {secoes[secao].titulo}</div>}
      {erro && <p className="aviso peq" role="alert">{erro}</p>}
    </div>
  );
}
