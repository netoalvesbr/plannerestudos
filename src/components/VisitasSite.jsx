// 🌎 Visitas ao site — quantas pessoas abriram o site (com ou sem conta), por dia, semana
// e mês, de onde vieram (Google, Instagram…) e de qual região.
import { useEffect, useState } from 'react';
import { definirNaoContar, naoContarEsteAparelho, resumoVisitas } from '../lib/visitas.js';

const UF = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais',
  PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
const REGIAO = {
  Norte: ['AC', 'AM', 'AP', 'PA', 'RO', 'RR', 'TO'], Nordeste: ['AL', 'BA', 'CE', 'MA', 'PB', 'PE', 'PI', 'RN', 'SE'],
  'Centro-Oeste': ['DF', 'GO', 'MS', 'MT'], Sudeste: ['ES', 'MG', 'RJ', 'SP'], Sul: ['PR', 'RS', 'SC'],
};
const regiaoDe = (uf) => Object.keys(REGIAO).find((r) => REGIAO[r].includes(uf)) || null;
const nomesPais = (() => {
  try { return new Intl.DisplayNames(['pt-BR'], { type: 'region' }); } catch { return null; }
})();
const pais = (c) => (!c || c === '?' ? 'Local desconhecido' : (nomesPais?.of(c) || c));
const lugar = (e) => (e.pais === 'BR' ? (UF[e.estado] || (e.estado === '?' ? 'Brasil (estado desconhecido)' : e.estado)) : pais(e.pais));
const PERIODOS = [[1, 'Hoje'], [7, 'Últimos 7 dias'], [30, 'Últimos 30 dias']];
const DISP = { celular: '📱 Celular', computador: '💻 Computador', tablet: '📲 Tablet' };
const fmtDia = (d) => new Date(`${d}T12:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);

function Barras({ itens, rotulo, total }) {
  if (!itens.length) return <p className="sub peq">Nenhuma visita neste período.</p>;
  const max = Math.max(1, ...itens.map((i) => i.visitas));
  return (
    <ul className="lista-barras">
      {itens.map((i, k) => (
        <li key={k}>
          <span className="nome">{rotulo(i)}</span>
          <span className="trilho" aria-hidden="true"><i style={{ width: `${(i.visitas / max) * 100}%` }} /></span>
          <span className="qtd">{i.visitas} <small>({pct(i.visitas, total)}%)</small></span>
        </li>
      ))}
    </ul>
  );
}

export default function VisitasSite() {
  const [dias, setDias] = useState(30);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [naoContar, setNaoContar] = useState(naoContarEsteAparelho());

  const carregar = (d = dias) => {
    setCarregando(true);
    setErro(null);
    resumoVisitas(d).then(setDados).catch(setErro).finally(() => setCarregando(false));
  };
  useEffect(() => { carregar(dias); }, [dias]); // eslint-disable-line react-hooks/exhaustive-deps

  const alternarNaoContar = () => {
    definirNaoContar(!naoContar);
    setNaoContar(!naoContar);
  };

  if (erro?.semTabela) {
    return (
      <section className="card">
        <h2>🌎 Visitas ao site</h2>
        <p className="aviso">✗ O contador de visitas ainda não foi ativado no banco. Rode o arquivo <b>supabase/015_visitas.sql</b> no SQL Editor do Supabase e clique em Atualizar.</p>
        <button className="btn peq" onClick={() => carregar()}>↻ Atualizar</button>
      </section>
    );
  }

  const t = dados?.totais;
  const doPeriodo = dias === 1 ? t?.dia : dias === 7 ? t?.semana : t?.mes;
  const totalPeriodo = doPeriodo?.visitas || 0;
  // estados do Brasil agrupados por região
  const regioes = {};
  for (const e of dados?.estados || []) {
    const r = e.pais === 'BR' ? (regiaoDe(e.estado) || 'Brasil (estado desconhecido)') : 'Fora do Brasil';
    regioes[r] = (regioes[r] || 0) + e.visitas;
  }
  const listaRegioes = Object.entries(regioes).map(([nome, visitas]) => ({ nome, visitas })).sort((a, b) => b.visitas - a.visitas);
  const maxDia = Math.max(1, ...(dados?.dias || []).map((d) => d.visitas));

  return (
    <section className="card">
      <div className="linha entre">
        <h2 style={{ margin: 0 }}>🌎 Visitas ao site</h2>
        <button className="btn peq" onClick={() => carregar()} disabled={carregando}>{carregando ? 'Carregando…' : '↻ Atualizar'}</button>
      </div>
      <p className="sub peq">
        Toda pessoa que abre o site conta, com ou sem conta: quem achou no Google, clicou num link ou digitou o endereço.
        Cada abertura numa aba do navegador é 1 visita; "visitantes" são navegadores diferentes. A região é aproximada.
      </p>
      {erro && <p className="aviso" role="alert">✗ {erro.message}</p>}

      {t && (
        <div className="resumos">
          {[['Hoje', t.dia], ['Últimos 7 dias', t.semana], ['Últimos 30 dias', t.mes]].map(([rot, x]) => (
            <div className="card" key={rot}>
              <div className="sub">{rot}</div>
              <div className="numero">{x.visitas}</div>
              <div className="peq sub">visitas · {x.visitantes} visitante{x.visitantes === 1 ? '' : 's'} · {x.novos} nov{x.novos === 1 ? 'o' : 'os'}</div>
            </div>
          ))}
        </div>
      )}

      {dados?.dias && (
        <>
          <h3 style={{ marginBottom: 4 }}>Visitas por dia (últimos 30 dias)</h3>
          <div className="barras-dias" role="img" aria-label={`Visitas por dia nos últimos 30 dias. Maior valor: ${maxDia}.`}>
            {dados.dias.map((d) => (
              <div key={d.dia} className="barra-dia" title={`${fmtDia(d.dia)}: ${d.visitas} visitas, ${d.visitantes} visitantes`}>
                <span className="valor">{d.visitas || ''}</span>
                <i style={{ height: `${(d.visitas / maxDia) * 100}%` }} />
                <span className="rot">{d.dia.slice(8)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {dados && (
        <>
          <div className="abas" role="tablist" aria-label="Período do detalhamento" style={{ marginTop: 14 }}>
            {PERIODOS.map(([n, rot]) => (
              <button key={n} role="tab" aria-selected={dias === n} onClick={() => setDias(n)}>{dias === n ? '✓ ' : ''}{rot}</button>
            ))}
          </div>
          <p className="sub peq" style={{ marginTop: 6 }}>{totalPeriodo} visitas no período{dados.logados ? ` · ${dados.logados} de pessoas já logadas` : ''}.</p>

          <div className="grade-visitas">
            <div>
              <h3>🗺️ Por região do Brasil</h3>
              <Barras itens={listaRegioes} rotulo={(i) => i.nome} total={totalPeriodo} />
            </div>
            <div>
              <h3>📍 Por estado</h3>
              <Barras itens={dados.estados || []} rotulo={(e) => (e.pais === 'BR' && UF[e.estado] ? `${UF[e.estado]} (${e.estado})` : lugar(e))} total={totalPeriodo} />
            </div>
            <div>
              <h3>🏙️ Cidades</h3>
              <Barras itens={dados.cidades || []} rotulo={(c) => (c.cidade === '?' ? `${lugar(c)} — cidade desconhecida` : `${c.cidade}${c.pais === 'BR' ? `/${c.estado}` : ` (${pais(c.pais)})`}`)} total={totalPeriodo} />
            </div>
            <div>
              <h3>🔗 De onde vieram</h3>
              <Barras itens={dados.origens || []} rotulo={(o) => (o.origem === 'Direto' ? 'Direto (digitou, favoritos ou app)' : o.origem)} total={totalPeriodo} />
              <h3>📱 Aparelho</h3>
              <Barras itens={dados.dispositivos || []} rotulo={(d) => DISP[d.dispositivo] || d.dispositivo} total={totalPeriodo} />
            </div>
          </div>
        </>
      )}

      <label className="linha" style={{ gap: 8, marginTop: 12, cursor: 'pointer' }}>
        <input type="checkbox" checked={naoContar} onChange={alternarNaoContar} />
        <span>Não contar as minhas visitas neste aparelho {naoContar ? '(✓ suas visitas daqui não entram na conta)' : ''}</span>
      </label>
    </section>
  );
}
