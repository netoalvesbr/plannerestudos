// 🔔 Lembretes no celular: monta a agenda de avisos do aluno.
//
// Quem sabe o que vence é o navegador (prefs + respostas). Então ele calcula os avisos dos próximos
// dias e manda a lista pronta para o servidor, que só entrega a do dia, uma vez, pela manhã.
// Assim o servidor não precisa ler as respostas de ninguém.
//
// agenda = { 'AAAA-MM-DD': { t: título, c: texto, ir: 'revisao' | 'calendario' } }  (um aviso por dia)
import { hojeIso, somarDiasIso } from './refazer.js';

export const DIAS_REVISAO = 14; // sem abrir o app por 14 dias, os avisos de revisão param sozinhos
export const DIAS_DATAS = 120;
const MAX_TEXTO = 170;

const br = (iso) => iso.split('-').reverse().slice(0, 2).join('/');
const corta = (t) => (t.length > MAX_TEXTO ? `${t.slice(0, MAX_TEXTO - 1).trimEnd()}…` : t);

// eventos: [{ sigla, titulo, data, fim, prova }]; devolve [{ dia, texto, prova }]
export function avisosDasDatas(eventos, hoje = hojeIso()) {
  const v = [];
  const limite = somarDiasIso(hoje, DIAS_DATAS);
  const por = (dia, texto, prova = false) => { if (dia > hoje && dia <= limite) v.push({ dia, texto, prova }); };
  for (const e of eventos) {
    if (!e.data || /você não vai fazer/i.test(e.titulo)) continue;
    const nome = `${e.sigla}: ${e.titulo}`;
    if (e.prova) {
      por(somarDiasIso(e.data, -7), `Falta 1 semana. ${nome}, dia ${br(e.data)}.`, true);
      por(somarDiasIso(e.data, -1), `É amanhã. ${nome}. Confira o local, o horário e o documento.`, true);
      por(e.data, `É hoje. ${nome}. Boa prova!`, true);
    } else if (/inscri|pagamento|boleto|taxa|isen[çc]|recurso/i.test(e.titulo)) {
      // prazos: o que importa é não perder o último dia
      const fim = e.fim || e.data;
      if (fim !== e.data) por(e.data, `Começa hoje. ${nome}, até ${br(fim)}.`);
      por(somarDiasIso(fim, -2), `Termina em 2 dias. ${nome}.`);
      por(fim, `Último dia. ${nome}.`);
    } else por(e.data, `Hoje. ${nome}.`);
  }
  return v;
}

// vencimentos: datas em que cada item de revisão vence; quer: { revisao, datas }
export function montarAgenda({ vencimentos = [], eventos = [], quer = { revisao: true, datas: true }, hoje = hojeIso() }) {
  const dias = {};
  if (quer.datas) for (const a of avisosDasDatas(eventos, hoje)) (dias[a.dia] ||= { datas: [], n: 0 }).datas.push(a);
  if (quer.revisao) {
    for (let i = 1; i <= DIAS_REVISAO; i++) {
      const dia = somarDiasIso(hoje, i);
      const n = vencimentos.filter((d) => d <= dia).length;
      if (n) (dias[dia] ||= { datas: [], n: 0 }).n = n;
    }
  }
  return Object.fromEntries(Object.keys(dias).sort().map((dia) => {
    const { datas, n } = dias[dia];
    const rev = n ? `${n} ${n === 1 ? 'item espera' : 'itens esperam'} por você na Revisão do dia.` : '';
    if (!datas.length) return [dia, { t: 'Revisão do dia', c: rev, ir: 'revisao' }];
    datas.sort((a, b) => b.prova - a.prova);
    const textos = [...new Set(datas.map((d) => d.texto))];
    return [dia, { t: datas[0].prova ? 'Dia de prova chegando' : 'Data do seu concurso', c: corta([...textos, rev].filter(Boolean).join(' ')), ir: 'calendario' }];
  }));
}
