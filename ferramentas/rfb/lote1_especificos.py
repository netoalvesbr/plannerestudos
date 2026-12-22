from base import *
from datetime import date, timedelta

CG = Materia("Contabilidade Geral", ESP)
nota, icms, ipi, frete = 100_000, 18_000, 10_000, 2_000
v = nota - icms + ipi + frete
c, d = nums(v, [nota + ipi + frete, nota - icms + frete, nota - icms - ipi + frete, nota - icms + ipi, nota])
CG("Operações com mercadorias – custo de aquisição", "média",
   f"Uma empresa comercial, contribuinte do ICMS e não contribuinte do IPI, comprou mercadorias para revenda. O preço dos produtos foi de {rs(nota)}, com ICMS de {rs(icms)} incluído. A nota destacou IPI de {rs(ipi)}, cobrado à parte. A empresa pagou ainda {rs(frete)} de frete, sem crédito de ICMS. Desconsiderando outros tributos, o custo de aquisição registrado em estoques foi de",
   c, d, f"O ICMS é recuperável e sai do custo. O IPI não é recuperável para quem só revende e entra no custo, assim como o frete pago pelo comprador: 100.000 − 18.000 + 10.000 + 2.000 = {c}.",
   "NBC TG 16 (R2), itens 10 e 11")
est = [(100, 20), (200, 23)]
vend = 220
peps = 100 * 20 + 120 * 23
med = vend * (100 * 20 + 200 * 23) / 300
c, d = nums(peps, [med, 200 * 23 + 20 * 20, 220 * 23, 220 * 20])
CG("Operações com mercadorias – critérios de avaliação", "média",
   "Uma empresa iniciou o mês com 100 unidades de uma mercadoria, ao custo unitário de R$ 20. No dia 10, comprou 200 unidades a R$ 23 cada. No dia 20, vendeu 220 unidades. Pelo critério PEPS, o custo das mercadorias vendidas foi de",
   c, d, f"No PEPS saem primeiro as unidades mais antigas: 100 × 20 + 120 × 23 = 2.000 + 2.760 = {c}. Pela média ponderada seria 220 × 22 = {rs(med)}. O valor {rs(200*23+20*20)} corresponde ao UEPS, que a NBC TG 16 não admite.",
   "NBC TG 16 (R2), itens 25 a 27")
vc = 500_000 - 4 * (500_000 - 50_000) / 10
dep = (vc - 20_000) / 4
c, d = nums(dep, [45_000, vc / 4, (500_000 - 20_000) / 8, (vc - 50_000) / 4, (500_000 - 20_000) / 4])
CG("Depreciação – mudança de estimativa", "difícil",
   "Uma máquina foi adquirida por R$ 500.000, com valor residual de R$ 50.000 e vida útil de 10 anos, pelo método linear. Ao fim do quarto ano, a empresa concluiu que a máquina será usada por mais 4 anos e que o valor residual será de R$ 20.000. A despesa anual de depreciação a partir do quinto ano é de",
   c, d, f"Depreciação anual original: (500.000 − 50.000) ÷ 10 = 45.000. Após 4 anos, o valor contábil é 500.000 − 180.000 = {rs(vc)}. Mudança de estimativa é prospectiva: ({br(vc)} − 20.000) ÷ 4 = {c}. Não se recalculam os anos anteriores.",
   "NBC TG 27 (R4), item 51; NBC TG 23 (R2)")
CG("Ativos intangíveis – pesquisa e desenvolvimento", "difícil",
   "No desenvolvimento interno de um software para uso próprio, uma empresa gastou R$ 200 mil na fase de pesquisa, R$ 120 mil na fase de desenvolvimento antes de demonstrar o atendimento a todos os critérios de reconhecimento e R$ 300 mil depois dessa demonstração. Gastou ainda R$ 40 mil para treinar a equipe que usará o sistema. O valor reconhecido no ativo intangível é de",
   "R$ 300 mil.", ["R$ 340 mil.", "R$ 420 mil.", "R$ 460 mil.", "R$ 620 mil."],
   "Gastos com pesquisa são sempre despesa. Os de desenvolvimento só são ativados a partir do momento em que todos os critérios são atendidos, e o que já foi lançado como despesa não pode ser ativado depois. Gastos com treinamento não integram o custo do intangível.",
   "NBC TG 04 (R4), itens 54, 57, 65, 67 e 71")
CG("Provisões e passivos contingentes", "difícil",
   """Em 31/12, o departamento jurídico de uma empresa informou a situação de três processos em que ela é ré:

Processo 1: perda provável, com desembolso estimado de forma confiável em R$ 300 mil.
Processo 2: perda possível, com desembolso estimado em R$ 500 mil.
Processo 3: perda remota, com desembolso estimado em R$ 100 mil.

Nas demonstrações contábeis, a empresa deve""",
   "reconhecer provisão de R$ 300 mil, divulgar o processo 2 em nota explicativa e não divulgar o processo 3.",
   ["reconhecer provisão de R$ 800 mil e divulgar o processo 3 em nota explicativa.",
    "reconhecer provisão de R$ 300 mil e divulgar os processos 2 e 3 em nota explicativa.",
    "reconhecer provisão de R$ 900 mil, em respeito à prudência.",
    "divulgar os três processos em nota explicativa, sem reconhecer provisão antes do trânsito em julgado."],
   "Reconhece-se provisão quando há obrigação presente, saída provável de recursos e estimativa confiável. O passivo contingente de perda possível é apenas divulgado. Se a possibilidade de saída é remota, nem a divulgação é exigida.",
   "NBC TG 25 (R2), itens 14, 27, 28 e 86")
vp = 121_000 / 1.1
c, d = nums(vp, [121_000, 121_000 * .9, 121_000 / 1.21, 133_100])
CG("Ajuste a valor presente", "difícil",
   "Em 31/12/2025, uma empresa comprou equipamento para uso próprio, com pagamento de R$ 121.000 em parcela única após 12 meses. A taxa de juros aplicável à operação é de 10% ao ano e o efeito do ajuste é relevante. No reconhecimento inicial, o custo do equipamento é de",
   c + ", e a diferença será apropriada como despesa financeira ao longo do prazo.",
   [d[0] + ", e os juros não são segregados, por estarem embutidos no preço.",
    d[1] + ", e a diferença será apropriada como receita financeira ao longo do prazo.",
    d[2] + ", e a diferença será apropriada como despesa financeira ao longo do prazo.",
    c + ", e a diferença será reconhecida de imediato como despesa do exercício de 2025."],
   f"Valor presente: 121.000 ÷ 1,10 = {c}. O custo do imobilizado é o equivalente ao preço à vista. Os {rs(121_000 - vp)} restantes são juros a transcorrer, apropriados por competência como despesa financeira.",
   "NBC TG 27 (R4), item 23; NBC TG 12; Lei nº 6.404/1976, art. 183, VIII")
sal, inss, irrf, pat, fgts = 100_000, 11_000, 8_000, 20_000, 8_000
desp, liq = sal + pat + fgts, sal - inss - irrf
CG("Folha de pagamentos", "média",
   f"A folha de um mês apresentou: salários brutos de {rs(sal)}; contribuição previdenciária descontada dos empregados de {rs(inss)}; imposto de renda retido na fonte de {rs(irrf)}; contribuição previdenciária patronal de {rs(pat)}; e FGTS de {rs(fgts)}. A despesa total da empresa e o valor líquido a pagar aos empregados são, respectivamente,",
   f"{rs(desp)} e {rs(liq)}.",
   [f"{rs(desp + inss + irrf)} e {rs(liq)}.", f"{rs(desp)} e {rs(liq - fgts)}.", f"{rs(sal)} e {rs(liq)}.", f"{rs(desp)} e {rs(sal - inss)}."],
   f"São encargos da empresa a contribuição patronal e o FGTS: 100.000 + 20.000 + 8.000 = {rs(desp)}. A contribuição do empregado e o IRRF são retenções que saem do salário bruto e não aumentam a despesa: 100.000 − 11.000 − 8.000 = {rs(liq)}.",
   "Folha de pagamentos – encargos e retenções; regime de competência")
rb, dev, dinc, trib, cmv, dcond, com = 500, 20, 10, 90, 210, 5, 15
lb = rb - dev - dinc - trib - cmv
c, d = nums(lb, [lb - dcond, lb - dcond - com, lb + dinc, rb - dev - dinc - trib, lb - com], lambda x: f"R$ {br(x)} mil")
CG("Demonstração do Resultado do Exercício", "média",
   f"Uma empresa apurou no ano, em milhares de reais: receita bruta de vendas, {rb}; devoluções de vendas, {dev}; descontos incondicionais concedidos, {dinc}; tributos sobre vendas, {trib}; custo das mercadorias vendidas, {cmv}; descontos financeiros concedidos por pagamento antecipado, {dcond}; comissões sobre vendas, {com}. O lucro bruto foi de",
   c, d, f"Receita líquida = 500 − 20 − 10 − 90 = 380. Lucro bruto = 380 − 210 = {c}. O desconto por pagamento antecipado é condicional (despesa financeira) e as comissões são despesa com vendas: ambos vêm depois do lucro bruto.",
   "Lei nº 6.404/1976, art. 187")
ll, depr, cli, estq, forn, ganho = 80, 20, 30, 10, 25, 15
fco = ll + depr - ganho - cli - estq + forn
c, d = nums(fco, [fco + 2 * ganho, fco + ganho, ll + depr, fco - 2 * forn, fco - 2 * depr], lambda x: f"R$ {br(x)} mil")
CG("Demonstração dos Fluxos de Caixa – método indireto", "difícil",
   f"No exercício, uma empresa apresentou, em milhares de reais: lucro líquido, {ll}; despesa de depreciação, {depr}; ganho na venda de imobilizado, {ganho}; aumento de clientes, {cli}; aumento de estoques, {estq}; aumento de fornecedores, {forn}. O caixa líquido gerado pelas atividades operacionais foi de",
   c, d, f"80 + 20 − 15 − 30 − 10 + 25 = {c}. Soma-se a depreciação, que não consome caixa. Subtrai-se o ganho na venda, porque o valor recebido vai para as atividades de investimento. Aumento de ativo operacional reduz o caixa e aumento de passivo operacional o eleva.",
   "NBC TG 03 (R3), itens 18 a 20")
rec, ins, dp, fin = 1000, 400, 50, 30
va = rec - ins - dp + fin
c, d = nums(va, [rec - ins, rec - ins - dp, rec - ins + fin, rec - dp + fin, rec - ins - dp - fin], lambda x: f"R$ {br(x)} mil")
CG("Demonstração do Valor Adicionado", "difícil",
   f"Uma empresa apresentou, em milhares de reais: receita de vendas, {rec}; insumos adquiridos de terceiros, {ins}; depreciação, {dp}; receitas financeiras, {fin}; salários, 220; tributos, 180; juros, 60. O valor adicionado total a distribuir foi de",
   c, d, f"Valor adicionado bruto: 1.000 − 400 = 600. Líquido: 600 − 50 = 550. Total a distribuir: 550 + 30 recebidos em transferência = {c}. Salários, tributos e juros mostram como a riqueza foi distribuída e não entram na sua formação; os 120 restantes são lucro.",
   "NBC TG 09, estrutura da DVA")
