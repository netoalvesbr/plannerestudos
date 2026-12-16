// Links para conferir na fonte oficial os dispositivos citados num texto do treino:
// CF e leis no Planalto, súmulas e temas no portal do STF.
const P = 'https://www.planalto.gov.br/ccivil_03/';
const LEIS = {
  '9.868/1999': ['Lei nº 9.868/1999 (ADI/ADC/ADO)', P + 'leis/l9868.htm'],
  '9.882/1999': ['Lei nº 9.882/1999 (ADPF)', P + 'leis/l9882.htm'],
  '12.016/2009': ['Lei nº 12.016/2009 (Mandado de Segurança)', P + '_ato2007-2010/2009/lei/l12016.htm'],
  '13.300/2016': ['Lei nº 13.300/2016 (Mandado de Injunção)', P + '_ato2015-2018/2016/lei/l13300.htm'],
  '4.717/1965': ['Lei nº 4.717/1965 (Ação Popular)', P + 'leis/l4717.htm'],
  '7.347/1985': ['Lei nº 7.347/1985 (Ação Civil Pública)', P + 'leis/l7347orig.htm'],
  '9.507/1997': ['Lei nº 9.507/1997 (Habeas Data)', P + 'leis/l9507.htm'],
  '11.417/2006': ['Lei nº 11.417/2006 (Súmula Vinculante)', P + '_ato2004-2006/2006/lei/l11417.htm'],
  '8.038/1990': ['Lei nº 8.038/1990', P + 'leis/l8038.htm'],
};
const CF = P + 'constituicao/constituicaocompilado.htm';
const CPC = P + '_ato2015-2018/2015/lei/l13105.htm';

export function fontesDe(paras) {
  const t = paras.join(' ');
  const out = new Map();
  for (const m of t.matchAll(/Arts?\. (\d+)(?:º|-[A-Z])?[^.;]{0,90}?(CRFB|Constituição)/g)) {
    const n = m[1];
    out.set('cf' + n, [`CF, Art. ${n}${+n < 10 ? 'º' : ''}`, `${CF}#art${n}`]);
  }
  if (/CRFB|Constituição/.test(t) && ![...out.keys()].some((k) => k.startsWith('cf'))) out.set('cf', ['Constituição Federal', CF]);
  for (const m of t.matchAll(/Lei (?:nº )?([\d.]+\/\d{4})/g)) if (LEIS[m[1]]) out.set(m[1], LEIS[m[1]]);
  if (/\bCPC\b|Código de Processo Civil/.test(t)) out.set('cpc', ['Código de Processo Civil', CPC]);
  for (const m of t.matchAll(/Súmula Vinculante (?:nº )?(\d+)/g)) out.set('sv' + m[1], [`Súmula Vinculante nº ${m[1]}`, `https://portal.stf.jus.br/jurisprudencia/sumariosumulas.asp?base=26&sumula=${m[1]}`]);
  for (const m of t.matchAll(/Súmulas? (?:nº )?(\d+)(?: e (?:nº )?(\d+))? do (STF|STJ)/g)) {
    for (const n of [m[1], m[2]].filter(Boolean)) {
      if (m[3] === 'STF') out.set('s' + n, [`Súmula nº ${n} do STF`, `https://portal.stf.jus.br/jurisprudencia/sumariosumulas.asp?base=30&sumula=${n}`]);
      else out.set('stj' + n, [`Súmula nº ${n} do STJ`, `https://scon.stj.jus.br/SCON/sumstj/toc.jsp?livre=%27${n}%27.num.`]);
    }
  }
  for (const m of t.matchAll(/Tema (?:nº )?([\d.]+)/g)) {
    const n = m[1].replace('.', '');
    out.set('tema' + n, [`Tema ${m[1]} (repercussão geral)`, `https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=${n}`]);
  }
  return [...out.values()];
}
