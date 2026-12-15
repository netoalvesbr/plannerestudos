import { fmtData } from '../lib/stats.js';
import { paraArquivar, proximasDatas } from '../lib/meusConcursos.js';

// 🏁 A prova passou: pergunta se a pessoa quer arquivar o concurso
export default function AvisoArquivar({ ctx }) {
  const { prefs, setPrefs, arquivar } = ctx;
  return paraArquivar(prefs).map(({ c, prova }) => {
    const prox = proximasDatas(c, prefs, 1)[0];
    return (
      <section key={c.id} className="card" role="status" style={{ borderLeft: '6px solid var(--pri)' }}>
        <h2 style={{ marginTop: 0 }}>🏁 A prova de {c.sigla} já passou ({fmtData(prova)}). Deseja arquivar este concurso?</h2>
        <p className="sub" style={{ marginTop: 0 }}>
          Ele sai da lista de estudo, das questões e dos cronogramas. As datas das próximas publicações <b>continuam no 📅 Calendário</b>, e o seu histórico é mantido.
          {prox && <><br />Próxima data: <b>{fmtData(prox.data)}{prox.fim && prox.fim !== prox.data ? ` a ${fmtData(prox.fim)}` : ''}</b> – {prox.titulo}</>}
        </p>
        <div className="linha">
          <button className="btn pri" onClick={() => arquivar(c.id)}>🗄️ Sim, arquivar</button>
          <button className="btn" onClick={() => setPrefs({ naoArquivar: { ...(prefs.naoArquivar || {}), [c.id]: prova } })}>Não, continuar estudando</button>
        </div>
      </section>
    );
  });
}