cap, ex, luc = 1_000_000, 190_000, 400_000
rl = min(.05 * luc, .2 * cap - ex)
c, d = nums(rl, [.05 * luc, .2 * luc, 0, .2 * cap, .1 * luc])
CG("Destinação do resultado – reserva legal", "difícil",
   f"Uma companhia tem capital social de {rs(cap)}, reserva legal de {rs(ex)} e nenhuma reserva de capital. No exercício, apurou lucro líquido de {rs(luc)}, sem prejuízos acumulados. O valor que ela deve destinar à reserva legal é de",
   c, d, f"A destinação é de 5% do lucro líquido, ou seja, R$ 20.000, mas a reserva não pode exceder 20% do capital social, que são R$ 200.000. Como o saldo é de R$ 190.000, só cabem mais {c}.",
   "Lei nº 6.404/1976, art. 193, caput e § 1º")
aj = 400 - 20 - 30
c, d = nums(aj / 2, [aj * .25, 400 * .25, 400 / 2, aj, (400 - 20) / 2], lambda x: f"R$ {br(x, 1 if x % 1 else 0)} mil")
CG("Destinação do resultado – dividendo obrigatório", "difícil",
   "O estatuto de uma companhia aberta é omisso quanto ao dividendo. No exercício, em milhares de reais, o lucro líquido foi de 400, com 20 destinados à reserva legal e 30 à reserva para contingências, sem reversões. Não houve nenhuma situação que autorizasse a retenção do dividendo. O dividendo obrigatório é de",
   c, d, f"Se o estatuto é omisso, o acionista tem direito a metade do lucro líquido ajustado pela reserva legal e pela reserva para contingências: (400 − 20 − 30) ÷ 2 = {c}. O percentual de 25% só vale como mínimo quando o estatuto omisso é alterado para tratar da matéria.",
   "Lei nº 6.404/1976, art. 202, I e § 2º")
CG("Fatos contábeis", "média",
   "Uma empresa pagou, com desconto, uma duplicata de R$ 10.000 a fornecedor, desembolsando R$ 9.500. Quanto à variação patrimonial, trata-se de fato",
   "misto aumentativo, pois houve permuta e aumento do patrimônio líquido.",
   ["permutativo, pois a redução do ativo foi compensada pela redução do passivo.",
    "modificativo aumentativo, pois a receita de desconto é o único efeito do pagamento.",
    "misto diminutivo, pois o ativo diminuiu com a saída de caixa.",
    "modificativo diminutivo, pois houve saída de recursos sem contrapartida."],
   "O passivo caiu R$ 10.000 e o ativo, R$ 9.500; a diferença de R$ 500 é receita financeira, que aumenta o patrimônio líquido. Há permuta (parte do ativo pelo passivo) e modificação: fato misto, ou composto, aumentativo.",
   "Fatos contábeis e variações patrimoniais")
mes = 36_000 / 24
CG("Despesas antecipadas", "difícil",
   "Em 01/09/2026, uma empresa pagou R$ 36.000 por apólice de seguro com vigência de 24 meses a partir dessa data. No balanço de 31/12/2026, o prêmio de seguro aparece da seguinte forma:",
   f"{rs(4*mes)} como despesa do exercício, {rs(12*mes)} no ativo circulante e {rs(8*mes)} no ativo não circulante.",
   [f"{rs(4*mes)} como despesa do exercício e {rs(20*mes)} no ativo circulante.",
    f"{rs(12*mes)} como despesa do exercício e {rs(12*mes)} no ativo não circulante.",
    f"{rs(36000)} como despesa do exercício, em razão do pagamento à vista.",
    f"{rs(4*mes)} como despesa do exercício, {rs(8*mes)} no ativo circulante e {rs(12*mes)} no ativo não circulante."],
   f"São {rs(mes)} por mês. De setembro a dezembro passaram 4 meses: {rs(4*mes)} de despesa. Dos 20 meses restantes, 12 vencem até 31/12/2027 e ficam no circulante ({rs(12*mes)}); os outros 8 vão para o não circulante ({rs(8*mes)}).",
   "Regime de competência; Lei nº 6.404/1976, art. 179, I e II")
CG("Demonstração do Resultado Abrangente", "média",
   "Assinale o item que deve ser apresentado como outros resultados abrangentes, sem transitar pelo resultado do período no momento em que é reconhecido.",
   "Ganho na conversão de demonstrações contábeis de operação no exterior.",
   ["Ganho na venda de equipamento do ativo imobilizado.",
    "Aumento de capital integralizado em dinheiro pelos sócios.",
    "Variação cambial de empréstimo em moeda estrangeira tomado pela empresa.",
    "Distribuição de dividendos aos acionistas."],
   "O ganho ou a perda na conversão de operação no exterior é reconhecido em outros resultados abrangentes. O ganho na venda de imobilizado e a variação cambial do empréstimo passam pelo resultado. Aporte de capital e dividendos são transações com sócios e não integram o resultado abrangente.",
   "NBC TG 26 (R5), item 7; NBC TG 02 (R3)")
usd, t0, t1 = 100_000, 5.0, 5.3
saldo = usd * 1.03 * t1
var = usd * (t1 - t0)
c, d = nums(saldo, [usd * t1, usd * t0 * 1.03, usd * t1 + usd * .12 * t1, usd * 1.03 * t0 + var - 0.5 * 1000], rs)
CG("Operações financeiras – variação cambial", "difícil",
   "Em 01/10/2026, uma empresa tomou empréstimo de US$ 100.000, com juros simples de 12% ao ano, a pagar no vencimento, em dois anos. A cotação do dólar era de R$ 5,00 na data da contratação e passou a R$ 5,30 em 31/12/2026. Considerando juros de 3 meses convertidos pela cotação de fechamento, o saldo da dívida em 31/12/2026 é de",
   c, d, f"Principal: 100.000 × 5,30 = 530.000, com variação cambial passiva de {rs(var)}. Juros: 100.000 × 12% × 3/12 = US$ 3.000, que a 5,30 são R$ 15.900. Total: {c}.",
   "NBC TG 02 (R3), itens 23 e 28; regime de competência")

DT = Materia("Direito Tributário e Previdenciário", ESP)
DT("Princípios constitucionais – anterioridade", "difícil",
   "Lei estadual publicada em 20 de novembro de 2026 aumentou a alíquota do imposto sobre transmissão causa mortis e doação (ITCMD) e silenciou sobre o início da vigência do aumento. A nova alíquota poderá ser aplicada a fatos geradores ocorridos",
   "depois de decorridos noventa dias da publicação, já no exercício de 2027.",
   ["desde 1º de janeiro de 2027, início do exercício seguinte ao da publicação.",
    "desde a data da publicação, porque o imposto tem função extrafiscal.",
    "a partir de 1º de janeiro de 2028, porque os noventa dias terminam depois do início do exercício de 2027.",
    "a partir de 45 dias da publicação, prazo geral de vigência das leis."],
   "O ITCMD se sujeita às duas anterioridades: anual (art. 150, III, b) e nonagesimal (art. 150, III, c). Aplicam-se em conjunto, e prevalece a que terminar por último. Os noventa dias terminam em fevereiro de 2027. Não é preciso esperar outro exercício, porque a lei foi publicada em 2026.",
   "CF, art. 150, III, b e c")
DT("Imunidades tributárias", "média",
   "Instituição de assistência social sem fins lucrativos, que atende aos requisitos da lei, alugou a uma farmácia um imóvel de sua propriedade e aplica os aluguéis em suas atividades essenciais. Quanto ao IPTU, o imóvel",
   "permanece imune, porque os aluguéis são aplicados nas atividades essenciais.",
   ["deixa de ser imune, porque a imunidade exige o uso direto do imóvel pela entidade.",
    "deixa de ser imune, porque a locação a empresa configura exploração de atividade econômica.",
    "permanece imune, qualquer que seja a destinação dada aos aluguéis.",
    "permanece imune, desde que haja lei municipal que conceda isenção."],
   "É o teor da Súmula Vinculante 52: ainda quando alugado a terceiros, permanece imune ao IPTU o imóvel das entidades do art. 150, VI, c, desde que o valor dos aluguéis seja aplicado nas atividades para as quais foram constituídas. A destinação importa, e a imunidade decorre da Constituição, não de lei municipal.",
   "CF, art. 150, VI, c, e § 4º; STF, Súmula Vinculante 52")
DT("Responsabilidade dos sucessores", "difícil",
   "A empresa Alfa vendeu seu estabelecimento comercial à empresa Beta, que continuou a exploração do mesmo ramo, sob outra razão social. Três meses depois da venda, Alfa iniciou nova atividade em outro ramo de comércio. A venda não ocorreu em falência nem em recuperação judicial. Pelos tributos relativos ao estabelecimento, devidos até a data da venda, Beta responde",
   "subsidiariamente com Alfa, porque esta iniciou nova atividade em menos de seis meses.",
   ["integralmente, porque Alfa deixou de explorar o ramo de comércio do estabelecimento vendido.",
    "solidariamente com Alfa, porque ambas têm interesse comum na situação que constitui o fato gerador.",
    "apenas pelas multas de mora, porque os tributos são de responsabilidade pessoal de quem praticou o fato gerador.",
    "em nenhuma hipótese, porque adotou outra razão social."],
   "Pelo art. 133 do CTN, o adquirente que continua a exploração, sob a mesma ou outra razão social, responde integralmente se o alienante cessar a atividade. Responde subsidiariamente se o alienante prosseguir ou iniciar, dentro de seis meses da alienação, nova atividade no mesmo ou em outro ramo.",
   "CTN, art. 133, I e II, e § 1º")
DT("Responsabilidade de terceiros", "difícil",
   "Uma sociedade limitada deixou de recolher tributo regularmente declarado. Dois anos depois, oficial de justiça certificou que ela não funcionava mais no domicílio fiscal, sem comunicação aos órgãos competentes. Segundo a jurisprudência sumulada do Superior Tribunal de Justiça, o redirecionamento da execução fiscal ao sócio-gerente",
   "é legítimo em razão da presunção de dissolução irregular, e não pelo simples inadimplemento do tributo.",
   ["é legítimo pelo simples inadimplemento do tributo, que constitui infração à lei.",
    "é ilegítimo, porque a presunção de dissolução irregular exige condenação penal do sócio.",
    "é legítimo em relação a qualquer sócio, mesmo sem poderes de gestão, em razão da presunção de dissolução irregular.",
    "é ilegítimo, porque a sociedade limitada tem personalidade distinta da de seus sócios em qualquer circunstância."],
   "Súmula 430: o inadimplemento da obrigação tributária pela sociedade não gera, por si só, a responsabilidade solidária do sócio-gerente. Súmula 435: presume-se dissolvida irregularmente a empresa que deixa de funcionar no seu domicílio fiscal sem comunicação, o que legitima o redirecionamento ao sócio-gerente.",
   "CTN, art. 135, III; STJ, Súmulas 430 e 435")
DT("Lançamento e decadência", "difícil",
   "Uma empresa não declarou nem recolheu tributo sujeito a lançamento por homologação, relativo a fato gerador ocorrido em março de 2020. Não houve qualquer medida preparatória do lançamento. A autoridade fiscal notificou a empresa do lançamento de ofício em novembro de 2025. O crédito foi constituído",
   "dentro do prazo, porque os cinco anos são contados do primeiro dia do exercício de 2021.",
   ["fora do prazo, porque os cinco anos são contados da ocorrência do fato gerador.",
    "dentro do prazo, porque aos cinco anos da homologação tácita somam-se mais cinco para o lançamento de ofício.",
    "fora do prazo, porque, sem pagamento, os cinco anos são contados do vencimento do tributo.",
    "dentro do prazo, porque o prazo só começa quando a autoridade toma ciência da omissão."],
   "Sem pagamento e sem declaração, aplica-se o art. 173, I (Súmula 555 do STJ): o prazo começa em 01/01/2021 e termina em 31/12/2025. Se tivesse havido pagamento parcial, sem dolo, fraude ou simulação, valeria o art. 150, § 4º, contado do fato gerador, e o prazo teria acabado em março de 2025, regra que a LC nº 236/2026 deixou expressa no § 6º do art. 150. A tese dos \"cinco mais cinco\" está superada.",
   "CTN, arts. 150, § 4º, e 173, I; STJ, Súmula 555")
