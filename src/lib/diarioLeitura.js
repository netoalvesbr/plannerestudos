// 📅 Quanto tempo foi lido em cada dia.
//
// Uma leitura pode atravessar dias: a pessoa continua amanhã a de hoje, ou lê até depois da
// meia-noite. Por isso cada leitura guarda `dias` ({ 'AAAA-MM-DD': segundos }). As antigas não
// têm, e contam inteiras no dia em que começaram.

/** O dia no relógio da pessoa, e não em UTC: às 20h do Acre já é amanhã em UTC. */
export const diaLocal = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE');

export const diasDaLeitura = (l) => (l?.dias && Object.keys(l.dias).length
  ? l.dias
  : { [diaLocal(l?.criado_em || Date.now())]: l?.segundos || 0 });

/** `dias` com mais `seg` segundos em `dia` (negativo devolve silêncio contado como leitura). */
export const somarNoDia = (dias, seg, dia = diaLocal()) => ({ ...dias, [dia]: Math.max(0, (dias?.[dia] || 0) + seg) });

/** [{ dia, seg, leituras }], do mais recente ao mais antigo. Menos de um minuto no dia não conta. */
export function lidoPorDia(leituras) {
  const mapa = {};
  for (const l of leituras || []) {
    for (const [dia, seg] of Object.entries(diasDaLeitura(l))) {
      if (!(seg > 0)) continue;
      mapa[dia] = mapa[dia] || { dia, seg: 0, leituras: 0 };
      mapa[dia].seg += seg;
      mapa[dia].leituras += 1;
    }
  }
  return Object.values(mapa).filter((d) => d.seg >= 60).sort((a, b) => b.dia.localeCompare(a.dia));
}

/** Total dos últimos `n` dias, contando o de hoje. */
export function lidoEm(porDia, n, hoje = new Date()) {
  const desde = diaLocal(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (n - 1)));
  const ate = diaLocal(hoje);
  return porDia.filter((d) => d.dia >= desde && d.dia <= ate).reduce((a, d) => a + d.seg, 0);
}

/** 9286 → "2h34"; 1500 → "25 min". */
export function horasMin(seg) {
  const m = Math.floor((seg || 0) / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
}
