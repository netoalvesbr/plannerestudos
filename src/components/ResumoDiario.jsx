// 📅 Resumo diário da leitura em voz alta: quantas horas foram lidas em cada dia.
import { useState } from 'react';
import { diaLocal, horasMin, lidoEm, lidoPorDia } from '../lib/diarioLeitura.js';

const NA_LISTA = 7;

function nomeDoDia(dia) {
  const d = new Date(`${dia}T12:00:00`);
  const data = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  if (dia === diaLocal()) return `Hoje, ${data}`;
  const semana = d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  return `${semana[0].toUpperCase()}${semana.slice(1)}, ${data}`;
}

export default function ResumoDiario({ tempos }) {
  const [todos, setTodos] = useState(false);
  const porDia = lidoPorDia(tempos);
  if (!porDia.length) return null;
  const hoje = porDia.find((d) => d.dia === diaLocal())?.seg || 0;
  const maior = Math.max(...porDia.map((d) => d.seg));
  const visiveis = todos ? porDia : porDia.slice(0, NA_LISTA);
  return (
    <section className="card">
      <h3 style={{ marginTop: 0, marginBottom: 6 }}>📅 Resumo diário</h3>
      <p style={{ margin: '0 0 4px' }}>
        {hoje ? <>Hoje você leu <b>{horasMin(hoje)}</b>.</> : 'Hoje você ainda não leu.'}{' '}
        Nos últimos 7 dias: <b>{horasMin(lidoEm(porDia, 7))}</b>. Nos últimos 30: <b>{horasMin(lidoEm(porDia, 30))}</b>.
      </p>
      <details>
        <summary>Ver quanto li em cada dia</summary>
        <ul className="lido-por-dia">
          {visiveis.map((d) => (
            <li key={d.dia}>
              <div className="linha entre">
                <span>{nomeDoDia(d.dia)}</span>
                <span><b>{horasMin(d.seg)}</b> <span className="sub peq">· {d.leituras} leitura{d.leituras === 1 ? '' : 's'}</span></span>
              </div>
              <div className="barra" aria-hidden="true"><i style={{ width: `${(d.seg / maior) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        {porDia.length > NA_LISTA && (
          <button className="btn peq" onClick={() => setTodos(!todos)}>
            {todos ? 'Mostrar só os mais recentes' : `Ver todos os ${porDia.length} dias`}
          </button>
        )}
        <p className="sub peq" style={{ marginBottom: 0 }}>Conta só o tempo lendo, sem as pausas. Dias sem leitura não aparecem.</p>
      </details>
    </section>
  );
}