DT("Constituição do crédito e prescrição", "difícil",
   "Contribuinte entregou, em 20 de maio de 2022, declaração reconhecendo débito vencido em 25 de abril do mesmo ano, e não o pagou. Conforme a legislação e a jurisprudência do Superior Tribunal de Justiça,",
   "o crédito foi constituído pela entrega da declaração, a prescrição começou em 20 de maio de 2022 e pode ser interrompida pelo protesto extrajudicial.",
   ["o crédito depende de lançamento de ofício, e corre prazo de decadência desde a entrega da declaração.",
    "o crédito foi constituído pela entrega da declaração, a prescrição começou em 25 de abril de 2022 e só se interrompe pela citação do devedor.",
    "o crédito foi constituído pela inscrição em dívida ativa, que também é o termo inicial da prescrição.",
    "o crédito foi constituído pela entrega da declaração, a prescrição começou em 20 de maio de 2022 e não se interrompe por ato extrajudicial."],
   "Súmula 436 do STJ: a entrega de declaração que reconhece débito constitui o crédito, dispensada outra providência do Fisco. A prescrição corre do vencimento ou da entrega da declaração, o que for posterior. A LC nº 208/2024 incluiu o protesto extrajudicial entre as causas de interrupção do art. 174 do CTN, ao lado do despacho que ordena a citação, e a LC nº 236/2026 acrescentou outras, como a instituição da arbitragem tributária.",
   "CTN, art. 174, parágrafo único, I e II (LC nº 208/2024); STJ, Súmula 436")
DT("Suspensão, extinção e exclusão do crédito", "média",
   """Considere os seguintes institutos:

I. Depósito do montante integral.
II. Dação em pagamento em bens imóveis, na forma e nas condições da lei.
III. Anistia.

Em relação ao crédito tributário, eles são, respectivamente, causas de""",
   "suspensão da exigibilidade, extinção e exclusão.",
   ["extinção, extinção e exclusão.",
    "suspensão da exigibilidade, extinção e extinção.",
    "suspensão da exigibilidade, exclusão e extinção.",
    "exclusão, suspensão da exigibilidade e extinção."],
   "Depósito do montante integral suspende a exigibilidade (art. 151, II); o que extingue é a sua conversão em renda (art. 156, VI). Dação em pagamento em bens imóveis extingue (art. 156, XI). Anistia, assim como a isenção, exclui o crédito (art. 175). A remissão, que perdoa o crédito, é que o extingue.",
   "CTN, arts. 151, II, 156, VI e XI, e 175, II")
DT("Responsabilidade por infrações – denúncia espontânea", "difícil",
   "Uma empresa declarou corretamente um tributo sujeito a lançamento por homologação e o pagou por inteiro, com juros, vinte dias depois do vencimento, antes de qualquer procedimento fiscal. Pretende afastar a multa de mora com fundamento na denúncia espontânea. Conforme a jurisprudência sumulada do Superior Tribunal de Justiça, a pretensão",
   "não procede, porque o benefício não alcança tributo já declarado e pago em atraso.",
   ["procede, porque o pagamento integral antes de procedimento fiscal exclui a responsabilidade pela infração.",
    "procede, porque a denúncia espontânea exclui a multa de mora, mas não a multa de ofício.",
    "não procede, porque a denúncia espontânea exige também o pagamento da multa de mora.",
    "não procede, porque a denúncia espontânea só alcança o descumprimento de obrigação acessória."],
   "Súmula 360 do STJ: a denúncia espontânea não se aplica aos tributos sujeitos a lançamento por homologação regularmente declarados, mas pagos a destempo. A declaração já constituiu o crédito, e nada há a denunciar. Atenção à mudança recente: a LC nº 236/2026 passou a dizer no próprio art. 138 que a denúncia espontânea exclui a responsabilidade \"inclusive em relação à multa de mora\". Isso vale quando ela é cabível, isto é, para débito ainda não declarado e pago com juros antes de procedimento fiscal.",
   "CTN, art. 138 (redação da LC nº 236/2026); STJ, Súmula 360")
DT("Compensação e pagamento indevido", "difícil",
   "Contribuinte ajuizou ação para reconhecer que recolheu tributo indevidamente e, antes do trânsito em julgado da sentença favorável, quer compensar o valor com débitos próprios. De acordo com o Código Tributário Nacional, a compensação nessa situação é",
   "vedada, porque depende do trânsito em julgado da decisão judicial que reconheceu o indébito.",
   ["permitida, desde que a sentença tenha sido confirmada em segunda instância.",
    "permitida, desde que o contribuinte ofereça garantia no valor do débito compensado.",
    "vedada, porque o indébito reconhecido em juízo só pode ser recebido por precatório.",
    "permitida, porque o Código exige trânsito em julgado apenas para a restituição em dinheiro."],
   "O art. 170-A do CTN veda a compensação mediante o aproveitamento de tributo objeto de contestação judicial antes do trânsito em julgado da decisão. Após o trânsito, o contribuinte pode escolher entre precatório e compensação (Súmula 461 do STJ).",
   "CTN, art. 170-A; STJ, Súmula 461")
DT("Sigilo fiscal", "difícil",
   "Conforme o Código Tributário Nacional, NÃO é vedada a divulgação, pela Fazenda Pública, de informações relativas a",
   "inscrições na Dívida Ativa da Fazenda Pública.",
   ["rendimentos informados pelo contribuinte em declaração de ajuste anual.",
    "situação econômica de terceiros, obtida em diligência no estabelecimento do contribuinte.",
    "natureza e estado dos negócios do sujeito passivo, conhecidos durante a fiscalização.",
    "movimentação bancária do contribuinte recebida das instituições financeiras."],
   "O caput do art. 198 protege a situação econômica ou financeira do sujeito passivo ou de terceiros e a natureza e o estado de seus negócios. O § 3º ressalva as representações fiscais para fins penais, as inscrições em dívida ativa, o parcelamento ou a moratória e os incentivos, renúncias, benefícios ou imunidades de pessoas jurídicas.",
   "CTN, art. 198, caput e § 3º")


def prazo_util(ciencia, n):
    d, k = ciencia, 0
    while k < n:
        d += timedelta(1)
        susp = (d.month == 12 and d.day >= 20) or (d.month == 1 and d.day <= 20)
        if d.weekday() < 5 and not susp:
            k += 1
    return d


def corridos(x):
    return x + timedelta(30)


ci = date(2026, 11, 30)
fim = prazo_util(ci, 20)
sem = ci
k = 0
while k < 20:
    sem += timedelta(1)
    k += sem.weekday() < 5
fd = lambda x: x.strftime("%d/%m/%Y") + "."
assert fim == date(2027, 1, 28) and sem == date(2026, 12, 28), (fim, sem)
DT("Processo administrativo fiscal – prazo de impugnação", "difícil",
   "Contribuinte foi intimado de auto de infração relativo a tributo federal em 30/11/2026, segunda-feira. Considere como não úteis apenas os sábados e os domingos e despreze eventual ausência de expediente. Conforme o Decreto nº 70.235/1972, com a redação atual, o último dia para apresentar a impugnação é",
   fd(fim), [fd(sem), fd(corridos(ci)), fd(prazo_util(ci, 30)), fd(date(2027, 1, 20))],
   "A LC nº 227/2026 mudou o prazo de 30 dias corridos para 20 dias úteis (art. 15), hoje previsto também no art. 208-D do CTN, e suspendeu os prazos processuais de 20 de dezembro a 20 de janeiro, inclusive (art. 5º-A). Contam-se 14 dias úteis de 1º a 18/12. Retomada a contagem em 21/01/2027, os 6 dias restantes terminam em 28/01/2027. A resposta 28/12/2026 esquece a suspensão e 30/12/2026 usa a regra antiga.",
   "Decreto nº 70.235/1972, arts. 5º, 5º-A e 15 (LC nº 227/2026); CTN, art. 208-D (LC nº 236/2026)")
DT("Código de Defesa do Contribuinte – devedor contumaz", "difícil",
   "Segundo a Lei Complementar nº 225/2026, no âmbito federal, a qualificação de um sujeito passivo como devedor contumaz pressupõe inadimplência substancial, reiterada e injustificada. A inadimplência é substancial quando há créditos tributários em situação irregular",
   "de valor igual ou superior a R$ 15 milhões e equivalentes a mais de 100% do patrimônio conhecido do devedor.",
   ["de valor igual ou superior a R$ 15 milhões, qualquer que seja o patrimônio conhecido do devedor.",
    "de valor superior a 30% do patrimônio conhecido do devedor, qualquer que seja o montante.",
    "de valor igual ou superior a R$ 15 milhões ou equivalentes a mais de 100% do patrimônio conhecido do devedor, alternativamente.",
    "de qualquer valor, desde que mantidos por doze meses consecutivos e inscritos em dívida ativa."],
   "Os dois critérios são cumulativos: valor igual ou superior a R$ 15 milhões e superior a 100% do patrimônio conhecido (art. 11, § 2º, I). A reiteração exige irregularidade em pelo menos quatro períodos de apuração consecutivos ou seis alternados, em doze meses. O contribuinte é notificado e tem 30 dias para regularizar, demonstrar patrimônio ou se defender (art. 12).",
   "Lei Complementar nº 225/2026, arts. 11 e 12")
DT("Segurados obrigatórios do RGPS", "média",
   "Marina ocupa exclusivamente cargo em comissão, declarado em lei de livre nomeação e exoneração, em autarquia federal. Para a previdência social, ela é segurada",
   "obrigatória do Regime Geral, na categoria de empregada.",
   ["obrigatória do regime próprio dos servidores da União.",
    "obrigatória do Regime Geral, na categoria de contribuinte individual.",
    "facultativa do Regime Geral, enquanto durar a investidura.",
    "obrigatória do Regime Geral, na categoria de trabalhadora avulsa."],
   "O art. 40, § 13, da CF vincula ao RGPS o agente público ocupante, exclusivamente, de cargo em comissão. A Lei nº 8.212/1991 (art. 12, I, g) o enquadra como empregado. O regime próprio é reservado aos servidores titulares de cargo efetivo.",
   "CF, art. 40, § 13; Lei nº 8.212/1991, art. 12, I, g")
DT("Salário de contribuição", "difícil",
   "Assinale a parcela que NÃO integra o salário de contribuição do segurado empregado.",
   "Prêmio pago por desempenho superior ao ordinariamente esperado.",
   ["Horas extras prestadas com habitualidade, acrescidas do respectivo adicional.",
    "Gratificação natalina, exceto para o cálculo do valor de benefício.",
    "Adicional noturno pago em caráter não eventual.",
    "Comissões sobre vendas pagas mensalmente ao empregado."],
   "Prêmios e abonos foram excluídos pelo art. 28, § 9º, z, da Lei nº 8.212/1991, incluído pela Lei nº 13.467/2017. O conceito de prêmio está no art. 457, § 4º, da CLT. Horas extras, adicional noturno e comissões são remuneração, e a gratificação natalina integra o salário de contribuição, embora não entre no cálculo do benefício (art. 28, § 7º).",
   "Lei nº 8.212/1991, art. 28, I e §§ 7º e 9º, z; CLT, art. 457, § 4º")
