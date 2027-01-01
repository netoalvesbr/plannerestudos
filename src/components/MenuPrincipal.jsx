import { useEffect, useState } from 'react';

// Menu do topo. No computador aparecem todos os botões. No celular ficam os principais em uma
// linha só e o resto abre em "Mais", para o menu não tomar metade da tela.
// itens: [{ id, icone, nome, ativo, sempre (fica à vista no celular), nota }]
export default function MenuPrincipal({ itens, ir }) {
  const [aberto, setAberto] = useState(false);
  const atual = itens.find((i) => i.ativo);
  useEffect(() => setAberto(false), [atual?.id]);
  const noMais = atual && !atual.sempre; // a tela aberta está dentro de "Mais"
  const temMais = itens.some((i) => !i.sempre);
  const abrir = (id) => { setAberto(false); ir(id); };
  return (
    <nav className={'nav' + (temMais ? ' com-mais' : '') + (aberto ? ' aberto' : '')} aria-label="Principal">
      {itens.map((i) => (
        <button key={i.id} className={i.sempre ? 'sempre' : 'extra'} aria-current={!!i.ativo} onClick={() => abrir(i.id)}>
          <span aria-hidden="true">{i.icone}</span> <span>{i.nome}{i.nota && <small> {i.nota}</small>}</span>
        </button>
      ))}
      {temMais && (
        <button className="mais" aria-expanded={aberto} aria-current={!aberto && noMais} onClick={() => setAberto(!aberto)}>
          <span aria-hidden="true">{aberto ? '✕' : noMais ? atual.icone : '☰'}</span> <span>{aberto ? 'Fechar' : noMais ? atual.nome : 'Mais'}</span>
        </button>
      )}
    </nav>
  );
}