DT("Qualidade de segurado – período de graça", "difícil",
   "Paulo foi empregado por 14 anos, sem interrupção que acarretasse perda da qualidade de segurado, até ser demitido sem justa causa. Comprovou a situação de desemprego pelo registro no órgão próprio e não voltou a contribuir. O período em que mantém a qualidade de segurado, independentemente de contribuições, é de até",
   "36 meses.", ["12 meses.", "18 meses.", "24 meses.", "48 meses."],
   "A regra é de 12 meses após a cessação das contribuições (art. 15, II). Há acréscimo de 12 meses para quem já pagou mais de 120 contribuições mensais sem perda da qualidade (§ 1º) e de outros 12 para o desempregado que comprove a situação (§ 2º): 12 + 12 + 12 = 36. Paulo tem 168 contribuições.",
   "Lei nº 8.213/1991, art. 15, II e §§ 1º e 2º")
DT("Período de carência", "média",
   "Lucas começou a trabalhar como empregado e, no segundo mês de contribuição, sofreu acidente doméstico, em um domingo, que o incapacitou temporariamente por noventa dias. Quanto ao auxílio por incapacidade temporária, Lucas",
   "tem direito ao benefício, porque o acidente de qualquer natureza dispensa a carência.",
   ["não tem direito ao benefício, porque não completou a carência de doze contribuições mensais.",
    "não tem direito ao benefício, porque a dispensa de carência se restringe ao acidente de trabalho.",
    "tem direito ao benefício somente depois de completar seis contribuições mensais.",
    "tem direito ao benefício, porque a carência nunca é exigida para benefícios por incapacidade."],
   "A carência do auxílio por incapacidade temporária é de 12 contribuições (art. 25, I), mas é dispensada em caso de acidente de qualquer natureza ou causa, de doença profissional ou do trabalho e de doenças especificadas em lista (art. 26, II). O acidente não precisa ter relação com o trabalho.",
   "Lei nº 8.213/1991, arts. 25, I, e 26, II")
DT("Decadência das contribuições previdenciárias", "média",
   "Os arts. 45 e 46 da Lei nº 8.212/1991 previam prazo de dez anos para constituir e cobrar créditos da seguridade social. Sobre esses prazos, é correto afirmar que",
   "são inconstitucionais, porque a matéria é reservada a lei complementar, e valem os prazos do CTN.",
   ["são constitucionais, porque a seguridade social tem regime de custeio próprio.",
    "são inconstitucionais apenas quanto à decadência, e permanece válido o prazo de dez anos para a cobrança.",
    "são constitucionais, porque as contribuições previdenciárias não têm natureza tributária.",
    "são inconstitucionais, porque a Constituição fixa diretamente o prazo de cinco anos para as contribuições."],
   "Súmula Vinculante 8: são inconstitucionais os arts. 45 e 46 da Lei nº 8.212/1991. As contribuições são tributos, e o art. 146, III, b, da CF reserva a lei complementar as normas gerais sobre prescrição e decadência. Aplicam-se os arts. 173 e 174 do CTN. O prazo está no Código, não na Constituição.",
   "CF, art. 146, III, b; STF, Súmula Vinculante 8")
DT("Cessão de mão de obra – retenção", "difícil",
   "Uma empresa contratou serviços de vigilância, executados mediante cessão de mão de obra. A contratada não está sujeita a nenhum regime especial de contribuição. Em relação à contribuição previdenciária, a empresa contratante deve",
   "reter 11% do valor bruto da nota fiscal ou fatura e recolher a importância em nome da empresa cedente da mão de obra.",
   ["reter 20% do valor bruto da nota fiscal ou fatura e recolher a importância em nome próprio.",
    "reter 11% da remuneração dos trabalhadores cedidos e recolher a importância em nome de cada um deles.",
    "fiscalizar o recolhimento pela contratada, sem reter valores, com responsabilidade solidária em caso de inadimplência.",
    "recolher a contribuição patronal sobre os salários dos trabalhadores cedidos, que passam a ser seus empregados para fins previdenciários."],
   "O art. 31 da Lei nº 8.212/1991, na redação da Lei nº 11.933/2009, manda o contratante reter 11% do valor bruto da nota fiscal ou fatura e recolher em nome da cedente, que pode compensar o valor. Desde a Lei nº 9.711/1998, essa retenção substituiu a antiga solidariedade nos serviços por cessão de mão de obra.",
   "Lei nº 8.212/1991, art. 31")
DT("Financiamento da seguridade social – anterioridade", "difícil",
   """Duas leis federais foram publicadas em 10 de agosto de 2026. A primeira aumentou a alíquota de uma contribuição para a seguridade social. A segunda antecipou o prazo de recolhimento da mesma contribuição. Quanto ao momento a partir do qual podem ser exigidas,""",
   "a primeira observa noventa dias da publicação e a segunda não se sujeita a prazo.",
   ["ambas observam noventa dias da publicação, ainda em 2026.",
    "a primeira só pode ser exigida em 2027 e a segunda observa noventa dias da publicação.",
    "ambas só podem ser exigidas a partir de 1º de janeiro de 2027.",
    "a primeira pode ser exigida de imediato e a segunda observa noventa dias da publicação."],
   "As contribuições para a seguridade social seguem só a anterioridade nonagesimal (art. 195, § 6º, da CF) e podem ser exigidas no mesmo exercício. A mudança do prazo de recolhimento não institui nem modifica a contribuição, e a Súmula Vinculante 50 afasta a anterioridade nesse caso.",
   "CF, art. 195, § 6º; STF, Súmula Vinculante 50")
DT("Dependentes", "média",
   "Um segurado do Regime Geral faleceu e deixou companheira, um filho de 12 anos e a mãe, que comprovadamente dependia dele economicamente. De acordo com a Lei nº 8.213/1991, têm direito à pensão por morte",
   "a companheira e o filho, porque dependentes da primeira classe excluem a mãe.",
   ["a companheira, o filho e a mãe, em partes iguais, porque a dependência econômica da mãe foi comprovada.",
    "apenas o filho, porque o descendente menor tem preferência sobre os demais dependentes.",
    "a companheira e o filho, desde que ambos comprovem dependência econômica.",
    "a companheira, com exclusão do filho, que só a sucede quando cessar a cota dela."],
   "Companheira e filho menor de 21 anos são da primeira classe (art. 16, I) e têm dependência econômica presumida (§ 4º). Os pais são da segunda classe e precisam comprová-la, mas a existência de dependente de uma classe exclui os das seguintes (§ 1º). Na mesma classe, concorrem em igualdade (art. 77).",
   "Lei nº 8.213/1991, arts. 16, I e §§ 1º e 4º, e 77")

LT = Materia("Legislação Tributária", ESP)
red = 978.62 - 0.133145 * 6000
c, d = nums(red, [312.89, 0, 978.62 - 0.133145 * 5000, 0.133145 * 6000, 6000 * .03], lambda x: rs(x, 2))
LT("IRPF – redução mensal do imposto", "difícil",
   "Desde janeiro de 2026, o imposto mensal sobre a renda das pessoas físicas sofre redução. Para rendimentos tributáveis de R$ 5.000,01 a R$ 7.350,00, a redução equivale a R$ 978,62 menos o produto de 0,133145 pelos rendimentos tributáveis sujeitos à incidência mensal. Um empregado recebeu R$ 6.000,00 de rendimentos tributáveis no mês, e o imposto calculado pela tabela é superior à redução. O valor da redução é de",
   c, d, f"978,62 − 0,133145 × 6.000 = 978,62 − 798,87 = {c}. O valor de R$ 312,89 é o teto da redução para quem recebe até R$ 5.000,00, faixa em que o imposto é zerado. Acima de R$ 7.350,00 não há redução.",
   "Lei nº 9.250/1995, art. 3º-A (incluído pela Lei nº 15.270/2025)")
LT("IRPF – lucros e dividendos", "difícil",
   "Em agosto de 2026, uma pessoa jurídica pagou R$ 80.000,00 de lucros, apurados em 2026, a um único sócio, pessoa física residente no Brasil. Não houve outros pagamentos no mês. A retenção do imposto sobre a renda na fonte é de",
   "R$ 8.000,00, porque a alíquota de 10% incide sobre o total pago quando este ultrapassa R$ 50.000,00 no mês.",
   ["R$ 3.000,00, porque a alíquota de 10% incide apenas sobre o que exceder R$ 50.000,00 no mês.",
    "zero, porque lucros e dividendos pagos a residentes no País são isentos.",
    "R$ 12.000,00, porque a alíquota aplicável aos lucros distribuídos é de 15%.",
    "zero, porque a tributação só ocorre na declaração anual, se os rendimentos ultrapassarem R$ 600.000,00."],
   "A Lei nº 15.270/2025 sujeita à retenção de 10% o total de lucros e dividendos pagos no mês por uma mesma pessoa jurídica a uma mesma pessoa física residente, quando superior a R$ 50.000,00. A base é o total, sem deduções, e não o excedente. Lucros de resultados até 2025, aprovados até 31/12/2025 e pagos nos termos da aprovação, ficam fora.",
   "Lei nº 9.250/1995, art. 6º-A (incluído pela Lei nº 15.270/2025)")
al = 900_000 / 60_000 - 10
LT("IRPF – tributação mínima de altas rendas", "difícil",
   "Na tributação mínima anual das pessoas físicas, para rendimentos superiores a R$ 600.000,00 e inferiores a R$ 1.200.000,00, a alíquota percentual cresce linearmente de zero a 10%. Para um contribuinte com rendimentos de R$ 900.000,00 na base dessa tributação, a alíquota é de",
   f"{br(al)}%, e do valor apurado se deduz, entre outros, o imposto devido na declaração de ajuste.",
   ["10%, e do valor apurado se deduz, entre outros, o imposto devido na declaração de ajuste.",
    f"{br(al)}%, e o valor apurado se soma ao imposto devido na declaração de ajuste, sem deduções.",
    "7,5%, e do valor apurado se deduz, entre outros, o imposto devido na declaração de ajuste.",
    "3%, e o valor apurado se soma ao imposto devido na declaração de ajuste, sem deduções."],
   f"A alíquota é (rendimentos ÷ 60.000) − 10 = 900.000 ÷ 60.000 − 10 = {br(al)}%. Trata-se de um mínimo: deduzem-se o imposto devido na declaração, o retido na fonte sobre rendimentos incluídos na base e a antecipação sobre dividendos, entre outros. Só há pagamento se sobrar diferença.",
   "Lei nº 9.250/1995, art. 16-A (incluído pela Lei nº 15.270/2025)")
LT("IRPF – recolhimento mensal obrigatório", "média",
   "Uma médica autônoma, residente no Brasil, recebeu em um mês: R$ 9.000,00 de pacientes pessoas físicas; R$ 7.000,00 de um hospital, pessoa jurídica; e R$ 4.000,00 de aluguel pago por pessoa física. Sujeitam-se ao recolhimento mensal obrigatório (carnê-leão) os rendimentos de",
   "R$ 13.000,00, pagos por pessoas físicas.",
   ["R$ 20.000,00, pois todos são rendimentos do trabalho e do capital.",
    "R$ 9.000,00, pois o carnê-leão alcança apenas o trabalho não assalariado.",
    "R$ 16.000,00, pois o aluguel tem tributação exclusiva.",
    "R$ 7.000,00, pois são pagos por pessoa jurídica."],
   "O carnê-leão alcança rendimentos recebidos de outras pessoas físicas, ou de fontes no exterior, sem retenção no Brasil: honorários (9.000) e aluguel (4.000). O que o hospital pagou sofre retenção na fonte pela pessoa jurídica.",
   "Lei nº 7.713/1988, art. 8º; Decreto nº 9.580/2018 (RIR), art. 118")
LT("IRPJ – obrigatoriedade do lucro real", "média",
   "Está obrigada à apuração do IRPJ pelo lucro real a pessoa jurídica que",
   "teve rendimentos ou ganhos de capital oriundos do exterior, qualquer que seja a receita.",
   ["teve, no ano-calendário anterior, receita bruta de R$ 60 milhões, sem outra condição especial.",
    "presta serviços de natureza intelectual, com receita bruta de R$ 10 milhões.",
    "apurou prejuízo contábil no trimestre anterior, qualquer que seja a atividade.",
    "tem sócio pessoa jurídica domiciliado no País, qualquer que seja a receita bruta anual."],
   "O art. 14 da Lei nº 9.718/1998 obriga ao lucro real, entre outras, a empresa com receita total superior a R$ 78 milhões no ano anterior, as instituições financeiras, as que tiverem lucros, rendimentos ou ganhos de capital do exterior, as que usufruam de benefícios de isenção ou redução do imposto e as de factoring. As demais situações não obrigam.",
   "Lei nº 9.718/1998, art. 14, I a III")
bpres = .08 * 600_000 + .32 * 300_000 + 20_000
irpj = .15 * bpres + .10 * (bpres - 60_000)
c, d = nums(irpj, [.15 * bpres, .25 * bpres, .15 * bpres + .1 * (bpres - 20_000), .15 * (bpres - 20_000) + .1 * (bpres - 80_000), .15 * (.08 * 900_000 + 20_000) + .1 * (.08 * 900_000 - 40_000)])
LT("IRPJ – lucro presumido", "difícil",
   "Uma empresa tributada pelo lucro presumido, com receita bruta anual inferior a R$ 5 milhões, teve no trimestre: R$ 600.000 de receita com revenda de mercadorias, R$ 300.000 de receita com prestação de serviços em geral e R$ 20.000 de ganho de capital. Os percentuais de presunção são de 8% e 32%, respectivamente. O IRPJ devido no trimestre, com o adicional, é de",
   c, d, f"Base: 8% × 600.000 + 32% × 300.000 + 20.000 = 48.000 + 96.000 + 20.000 = {rs(bpres)}. O ganho de capital entra integralmente, sem percentual de presunção. Imposto: 15% × 164.000 = 24.600. Adicional: 10% × (164.000 − 60.000) = 10.400. Total: {c}. O limite do adicional é de R$ 20.000 por mês, ou seja, R$ 60.000 no trimestre.",
   "Lei nº 9.249/1995, arts. 3º, § 1º, e 15; Lei nº 9.430/1996, art. 25")
LT("IRPJ – lucro arbitrado", "média",
   "Durante a fiscalização, verificou-se que uma empresa optante pelo lucro presumido, intimada mais de uma vez, não apresentou os livros comerciais e fiscais nem o livro Caixa. A autoridade fiscal deve",
   "arbitrar o lucro, método de apuração da base de cálculo que não tem caráter de penalidade.",
   ["arbitrar o lucro, como penalidade pela omissão, sem aplicar multa de ofício.",
    "apurar o imposto pelo lucro real, com base nos extratos bancários.",
    "manter o lucro presumido e aplicar apenas multa por descumprimento de obrigação acessória.",
    "excluir a empresa do lucro presumido e enquadrá-la no Simples Nacional."],
   "A falta de apresentação da escrituração exigida, ou do livro Caixa no lucro presumido, é hipótese de arbitramento. O arbitramento é uma forma de determinar a base de cálculo quando não há elementos confiáveis; não é sanção e, por isso, não afasta a multa de ofício.",
   "Lei nº 8.981/1995, art. 47, III; Decreto nº 9.580/2018 (RIR), art. 603")
csll = .09 * (1_000_000 - min(500_000, 300_000))
c, d = nums(csll, [.09 * 500_000, .09 * 1_000_000, .15 * 700_000, .09 * (1_000_000 - 150_000), .09 * 300_000])
LT("CSLL – compensação da base negativa", "difícil",
   "Uma empresa comercial, tributada pelo lucro real, apurou no período resultado ajustado de R$ 1.000.000, antes da compensação de base de cálculo negativa da CSLL. O saldo de bases negativas de períodos anteriores é de R$ 500.000. A alíquota aplicável é de 9%. O menor valor de CSLL devido no período é de",
   c, d, f"A compensação está limitada a 30% do resultado ajustado: 30% × 1.000.000 = 300.000, embora o saldo seja maior. Base: 700.000. CSLL: 9% × 700.000 = {c}. O saldo de R$ 200.000 pode ser usado depois, sem prazo. Compensar os R$ 500.000 inteiros é o erro comum.",
   "Lei nº 9.065/1995, art. 16; Lei nº 7.689/1988, art. 3º")
pc = .0925 * (1_000_000 - 600_000)
c, d = nums(pc, [.0365 * 1_000_000, .0925 * 1_000_000, .0365 * 400_000, .0925 * 600_000, .076 * 400_000])
LT("PIS/Pasep e COFINS – regime não cumulativo", "média",
   "Em um mês de 2026, uma empresa sujeita ao regime não cumulativo teve receita de R$ 1.000.000 com venda de mercadorias e comprou, de pessoas jurídicas contribuintes no País, R$ 600.000 em mercadorias para revenda, valores já sem ICMS. As alíquotas são de 1,65% para o PIS/Pasep e de 7,6% para a COFINS, e não há outros créditos. O total das duas contribuições a pagar é de",
   c, d, f"Débitos: 9,25% × 1.000.000 = 92.500. Créditos: 9,25% × 600.000 = 55.500. A pagar: {c}. A alíquota de 3,65% é a do regime cumulativo, que não admite créditos.",
   "Leis nº 10.637/2002 e nº 10.833/2003, arts. 1º a 3º")
LT("PIS/Pasep e COFINS – base de cálculo", "difícil",
   "Quanto ao ICMS na apuração do PIS/Pasep e da COFINS no regime não cumulativo, relativa a fatos geradores de 2026, é correto afirmar que o ICMS",
   "destacado na nota fiscal é excluído da base de cálculo dos débitos, e o ICMS incidente na aquisição não gera crédito dessas contribuições.",
   ["efetivamente recolhido ao Estado é excluído da base de cálculo dos débitos, e o ICMS incidente na aquisição gera crédito dessas contribuições.",
    "destacado na nota fiscal é excluído da base de cálculo dos débitos, e o ICMS incidente na aquisição gera crédito dessas contribuições.",
    "integra a base de cálculo dos débitos, porque compõe o preço da mercadoria e, portanto, o faturamento.",
    "destacado na nota fiscal é excluído da base de cálculo dos débitos somente para quem ajuizou ação até o julgamento do tema pelo Supremo Tribunal Federal."],
   "No Tema 69, o STF decidiu que o ICMS não compõe a base das contribuições e esclareceu, nos embargos, que é o ICMS destacado. A Lei nº 14.592/2023 positivou a exclusão e também retirou do crédito o ICMS incidente na aquisição. A data da ação só importa para a modulação do passado.",
   "Leis nº 10.637/2002 e nº 10.833/2003, arts. 1º, § 3º, e 3º, § 2º (Lei nº 14.592/2023); STF, Tema 69")
LT("IPI – fato gerador e equiparação", "difícil",
   "Uma empresa importou produtos industrializados prontos, pagou o IPI no desembaraço aduaneiro e os revendeu no mercado interno sem qualquer modificação. De acordo com a jurisprudência do Superior Tribunal de Justiça e do Supremo Tribunal Federal, na revenda",
   "incide IPI, com direito a crédito do imposto pago no desembaraço.",
   ["não incide IPI, porque a ausência de industrialização no País afasta o fato gerador.",
    "não incide IPI, porque a nova cobrança configuraria bitributação.",
    "incide IPI, vedado o crédito do imposto pago no desembaraço aduaneiro.",
    "incide IPI somente se o importador também for fabricante de produto similar."],
   "O STJ (Tema 912) e o STF (Tema 906) reconheceram a incidência na saída do estabelecimento importador, equiparado a industrial pelo art. 4º, I, da Lei nº 4.502/1964. São fatos geradores distintos: o desembaraço e a saída. A não cumulatividade assegura o crédito do que foi pago no desembaraço.",
   "CTN, arts. 46, 49 e 51; STJ, Tema 912; STF, Tema 906")
LT("IOF – operações de mútuo", "média",
   "Uma indústria emprestou dinheiro a uma empresa coligada, com prazo de seis meses, sem a participação de instituição financeira. Quanto ao IOF, a operação",
   "sujeita-se ao imposto, e a mutuante é responsável pela cobrança e pelo recolhimento.",
   ["não se sujeita ao imposto, que incide apenas sobre operações realizadas por instituições financeiras.",
    "não se sujeita ao imposto, porque as empresas pertencem ao mesmo grupo econômico.",
    "sujeita-se ao imposto somente se houver cobrança de juros acima da taxa de mercado.",
    "sujeita-se ao imposto, e a mutuária é responsável pela cobrança e pelo recolhimento."],
   "O art. 13 da Lei nº 9.779/1999 sujeita ao IOF os mútuos de recursos financeiros entre pessoas jurídicas ou entre pessoa jurídica e pessoa física, segundo as normas aplicáveis às instituições financeiras. O responsável é a pessoa jurídica que concede o crédito (§ 2º). O STF confirmou a constitucionalidade no Tema 104.",
   "Lei nº 9.779/1999, art. 13; STF, Tema 104")
LT("ITR – imunidade e fiscalização", "difícil",
   "Um agricultor possui um único imóvel, rural, com 90 hectares, localizado em município do Acre, na Amazônia Ocidental, e o explora sozinho com a família. O município firmou convênio com a União para fiscalizar e cobrar o ITR. Nessas condições, o imóvel",
   "é imune ao ITR, por ser pequena gleba rural explorada por proprietário que não possui outro imóvel.",
   ["é tributado pelo ITR, porque a imunidade se restringe a glebas de até 30 hectares em todo o País.",
    "é isento do ITR somente se o município, que passou a ter a competência tributária, editar lei nesse sentido.",
    "é tributado pelo ITR, com a totalidade da arrecadação destinada ao município conveniado.",
    "é imune ao ITR, porque o convênio com o município afasta a incidência do imposto federal."],
   "A CF (art. 153, § 4º, II) imuniza as pequenas glebas rurais, definidas em lei, quando exploradas pelo proprietário que não possua outro imóvel. O limite da Lei nº 9.393/1996 é de 100 hectares na Amazônia Ocidental e no Pantanal, de 50 no Polígono das Secas e na Amazônia Oriental e de 30 nos demais municípios. O convênio transfere fiscalização e cobrança, não a competência para legislar.",
   "CF, art. 153, § 4º, II e III; Lei nº 9.393/1996, art. 2º")
LT("IRPJ – preços de transferência", "difícil",
   "Uma empresa brasileira vende produtos a sua controladora no exterior por preço inferior ao que empresas independentes praticariam em condições comparáveis. De acordo com a Lei nº 14.596/2023, para apurar a base de cálculo do IRPJ e da CSLL,",
   "ajusta-se o resultado aos termos que seriam estabelecidos entre partes não relacionadas em transações comparáveis.",
   ["aplicam-se margens fixas de lucro definidas em lei para cada setor econômico, sem análise de comparabilidade.",
    "mantém-se o preço contratado, porque a operação foi registrada em contrato e tem substância econômica.",
    "desconsidera-se a venda, que passa a ser tratada como distribuição disfarçada de lucros sujeita a multa.",
    "adota-se o maior preço já praticado pela empresa com qualquer cliente, no mercado interno ou externo."],
   "A lei adotou o princípio arm's length, alinhado à OCDE: termos e condições da transação controlada devem ser os que partes não relacionadas estabeleceriam em transações comparáveis (art. 2º). O antigo sistema de margens fixas da Lei nº 9.430/1996 foi substituído pela análise de comparabilidade e pelo método mais apropriado. Se a base foi reduzida, faz-se o ajuste.",
   "Lei nº 14.596/2023, arts. 2º, 9º a 11 e 17")
LT("CIDE-Combustíveis", "difícil",
   "Quanto à contribuição de intervenção no domínio econômico incidente sobre combustíveis, a Constituição estabelece que a alíquota",
   "pode ser reduzida e restabelecida por ato do Poder Executivo, sem observância da anterioridade anual.",
   ["só pode ser reduzida ou restabelecida por lei complementar, observada a anterioridade anual.",
    "pode ser reduzida e restabelecida por ato do Poder Executivo, observada a anterioridade anual.",
    "deve ser uniforme para todos os produtos, vedada a diferenciação por uso.",
    "pode ser majorada livremente por ato do Poder Executivo, acima do limite previsto em lei."],
   "O art. 177, § 4º, I, permite alíquota diferenciada por produto ou uso e admite que ato do Executivo a reduza e a restabeleça, afastado o art. 150, III, b (anterioridade anual). O restabelecimento só pode ir até o patamar fixado em lei.",
   "CF, art. 177, § 4º, I")
LT("CBS – hipóteses de incidência", "difícil",
   """Conforme a Lei Complementar nº 214/2025, considere as operações:

I. Fornecimento gratuito, por contribuinte a sócio que é seu administrador, para uso pessoal, de bem cuja aquisição permitiu a apropriação de crédito.
II. Transferência de mercadorias entre estabelecimentos do mesmo contribuinte, com emissão do documento fiscal eletrônico.
III. Salário pago a empregado pelo serviço prestado.

Há incidência da Contribuição Social sobre Bens e Serviços (CBS)""",
   "apenas em I.", ["apenas em II.", "apenas em I e II.", "apenas em II e III.", "em I, II e III."],
   "A regra é a incidência sobre operações onerosas (art. 4º), mas o art. 5º alcança o fornecimento não oneroso ou abaixo do valor de mercado a partes relacionadas e a pessoas como sócios e administradores. O art. 6º afasta a incidência na transferência entre estabelecimentos do mesmo contribuinte e no serviço prestado por empregado em razão do vínculo.",
   "Lei Complementar nº 214/2025, arts. 4º a 6º")
LT("CBS – extinção dos débitos", "difícil",
   "Sobre o recolhimento da Contribuição Social sobre Bens e Serviços (CBS) na liquidação financeira da operação (split payment), previsto na Lei Complementar nº 214/2025, é correto afirmar que",
   "o prestador de serviço de pagamento segrega e recolhe o tributo, sem se tornar responsável por ele.",
   ["o prestador de serviço de pagamento assume a condição de contribuinte da CBS incidente na operação.",
    "é a única modalidade de extinção do débito admitida para operações entre contribuintes.",
    "o recolhimento é feito integralmente na primeira parcela, quando o pagamento for parcelado.",
    "o fornecedor fica dispensado do saldo que não tiver sido recolhido pelo prestador de serviço de pagamento."],
   "O art. 27 lista cinco modalidades: compensação com créditos, pagamento pelo contribuinte, recolhimento na liquidação financeira, recolhimento pelo adquirente e pagamento pelo responsável. No split payment, o prestador de pagamento apenas segrega e recolhe; no parcelado, o recolhimento é proporcional a cada parcela; e o fornecedor continua responsável pelo saldo (art. 34).",
   "Lei Complementar nº 214/2025, arts. 27 e 31 a 34")
LT("CBS – não cumulatividade", "difícil",
   "Uma empresa do regime regular apropriou créditos da Contribuição Social sobre Bens e Serviços (CBS) nas aquisições e, em seguida, realizou saídas internas de duas naturezas: parte sujeita a alíquota zero e parte isenta. Quanto aos créditos relativos às aquisições, a Lei Complementar nº 214/2025 determina que",
   "sejam mantidos os vinculados às saídas com alíquota zero e anulados, proporcionalmente, os vinculados às saídas isentas.",
   ["sejam anulados, proporcionalmente, os vinculados às duas espécies de saída.",
    "sejam mantidos os vinculados às duas espécies de saída, por força da não cumulatividade plena.",
    "sejam mantidos os vinculados às saídas isentas e anulados, proporcionalmente, os vinculados às saídas com alíquota zero.",
    "sejam convertidos em crédito presumido, a ser transferido ao adquirente."],
   "Pelo art. 51, a imunidade e a isenção acarretam a anulação dos créditos das operações anteriores, na proporção das saídas, ressalvadas as exportações e outras exceções. Pelo art. 52, na alíquota zero os créditos são mantidos. Em nenhum dos casos o adquirente se credita (art. 49).",
   "Lei Complementar nº 214/2025, arts. 49, 51 e 52")
LT("CBS – ressarcimento", "difícil",
   "Contribuinte habilitado em programa de conformidade da administração tributária pediu ressarcimento do saldo a recuperar da Contribuição Social sobre Bens e Serviços (CBS), formado por créditos da aquisição de bens do ativo imobilizado. Não há procedimento de fiscalização. De acordo com a Lei Complementar nº 214/2025, o prazo máximo para a apreciação do pedido é de",
   "30 dias, e a falta de manifestação no prazo acarreta o ressarcimento nos 15 dias seguintes.",
   ["60 dias, e a falta de manifestação no prazo acarreta o ressarcimento nos 15 dias seguintes.",
    "180 dias, e a falta de manifestação no prazo acarreta o indeferimento tácito do pedido.",
    "30 dias, e a falta de manifestação no prazo acarreta o indeferimento tácito do pedido.",
    "360 dias, e a falta de manifestação no prazo acarreta o ressarcimento nos 15 dias seguintes."],
   "Para pedidos que se enquadram no art. 40, como os de créditos de ativo imobilizado, o prazo é de 30 dias se o contribuinte participa de programa de conformidade e de 60 dias se não participa. Nos demais casos, é de 180 dias (art. 39). Sem manifestação, o crédito é ressarcido nos 15 dias seguintes. O limite de 360 dias refere-se à fiscalização, quando instaurada.",
   "Lei Complementar nº 214/2025, arts. 39 e 40")
LT("Imposto Seletivo", "difícil",
   "Sobre o imposto incidente sobre bens e serviços prejudiciais à saúde ou ao meio ambiente (Imposto Seletivo), a Constituição da República dispõe que ele",
   "incide uma única vez, não integra a sua própria base de cálculo e não alcança as exportações.",
   ["é não cumulativo, com compensação do que for devido em cada operação com o montante cobrado nas anteriores.",
    "tem alíquotas fixadas por resolução do Senado Federal, com base em proposta do Poder Executivo.",
    "incide uma única vez sobre o bem ou serviço e não pode ter o mesmo fato gerador de outros tributos.",
    "alcança as exportações e as operações com energia elétrica, em razão da finalidade extrafiscal."],
   "O art. 153, § 6º, da CF prevê que o imposto não incide sobre exportações nem sobre energia elétrica e telecomunicações, incide uma única vez, não integra a própria base, integra a base do ICMS, do ISS, do IBS e da CBS, pode ter o mesmo fato gerador e a mesma base de outros tributos e tem alíquotas fixadas em lei ordinária.",
   "CF, art. 153, VIII e § 6º (EC nº 132/2023)")
LT("Simples Nacional – exclusão por excesso de receita", "difícil",
   "Empresa de pequeno porte optante pelo Simples Nacional, em atividade desde 2020, ultrapassou em setembro de 2026 o limite de receita bruta anual de R$ 4,8 milhões e encerrou o mês com excesso de 25% sobre esse limite. Não houve outra causa de exclusão. Os efeitos da exclusão ocorrem a partir de",
   "outubro de 2026, mês seguinte àquele em que o excesso ultrapassou 20% do limite.",
   ["janeiro de 2027, porque o excesso de receita só produz efeitos no ano-calendário seguinte.",
    "setembro de 2026, mês em que o limite foi ultrapassado.",
    "janeiro de 2026, com efeito retroativo ao início do ano-calendário.",
    "janeiro de 2027, desde que a exclusão seja declarada de ofício pela Receita Federal."],
   "Se o excesso não supera 20% do limite, os efeitos começam no ano-calendário seguinte. Se supera, começam no mês subsequente ao do excesso (art. 3º, §§ 9º e 9º-A, e art. 31 da LC nº 123/2006). A retroação ao início só se aplica a empresa em início de atividade, no ano da abertura.",
   "Lei Complementar nº 123/2006, arts. 3º, §§ 9º e 9º-A, e 31")
LT("Simples Nacional – abrangência", "média",
   "Uma microempresa optante pelo Simples Nacional importou mercadorias para revenda. O recolhimento mensal pelo documento único de arrecadação NÃO abrange",
   "o Imposto de Importação, devido conforme a legislação aplicável às demais pessoas jurídicas.",
   ["o Imposto sobre a Renda da Pessoa Jurídica apurado sobre a receita de revenda.",
    "a Contribuição Social sobre o Lucro Líquido apurada sobre a receita de revenda.",
    "o ICMS devido pela microempresa na revenda interna das mercadorias, dentro do sublimite.",
    "a Contribuição Patronal Previdenciária relativa à atividade de comércio."],
   "O art. 13 da LC nº 123/2006 inclui no recolhimento único o IRPJ, a CSLL, a contribuição patronal (com exceção de certas atividades de serviços), o ICMS e outros. O § 1º mantém fora, entre outros, o Imposto de Importação, o de Exportação, o ITR, o IOF e os tributos devidos na importação.",
   "Lei Complementar nº 123/2006, art. 13, caput e § 1º")

LA = Materia("Legislação Aduaneira", ESP)
LA("Território aduaneiro", "média",
   "Para fins de controle aduaneiro, o Regulamento Aduaneiro divide o território aduaneiro em zona primária e zona secundária. Integra a zona primária",
   "a área terrestre ou aquática nos portos alfandegados.",
   ["o recinto alfandegado de porto seco localizado no interior do País.",
    "o espaço aéreo correspondente ao território nacional.",
    "as águas territoriais, em toda a sua extensão.",
    "o estabelecimento industrial habilitado a regime aduaneiro especial."],
   "A zona primária compreende a área nos portos alfandegados, a área terrestre nos aeroportos alfandegados e a área terrestre adjacente aos pontos de fronteira alfandegados. A secundária é a parte restante do território aduaneiro, nela incluídas as águas territoriais e o espaço aéreo. O porto seco fica na zona secundária.",
   "Decreto nº 6.759/2009 (Regulamento Aduaneiro), arts. 2º e 3º")
LA("Despacho de importação – canais de conferência", "média",
   "Uma declaração de importação foi selecionada para o canal amarelo. Nesse caso, o procedimento consiste em",
   "exame documental e, se nada irregular for constatado, desembaraço sem verificação física.",
   ["desembaraço automático da mercadoria, dispensados o exame documental e a verificação física.",
    "exame documental e verificação física da mercadoria, antes do desembaraço.",
    "exame documental, verificação física e procedimento especial para apurar elementos indiciários de fraude.",
    "verificação física da mercadoria, dispensado o exame documental."],
   "No verde, o desembaraço é automático. No amarelo, há exame documental, e o desembaraço ocorre sem verificação da mercadoria se nada irregular for encontrado. No vermelho, há exame documental e verificação física. No cinza, acrescenta-se procedimento de controle para apurar indícios de fraude.",
   "Instrução Normativa SRF nº 680/2006, art. 21")
va0 = 100_000 + 12_000 + 1_000
c, d = nums(va0, [va0 + 3_000, va0 + 3_000 + 5_000, 100_000, 112_000, va0 + 5_000], lambda x: f"US$ {br(x)}")
LA("Valor aduaneiro", "difícil",
   "Uma empresa importou mercadoria por via marítima. O valor da transação, na condição FOB, foi de US$ 100.000. Houve ainda gastos equivalentes a US$ 12.000 de frete internacional, US$ 1.000 de seguro internacional, US$ 3.000 de capatazia no porto brasileiro de destino, destacados do custo de transporte, e US$ 5.000 de frete do porto até a fábrica. Conforme o Regulamento Aduaneiro, com a redação atual, o valor aduaneiro é de",
   c, d, f"Integram o valor aduaneiro o transporte e o seguro até o porto alfandegado de descarga: 100.000 + 12.000 + 1.000 = {c}. O transporte interno posterior à importação fica fora. Quanto à capatazia, o STJ decidira que ela integrava o valor (Tema 1014), mas o Decreto nº 11.090/2022 excluiu os gastos incorridos no território nacional e destacados do custo de transporte.",
   "Acordo de Valoração Aduaneira, arts. 1 e 8; Decreto nº 6.759/2009, art. 77 (redação do Decreto nº 11.090/2022)")
va_, aii, aipi = 200_000, .14, .10
ii = va_ * aii
ip = (va_ + ii) * aipi
c, d = nums(ii + ip, [va_ * (aii + aipi), ii + va_ * .10 * .9, (va_ + ii) * (aii + aipi), ip, ii + ii * .10])
LA("Tributos na importação – cálculo", "média",
   "Uma mercadoria tem valor aduaneiro de R$ 200.000. As alíquotas são de 14% para o Imposto de Importação e de 10% para o IPI vinculado à importação. A soma dos dois impostos é de",
   c, d, f"II: 14% × 200.000 = 28.000. A base do IPI na importação é o valor aduaneiro acrescido do II e dos encargos cambiais: 10% × 228.000 = 22.800. Total: {c}. Aplicar as duas alíquotas sobre a mesma base (48.000) é o erro mais comum.",
   "CTN, arts. 20 e 47, I; Decreto nº 6.759/2009, arts. 75 e 239")
LA("Imposto de Importação – fato gerador", "difícil",
   "Uma mercadoria estrangeira entrou no território aduaneiro em 10 de março. A declaração de importação para consumo foi registrada em 25 de março, e o desembaraço ocorreu em 30 de março. Para o cálculo do Imposto de Importação, considera-se ocorrido o fato gerador em",
   "25 de março, data do registro da declaração de importação.",
   ["10 de março, data da entrada da mercadoria no território aduaneiro.",
    "30 de março, data do desembaraço aduaneiro.",
    "10 de março, data em que se fixa a alíquota, ainda que o pagamento ocorra depois.",
    "30 de março, data em que a mercadoria é entregue ao importador."],
   "O fato gerador é a entrada no território aduaneiro (aspecto material), mas, para o cálculo do imposto, considera-se ocorrido na data do registro da declaração de importação da mercadoria submetida a despacho para consumo (aspecto temporal). A alíquota e o câmbio são os dessa data. O desembaraço é o fato gerador do IPI vinculado.",
   "Decreto-Lei nº 37/1966, art. 23; Decreto nº 6.759/2009, arts. 72 e 73")
c, d = nums((1600 - 1000) * .5, [600, 800, 1600 * .5 * 1.1, 960, 360], lambda x: f"US$ {br(x)}")
LA("Bagagem – Regime de Tributação Especial", "média",
   "Um viajante residente no Brasil chegou do exterior por via aérea com bagagem acompanhada que inclui bens tributáveis no valor global de US$ 1.600,00. O limite de isenção para a via aérea é de US$ 1.000,00, e as quantidades respeitam os limites. Pelo Regime de Tributação Especial, o imposto de importação devido, em dólares, é de",
   c, d, f"O RTE cobra só o Imposto de Importação, à alíquota de 50% sobre o que exceder o limite de isenção: 50% × (1.600 − 1.000) = {c}. Há isenção dos demais tributos sobre a bagagem.",
   "Decreto nº 6.759/2009, arts. 101, 102 e 157")
c, d = nums(400_000 * .01 * 18, [400_000 * .18 * .5, 400_000, 0, 400_000 * 18 / 24, 400_000 * .01 * 12])
LA("Admissão temporária para utilização econômica", "difícil",
   "Uma empresa submeteu equipamento estrangeiro ao regime de admissão temporária para utilização econômica, por 18 meses. Os tributos federais que seriam devidos na importação definitiva somam R$ 400.000. Sem considerar hipóteses de dispensa ou de suspensão total, os tributos devidos pelo período de permanência são de",
   c, d, f"Na utilização econômica, os tributos são pagos proporcionalmente ao tempo de permanência, à razão de 1% ao mês, ou fração, sobre o montante originalmente devido: 18 × 1% × 400.000 = {c}. O restante fica com o pagamento suspenso.",
   "Lei nº 9.430/1996, art. 79; Decreto nº 6.759/2009, art. 373")
LA("Trânsito aduaneiro", "média",
   "Mercadoria importada descarregada em Santos seguirá, sob controle aduaneiro, até um porto seco em Goiás, onde será submetida a despacho para consumo. Durante o transporte, com base no regime de trânsito aduaneiro,",
   "o pagamento dos tributos fica suspenso, e o transportador responde pela chegada da mercadoria ao destino.",
   ["a mercadoria fica isenta dos tributos, que só voltam a ser exigidos se houver desvio de rota.",
    "os tributos são recolhidos em Santos e devolvidos se a mercadoria não for nacionalizada em Goiás.",
    "o pagamento dos tributos fica suspenso, e a responsabilidade pela mercadoria é exclusiva da fiscalização aduaneira.",
    "a mercadoria é considerada nacionalizada, o que dispensa novo despacho no destino."],
   "O trânsito permite o transporte de mercadoria, sob controle aduaneiro, de um ponto a outro do território aduaneiro, com suspensão do pagamento de tributos. As obrigações são constituídas em termo de responsabilidade, e o transportador e o beneficiário respondem pelo cumprimento. O despacho para consumo ocorre no destino.",
   "Decreto nº 6.759/2009, arts. 315 a 319 e 337 a 340")
LA("Entreposto aduaneiro", "difícil",
   "Quanto ao regime especial de entreposto aduaneiro na importação, é correto afirmar que a mercadoria",
   "pode permanecer armazenada por até um ano, prorrogável, em regra, até dois anos.",
   ["deve ser submetida a despacho para consumo em até noventa dias, sem possibilidade de prorrogação.",
    "pode permanecer armazenada por tempo indeterminado, desde que os tributos sejam pagos na admissão.",
    "deve ter cobertura cambial, vedada a admissão de mercadoria consignada.",
    "não pode ser reexportada, porque o regime se destina exclusivamente ao mercado interno."],
   "O regime permite armazenar mercadoria estrangeira em recinto alfandegado de uso público com suspensão do pagamento dos tributos. O prazo é de até um ano, prorrogável por período não superior, no total, a dois anos e, em situações especiais, a três. Admite mercadoria sem cobertura cambial, e o despacho para consumo e a reexportação estão entre as formas de extinção.",
   "Decreto nº 6.759/2009, arts. 404, 408 e 409")
LA("Drawback", "difícil",
   "Uma indústria importou insumos com pagamento dos tributos, usou-os na fabricação de produto já exportado e agora quer importar insumos equivalentes, em quantidade e qualidade, para repor o estoque, sem pagar os tributos. A modalidade de drawback adequada é",
   "a isenção, que desonera a reposição de mercadoria empregada em produto já exportado.",
   ["a suspensão, que desonera a importação de mercadoria a ser empregada em produto a exportar.",
    "a restituição, que devolve os tributos pagos na reposição dos insumos.",
    "a suspensão, que se aplica mesmo depois da exportação do produto final.",
    "o Recof, que isenta os insumos de produtos exportados."],
   "Na suspensão, o benefício vem antes: importa-se para industrializar e exportar. Na isenção, a exportação já ocorreu e repõe-se a mercadoria equivalente. Na restituição, devolvem-se os tributos pagos na importação de mercadoria exportada após beneficiamento. O Recof é outro regime, com controle informatizado e suspensão de tributos.",
   "Decreto nº 6.759/2009, art. 383; Decreto-Lei nº 37/1966, art. 78")
LA("Zona Franca de Manaus", "média",
   "A entrada de mercadorias estrangeiras na Zona Franca de Manaus, destinadas a consumo interno ou industrialização na área, é beneficiada com isenção do Imposto de Importação e do IPI. Estão excluídos desse benefício, entre outros,",
   "armas e munições, fumo, bebidas alcoólicas e automóveis de passageiros.",
   ["máquinas para a indústria pesqueira, fumo e bebidas alcoólicas.",
    "bens destinados à agropecuária, armas e munições.",
    "insumos para industrialização, automóveis de passageiros e fumo.",
    "bens destinados a estocagem para reexportação e bebidas alcoólicas."],
   "O art. 3º, § 1º, do Decreto-Lei nº 288/1967 exclui da isenção armas e munições, fumo, bebidas alcoólicas, automóveis de passageiros e produtos de perfumaria ou toucador, com ressalvas. Industrialização, pesca, agropecuária e estocagem para reexportação são destinações beneficiadas pelo caput.",
   "Decreto-Lei nº 288/1967, art. 3º, caput e § 1º; Decreto nº 6.759/2009, art. 505")
LA("Abandono de mercadoria", "média",
   "Mercadoria importada foi descarregada e depositada em recinto alfandegado de zona primária. O importador não registrou declaração nem adotou outra providência. A mercadoria é considerada abandonada pelo decurso do prazo de",
   "noventa dias da descarga, o que configura dano ao Erário, punível com perdimento.",
   ["trinta dias da descarga, o que configura infração punível somente com multa.",
    "cento e vinte dias da entrada no território aduaneiro, o que autoriza a devolução imediata ao exportador.",
    "noventa dias da descarga, o que transfere a propriedade ao depositário do recinto.",
    "sessenta dias da descarga, o que configura dano ao Erário, punível com perdimento."],
   "O art. 642, I, a, do Regulamento Aduaneiro fixa noventa dias da descarga sem que tenha sido iniciado o despacho. O abandono pelo decurso do prazo é hipótese de dano ao Erário, sujeita à pena de perdimento (art. 23, II, do Decreto-Lei nº 1.455/1976), aplicada em processo próprio.",
   "Decreto-Lei nº 1.455/1976, art. 23, II e § 1º; Decreto nº 6.759/2009, arts. 642 e 689, XXI")
LA("Interposição fraudulenta", "difícil",
   "Em procedimento de fiscalização, apurou-se que uma importadora ocultou, mediante simulação, o real adquirente das mercadorias. Os bens já haviam sido vendidos e consumidos. A consequência prevista na legislação é",
   "a conversão da pena de perdimento em multa equivalente ao valor aduaneiro da mercadoria.",
   ["a extinção da punibilidade, porque o perdimento recai sobre mercadoria que não existe mais.",
    "somente a cobrança dos tributos que deixaram de ser recolhidos, com juros de mora.",
    "somente a declaração de inaptidão do CNPJ do real adquirente.",
    "a aplicação exclusiva de multa de 10% do valor da operação ao real adquirente."],
   "A ocultação do real adquirente, mediante fraude ou simulação, é dano ao Erário (art. 23, V, do Decreto-Lei nº 1.455/1976), punível com perdimento. Se a mercadoria não for localizada, tiver sido consumida ou revendida, a pena é convertida em multa equivalente ao valor aduaneiro (§ 3º). A multa de 10% da Lei nº 11.488/2007 recai sobre quem cede o nome, não sobre o adquirente oculto.",
   "Decreto-Lei nº 1.455/1976, art. 23, V e §§ 1º e 3º; Lei nº 11.488/2007, art. 33")
LA("Denúncia espontânea em matéria aduaneira", "difícil",
   "Depois do registro da declaração de importação e antes do desembaraço, com o despacho em curso, o importador comunicou à fiscalização que informara classificação fiscal incorreta e recolheu a diferença de tributos com juros. Quanto à denúncia espontânea, é correto afirmar que ela",
   "não se configura, porque foi apresentada no curso do despacho aduaneiro.",
   ["configura-se, porque a comunicação foi anterior à lavratura do auto de infração.",
    "configura-se, porque a diferença de tributos foi recolhida com juros.",
    "não se configura, porque o instituto não se aplica a penalidades administrativas em matéria aduaneira.",
    "não se configura, porque depende do pagamento prévio da multa de ofício reduzida."],
   "O art. 102, § 1º, do Decreto-Lei nº 37/1966 afasta a espontaneidade quando a denúncia é apresentada no curso do despacho aduaneiro, até o desembaraço da mercadoria, ou após o início de outro procedimento fiscal. Desde a Lei nº 12.350/2010, o instituto alcança penalidades tributárias e administrativas, exceto as aplicáveis a mercadoria sujeita a perdimento (§ 2º).",
   "Decreto-Lei nº 37/1966, art. 102, §§ 1º e 2º; Decreto nº 6.759/2009, art. 683")
LA("Imposto de Exportação", "difícil",
   "Quanto ao Imposto de Exportação, é correto afirmar que",
   "a alíquota pode ser alterada pelo Executivo, nos limites da lei, sem anterioridade.",
   ["a alíquota só pode ser alterada por lei, com observância da anterioridade nonagesimal.",
    "o fato gerador, para efeito de cálculo, considera-se ocorrido na data do embarque da mercadoria.",
    "a base de cálculo é o valor aduaneiro da mercadoria no país importador.",
    "o contribuinte é o adquirente estrangeiro, representado no País pelo transportador."],
   "O art. 153, § 1º, da CF permite ao Executivo alterar a alíquota nas condições e limites da lei, e o art. 150, § 1º, afasta as duas anterioridades. Para o cálculo, considera-se ocorrido o fato gerador na data do registro da exportação no Siscomex. A base é o preço normal da mercadoria, e o contribuinte é o exportador.",
   "CF, arts. 150, § 1º, e 153, II e § 1º; Decreto-Lei nº 1.578/1977; Decreto nº 6.759/2009, arts. 213 a 217")
LA("Transporte de mercadoria sujeita a perdimento", "difícil",
   "Um ônibus de transporte de passageiros foi abordado com grande volume de mercadorias estrangeiras sem documentação, em bagagens sem identificação dos proprietários. Quanto ao transportador, a legislação prevê a aplicação de",
   "multa, com retenção do veículo até o recolhimento ou o deferimento do recurso.",
   ["advertência, porque a responsabilidade pelas mercadorias é exclusiva dos passageiros.",
    "perdimento imediato do veículo, independentemente de processo administrativo.",
    "suspensão da habilitação do motorista, por decisão da autoridade aduaneira.",
    "multa, sem retenção do veículo, para não prejudicar o serviço público de transporte."],
   "O art. 75 da Lei nº 10.833/2003 pune com multa o transportador que levar mercadoria sujeita a perdimento sem identificação do proprietário ou possuidor, ou quando as características ou a quantidade evidenciem a irregularidade. O veículo fica retido até o recolhimento da multa ou o deferimento do recurso (§ 1º). O perdimento do veículo tem hipóteses próprias e exige processo.",
   "Lei nº 10.833/2003, art. 75; Decreto nº 6.759/2009, art. 731")
LA("AFRMM", "difícil",
   "Quanto ao Adicional ao Frete para a Renovação da Marinha Mercante (AFRMM), considera-se ocorrido o fato gerador",
   "no início efetivo do descarregamento em porto brasileiro.",
   ["no registro da declaração de importação da mercadoria transportada.",
    "no embarque da mercadoria no porto estrangeiro de origem.",
    "no desembaraço aduaneiro da mercadoria transportada.",
    "na emissão do conhecimento de embarque pelo transportador."],
   "A Lei nº 10.893/2004 define como fato gerador o início efetivo da operação de descarregamento da embarcação em porto brasileiro (art. 4º). A base de cálculo é a remuneração do transporte aquaviário (art. 5º), e o contribuinte é o consignatário constante do conhecimento de embarque (art. 10).",
   "Lei nº 10.893/2004, arts. 4º, 5º e 10")
LA("Operador Econômico Autorizado", "média",
   "Sobre o Programa Brasileiro de Operador Econômico Autorizado (OEA), é correto afirmar que",
   "a adesão é voluntária, e a certificação reconhece o operador que comprova baixo grau de risco.",
   ["a adesão é obrigatória para importadores habilitados sem limite de operações.",
    "a certificação garante imunidade à seleção para conferência física ou documental.",
    "a certificação é restrita a importadores e exportadores, excluídos os demais intervenientes da cadeia.",
    "a certificação dispensa o operador da escrituração fiscal das operações de comércio exterior."],
   "O programa, inspirado no Marco SAFE da OMA, é de adesão voluntária e tem modalidades voltadas à segurança e à conformidade. Podem participar também transportadores, depositários, agentes de carga e outros intervenientes. O benefício é a redução do percentual de seleção e a prioridade no processamento, não a exclusão do controle.",
   "Lei Complementar nº 225/2026, art. 18; normas da RFB sobre o Programa OEA; Marco SAFE da OMA")
LA("Acordo sobre a Facilitação do Comércio", "difícil",
   "O Acordo sobre a Facilitação do Comércio, da Organização Mundial do Comércio, contém disposição que permite retirar a mercadoria antes da determinação final dos tributos devidos, desde que cumpridos os demais requisitos. Para proteger a arrecadação, o acordo admite que o país membro",
   "exija garantia, limitada ao necessário para assegurar o pagamento.",
   ["exija o pagamento em dobro dos tributos, com devolução posterior da diferença.",
    "retenha metade da mercadoria até a conclusão do despacho aduaneiro.",
    "condicione a liberação à renúncia do importador ao direito de recorrer.",
    "aplique a medida somente às exportações de países em desenvolvimento."],
   "O art. 7, parágrafo 3, trata da separação entre a liberação e a determinação final de direitos aduaneiros, tributos e encargos. O membro pode exigir garantia, que não deve exceder o necessário e deve ser liberada quando não for mais exigida. O acordo ainda assegura o direito de recurso (art. 4).",
   "Acordo sobre a Facilitação do Comércio (Decreto nº 9.326/2018), arts. 4 e 7.3")
LA("CBS na importação", "difícil",
   "Na importação de bens materiais, conforme a Lei Complementar nº 214/2025, a base de cálculo da Contribuição Social sobre Bens e Serviços (CBS) é o valor aduaneiro acrescido, entre outros, do",
   "Imposto de Importação e do Imposto Seletivo, sem a inclusão do IPI e do ICMS.",
   ["Imposto de Importação e do IPI, sem a inclusão do Imposto Seletivo.",
    "Imposto de Importação, do IPI e do ICMS incidentes na operação.",
    "Imposto Seletivo e do ICMS, sem a inclusão do Imposto de Importação.",
    "montante da própria CBS, calculada por dentro, e do Imposto de Importação."],
   "O art. 69 manda somar ao valor aduaneiro o Imposto de Importação, o Imposto Seletivo e outros encargos incidentes até a liberação, como a taxa do Siscomex, o AFRMM e a CIDE-Combustíveis. O § 2º exclui da base o IPI, o ICMS e o ISS. A CBS não integra a sua própria base.",
   "Lei Complementar nº 214/2025, art. 69")
LA("Regime de Tributação Unificada", "difícil",
   "O Regime de Tributação Unificada (RTU), instituído pela Lei nº 11.898/2009, permite a importação simplificada de mercadorias",
   "procedentes do Paraguai, por via terrestre, realizada por microempresa previamente habilitada e optante pelo Simples Nacional.",
   ["procedentes de qualquer país do Mercosul, por qualquer via, realizada por pessoa física residente em cidade de fronteira.",
    "procedentes do Paraguai, por via terrestre, realizada por qualquer pessoa jurídica tributada pelo lucro real.",
    "de qualquer origem, por remessa postal internacional, realizada por pessoa física ou jurídica.",
    "procedentes do Paraguai, inclusive armas, bebidas e cigarros, realizada por microempresa habilitada."],
   "O RTU aplica-se à importação de mercadorias procedentes do Paraguai, por via terrestre, com pagamento unificado de tributos federais. Só pode optar a microempresa habilitada e optante pelo Simples Nacional. Armas, munições, bebidas, inclusive alcoólicas, cigarros, veículos, medicamentos, pneus e bens usados estão excluídos.",
   "Lei nº 11.898/2009, arts. 1º a 3º e 7º")
LA("Extravio de mercadoria", "difícil",
   "Na descarga de um navio, constatou-se a falta de volumes que constavam do manifesto de carga. O transportador não apresentou excludente de responsabilidade. Quanto aos tributos relativos às mercadorias extraviadas,",
   "são exigíveis do transportador, por se presumir a entrada da mercadoria manifestada.",
   ["não são exigíveis, porque a mercadoria não chegou a ser submetida a despacho.",
    "são exigíveis do importador, porque é ele o contribuinte do imposto.",
    "não são exigíveis, cabendo somente multa por divergência de manifesto.",
    "são exigíveis do depositário, mesmo que a falta seja apurada antes da entrega dos volumes a ele."],
   "Considera-se entrada no território aduaneiro a mercadoria que conste como importada e cujo extravio tenha sido apurado pela autoridade aduaneira (art. 1º, § 2º, do Decreto-Lei nº 37/1966). O transportador responde pelo extravio constatado até a conclusão da descarga, e o depositário, pelo ocorrido sob a sua custódia. As excludentes, como caso fortuito e força maior, devem ser provadas.",
   "Decreto-Lei nº 37/1966, arts. 1º, § 2º, 41 e 60; Decreto nº 6.759/2009, arts. 72, § 1º, e 660 a 664")
