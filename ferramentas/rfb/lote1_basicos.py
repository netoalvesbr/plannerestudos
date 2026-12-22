from base import *
from math import comb, ceil, sqrt
import sqlite3

LP = Materia("Língua Portuguesa", BAS)
T1 = """Leia o texto a seguir.

"Costuma-se dizer que ninguém gosta de pagar tributos, como se a frase encerrasse a discussão. Ela apenas a começa. O cidadão que reclama da fila do hospital e festeja o desconto sem nota fiscal raramente percebe que os dois gestos pertencem à mesma conta. Não se trata de hipocrisia, mas de distância: entre o valor que sai do bolso e o serviço que chega à rua há tantos intermediários que o vínculo se apaga. Onde esse vínculo é visível, como nas pequenas comunidades que custeiam juntas a própria escola, o pagamento deixa de ser visto como perda. Talvez, portanto, o maior desafio do Estado não seja arrecadar mais, e sim tornar legível aquilo que arrecada."

"""
LP("Interpretação de textos", "difícil", T1 + "A tese sustentada pelo autor é a de que",
   "a resistência ao tributo decorre da falta de percepção do elo entre o que se paga e o que se recebe.",
   ["a sonegação cotidiana revela a hipocrisia de quem exige serviços públicos sem contribuir para eles.",
    "a arrecadação atual é suficiente, razão pela qual o Estado deveria reduzir a carga tributária.",
    "o excesso de intermediários desvia recursos que deveriam custear hospitais e escolas.",
    "as pequenas comunidades administram melhor os recursos públicos do que os grandes centros."],
   "O texto afasta a hipocrisia como causa e aponta a distância entre o valor pago e o serviço (\"o vínculo se apaga\"); por isso conclui que o desafio é tornar legível a arrecadação. O autor não acusa desvio de recursos, não afirma que a arrecadação é suficiente nem compara a qualidade da gestão: esses distratores extrapolam o texto.",
   "Compreensão e interpretação de textos – tese e extrapolação")
LP("Organização do texto e argumentação", "difícil", T1 + "No desenvolvimento da argumentação, a referência às \"pequenas comunidades que custeiam juntas a própria escola\" cumpre a função de",
   "mostrar uma situação em que a causa apontada está ausente, o que reforça a explicação.",
   ["apresentar uma exceção que enfraquece a tese e obriga o autor a relativizá-la na conclusão.",
    "introduzir um argumento de autoridade, fundado na experiência consolidada de grupos sociais.",
    "propor um modelo de financiamento escolar a ser adotado pelo Estado em substituição aos tributos.",
    "antecipar uma objeção do leitor, que será refutada no período seguinte."],
   "O raciocínio é: a distância apaga o vínculo e gera a sensação de perda; onde o vínculo é visível, a sensação desaparece. O exemplo mostra o efeito sumindo quando a causa some, e isso confirma a tese. Não há autoridade citada, proposta de política nem objeção de um interlocutor.",
   "Modos de organização textual – função do exemplo na argumentação")
LP("Coesão e valor dos conectores", "média", T1 + "No último período do texto, a combinação de \"Talvez\" com \"portanto\" produz o seguinte efeito de sentido:",
   "apresenta uma conclusão do que foi exposto, formulada de modo atenuado.",
   ["contradiz o raciocínio anterior, pois a dúvida anula o valor conclusivo do conector.",
    "indica que a conclusão é apenas uma hipótese contrária àquela defendida ao longo do texto.",
    "marca uma concessão, já que o autor admite que arrecadar mais também é um desafio.",
    "expressa uma condição da qual depende a validade dos argumentos apresentados."],
   "\"Portanto\" tem valor conclusivo e \"talvez\" modaliza a afirmação, atenuando o grau de certeza. Os dois valores convivem: uma conclusão pode ser apresentada com cautela. Não há relação de concessão, condição ou oposição entre o período e os anteriores.",
   "Emprego de conectores e modalização")
LP("Reescrita e preservação de sentido", "difícil", T1 + "Assinale a opção em que a reescrita do segmento \"há tantos intermediários que o vínculo se apaga\" preserva o sentido original e a correção gramatical.",
   "o vínculo se apaga, tal é o número de intermediários.",
   ["existe tantos intermediários que o vínculo se apaga.",
    "há tantos intermediários quanto o vínculo que se apaga.",
    "apesar de haver muitos intermediários, o vínculo se apaga.",
    "há intermediários para que o vínculo se apague."],
   "O segmento expressa causa (muitos intermediários) e consequência (o vínculo se apaga). A reescrita com \"tal é a quantidade\" mantém essa relação. Nas demais: \"existe\" deveria concordar no plural; \"tantos... quanto\" cria comparação; \"apesar de\" introduz concessão; \"para que\" transforma a consequência em finalidade.",
   "Reescrita de frases – oração consecutiva e concordância")
LP("Pontuação", "média", T1 + "Em \"Não se trata de hipocrisia, mas de distância: entre o valor que sai do bolso e o serviço que chega à rua há tantos intermediários que o vínculo se apaga\", os dois-pontos introduzem",
   "uma explicação do sentido em que o termo \"distância\" foi empregado.",
   ["uma enumeração dos elementos que compõem a noção de hipocrisia.",
    "uma citação indireta da fala atribuída ao cidadão comum.",
    "uma retificação do que se afirmou sobre a distância.",
    "uma consequência da hipocrisia negada no início do período."],
   "Depois dos dois-pontos o autor esclarece de que distância fala: a que existe entre o valor pago e o serviço, preenchida por intermediários. É um uso explicativo. Não há enumeração, citação ou correção, e a hipocrisia foi descartada, de modo que nada se segue dela.",
   "Emprego dos sinais de pontuação – dois-pontos")
LP("Concordância verbal e nominal", "difícil", "Assinale a frase que está de acordo com a norma-padrão quanto à concordância.",
   "Devem ser analisados com cautela os indícios de que houve irregularidades na operação.",
   ["Tratam-se de lançamentos que já haviam sido homologados pela autoridade.",
    "Faltou, na declaração entregue pela empresa, os comprovantes das despesas médicas.",
    "Fazem mais de cinco anos que os créditos foram constituídos.",
    "Segue anexo as notas fiscais solicitadas no termo de intimação."],
   "\"Os indícios\" é o sujeito posposto de \"devem ser analisados\", e \"haver\" no sentido de existir fica no singular (\"houve irregularidades\"). Correções das demais: \"Trata-se de lançamentos\" (sujeito indeterminado); \"Faltaram os comprovantes\"; \"Faz mais de cinco anos\"; \"Seguem anexas as notas fiscais\".",
   "Concordância verbal e nominal – sujeito posposto e verbos impessoais")
LP("Regência e pronomes relativos", "difícil", "Assinale a frase em que o emprego do pronome relativo atende à regência exigida pela norma-padrão.",
   "A norma a que o auditor se referiu foi revogada no ano passado.",
   ["O documento que o contribuinte necessita está disponível no portal.",
    "São esses os princípios que a Administração não pode prescindir.",
    "O prazo que o recurso está sujeito é contado em dias úteis.",
    "A empresa cuja a sede foi transferida deixou de comunicar a alteração."],
   "\"Referir-se\" rege a preposição \"a\": \"a norma a que se referiu\". Nas demais: \"de que o contribuinte necessita\"; \"de que a Administração não pode prescindir\"; \"a que o recurso está sujeito\"; e \"cuja sede\", porque o relativo \"cujo\" não admite artigo depois dele.",
   "Regência verbal e nominal com pronomes relativos")
LP("Crase", "média", "O sinal indicativo de crase está corretamente empregado em:",
   "A decisão é semelhante à que foi proferida no processo anterior.",
   ["O sistema ficará indisponível de segunda à sexta-feira.",
    "O fiscal compareceu à uma das unidades da empresa.",
    "O contribuinte se dirigiu à Vossa Senhoria por meio de petição.",
    "A equipe se dispôs à revisar todos os lançamentos."],
   "\"Semelhante a\" + \"a [decisão] que\" resulta em \"à que\". Não há crase em \"de segunda a sexta-feira\" (sem artigo antes do primeiro termo), diante do artigo indefinido \"uma\", diante de pronome de tratamento como \"Vossa Senhoria\" nem diante de verbo.",
   "Emprego do sinal indicativo de crase")
LP("Colocação pronominal", "média", "Quanto à colocação dos pronomes átonos, está de acordo com a norma-padrão a frase:",
   "Jamais se comprovou que os valores lhe tivessem sido restituídos.",
   ["Me informaram que o parcelamento foi rescindido.",
    "A autoridade que encarregou-se do caso pediu novas diligências.",
    "Apresentaria-se a defesa se o prazo não tivesse terminado.",
    "Tendo encerrado-se a fiscalização, o termo foi lavrado."],
   "\"Jamais\" e a conjunção \"que\" atraem o pronome (próclise). Nas demais: não se inicia frase com pronome átono; o relativo \"que\" exige próclise (\"que se encarregou\"); o futuro do pretérito pede mesóclise ou próclise (\"Apresentar-se-ia\"); não se coloca o pronome depois do particípio (\"Tendo-se encerrado\").",
   "Colocação dos pronomes átonos")
LP("Semântica e ambiguidade", "difícil", "Um manual de atendimento recomenda evitar frases que admitam mais de uma interpretação. Assinale a frase que atende a essa recomendação.",
   "O analista, ao sair, avisou o contribuinte da conclusão do processo.",
   ["O analista avisou ao contribuinte que o seu processo estava concluído.",
    "O analista encontrou o contribuinte saindo da sala de atendimento.",
    "O chefe informou o analista de que ele seria transferido.",
    "O analista recebeu o relatório do contribuinte que estava incompleto."],
   "Na frase correta, a expressão \"ao sair\", entre vírgulas e junto de \"analista\", refere-se só a ele. Nas demais há ambiguidade: \"seu\" pode ser do analista ou do contribuinte; \"saindo\" pode referir-se a um ou a outro; \"ele\" pode ser o chefe ou o analista; e \"que estava incompleto\" pode referir-se ao relatório ou, gramaticalmente, ao contribuinte.",
   "Semântica – ambiguidade e referência pronominal")

IN = Materia("Língua Inglesa", BAS)
T2 = """Read the text and answer the question.

"Customs authorities have long relied on the seasoned officer's hunch. That hunch is now being challenged, though hardly replaced, by algorithms that score every declaration before the ship has even docked. Proponents hail fewer random inspections and shorter queues. Sceptics counter that a model trained on yesterday's seizures will keep looking where it has always looked, thereby confirming its own prejudices. The most sensible agencies have settled for a compromise: the machine ranks, the officer decides, and a small share of low-risk cargo is still opened at random, lest the system stop learning."

"""
IN("Reading comprehension – main idea", "média", T2 + "The main purpose of the text is to",
   "weigh the pros and cons of algorithmic screening.",
   ["persuade customs agencies to abandon risk-scoring models altogether.",
    "report that human officers have been replaced by automated systems.",
    "explain in technical detail how declarations are scored before arrival.",
    "claim that random inspections are a waste of public resources."],
   "O texto apresenta a posição dos defensores, a dos céticos e a solução de compromisso adotada pelas agências mais sensatas. Ele afirma que os oficiais dificilmente foram substituídos (\"hardly replaced\"), não detalha tecnicamente o modelo e defende manter parte das inspeções aleatórias.",
   "Leitura – ideia principal")
IN("Reading comprehension – inference", "difícil", T2 + "The sceptics' argument, as presented in the text, is that the model",
   "tends to reproduce the biases of its training data.",
   ["is unable to process declarations before the ship arrives.",
    "learns faster when it is fed with older seizures.",
    "makes more mistakes than experienced officers do.",
    "should only be used to inspect high-risk cargo."],
   "\"A model trained on yesterday's seizures will keep looking where it has always looked, thereby confirming its own prejudices\": o modelo repete o viés dos dados de treinamento. O texto não compara a taxa de erro com a dos oficiais nem diz que o modelo não consegue agir antes da chegada do navio; diz o contrário.",
   "Leitura – inferência")
IN("Linking words", "difícil", T2 + "In \"a small share of low-risk cargo is still opened at random, lest the system stop learning\", the word \"lest\" introduces",
   "something undesirable that the action is meant to prevent.",
   ["a condition under which the cargo may be opened.",
    "a result that has already been achieved by the agencies.",
    "a contrast between the machine and the officer.",
    "a reason why random inspections were abandoned."],
   "\"Lest\" significa \"para que não\", \"a fim de evitar que\". Abre-se parte da carga ao acaso para evitar que o sistema pare de aprender. O verbo sem flexão (\"stop\") é o subjuntivo típico dessa construção. Não indica condição, resultado obtido nem contraste.",
   "Conectores – lest")
IN("Vocabulary in context", "média", T2 + "The word \"hunch\" in \"the seasoned officer's hunch\" is closest in meaning to",
   "intuition.", ["evidence.", "authority.", "training.", "complaint."],
   "\"Hunch\" é palpite, intuição: um julgamento baseado na experiência, sem prova. Por isso se opõe à pontuação calculada pelos algoritmos. \"Seasoned\" quer dizer experiente.",
   "Vocabulário em contexto")
IN("Grammar – adverbs", "difícil", T2 + "The segment \"though hardly replaced\" conveys the idea that the officer's hunch",
   "has scarcely been substituted so far.",
   ["has been replaced with great difficulty.",
    "will be fully replaced in the near future.",
    "was replaced because it had been challenged.",
    "has been strongly defended by the algorithms."],
   "\"Hardly\" é advérbio de sentido negativo (quase não, dificilmente) e não equivale a \"hard\" (com esforço). \"Though\" marca concessão: a intuição é desafiada, mas praticamente não foi substituída. O distrator \"with great difficulty\" explora a confusão entre \"hardly\" e \"hard\".",
   "Advérbios – hardly x hard; concessão com though")
IN("Reading comprehension – statements", "difícil", T2 + """Based on the text, consider the statements below.

I. Declarations are scored before the vessel docks.
II. In the compromise described, the final decision is left to the machine.
III. Some cargo considered low-risk is still physically inspected.

It is correct only what is stated in""",
   "I and III.", ["I.", "II.", "I and II.", "II and III."],
   "I é correta (\"before the ship has even docked\"). II é incorreta: \"the machine ranks, the officer decides\". III é correta (\"a small share of low-risk cargo is still opened at random\").",
   "Leitura – verificação de afirmativas")
IN("Reference", "média", T2 + "In \"confirming its own prejudices\", the word \"its\" refers to",
   "the model.", ["the seizure.", "the agency.", "the cargo.", "the officer."],
   "O possessivo retoma o sujeito da oração, \"a model trained on yesterday's seizures\". É o modelo que confirma os próprios preconceitos.",
   "Referência pronominal")
IN("Verb forms and meaning", "difícil", T2 + "If the sentence \"The most sensible agencies have settled for a compromise\" were rewritten without changing its meaning, the correct option would be:",
   "The most reasonable agencies have accepted a middle-ground solution.",
   ["The most sensitive agencies have committed themselves to a deadline.",
    "The most cautious agencies have rejected any kind of agreement.",
    "The most reasonable agencies have resolved to fulfil their obligations.",
    "The most sensitive agencies have accepted a middle-ground solution."],
   "Há dois falsos cognatos: \"sensible\" é sensato (e não sensível, \"sensitive\") e \"compromise\" é meio-termo, concessão mútua (e não compromisso, \"commitment\"). \"Settle for\" é contentar-se com, aceitar.",
   "Falsos cognatos – sensible e compromise")

RL = Materia("Raciocínio Lógico-Matemático e Estatística", BAS)
p, s, f = 0.05, 0.90, 0.08
v = p * s / (p * s + (1 - p) * f)
c, d = nums(v * 100, [90, 45, 5 * .9 * 1.0 * 10 / 10, 100 - v * 100, 52.9], lambda x: br(x, 1) + "%")
RL("Probabilidade condicional – Bayes", "difícil",
   "Em um porto, 5% das declarações de importação contêm irregularidade. Um sistema de seleção aponta como suspeitas 90% das declarações irregulares e, por engano, 8% das regulares. Uma declaração escolhida ao acaso foi apontada como suspeita. A probabilidade de que ela seja realmente irregular é de, aproximadamente,",
   c, d, f"P(suspeita) = 0,05 × 0,90 + 0,95 × 0,08 = 0,045 + 0,076 = 0,121. Pelo teorema de Bayes, P(irregular | suspeita) = 0,045 ÷ 0,121 ≈ {c}. O distrator 90% confunde P(suspeita | irregular) com P(irregular | suspeita).",
   "Teorema de Bayes")
RL("Lógica – negação de condicional", "difícil",
   "Considere a afirmação: \"Se a carga é de alto risco, então ela é conferida e o importador é notificado\". A negação lógica dessa afirmação é:",
   "A carga é de alto risco e pelo menos uma das duas providências (conferência ou notificação) não ocorre.",
   ["Se a carga não é de alto risco, então ela não é conferida e o importador não é notificado.",
    "A carga é de alto risco, não é conferida e o importador não é notificado, isto é, nenhuma das duas providências ocorre.",
    "Se a carga não é conferida ou o importador não é notificado, então ela não é de alto risco.",
    "A carga não é de alto risco ou ela é conferida e o importador é notificado."],
   "¬(P → (Q ∧ R)) equivale a P ∧ (¬Q ∨ ¬R): mantém-se o antecedente e nega-se o consequente, trocando \"e\" por \"ou\" (De Morgan). Negar as duas providências ao mesmo tempo é forte demais. A forma \"se não Q ou não R, então não P\" é a contrapositiva e a forma \"não P ou (Q e R)\" é equivalente à afirmação, portanto não são negações.",
   "Equivalências lógicas – negação da condicional e leis de De Morgan")
n = sum(comb(6, a) * comb(5, 4 - a) for a in (2, 3))
c, d = nums(n, [comb(11, 4), comb(6, 2) * comb(5, 1) * 8, comb(6, 2) * comb(5, 2), sum(comb(6, a) * comb(5, 4 - a) for a in (2, 3, 4)), 100], br)
RL("Análise combinatória", "média",
   "Uma equipe de 4 servidores será formada a partir de 5 auditores e 6 analistas. A equipe deve ter pelo menos 2 analistas e pelo menos 1 auditor. O número de equipes diferentes que podem ser formadas é",
   c, d, f"Casos possíveis: 2 analistas e 2 auditores, C(6,2) × C(5,2) = 15 × 10 = 150; ou 3 analistas e 1 auditor, C(6,3) × C(5,1) = 20 × 5 = 100. Total: {c}. Incluir 4 analistas (15 casos) viola a exigência de pelo menos 1 auditor.",
   "Combinações com restrição")
n = ceil((1.96 * 40 / 5) ** 2)
c, d = nums(n, [ceil((1.96 * 40 / 10) ** 2), 16, ceil((1.645 * 40 / 5) ** 2), ceil((1.96 * 40 / 5) ** 2 / 2)], br)
RL("Inferência – tamanho da amostra", "difícil",
   "Para estimar o tempo médio de despacho, em horas, admite-se distribuição normal com desvio padrão populacional de 40 horas. Deseja-se um intervalo de 95% de confiança cuja amplitude total não ultrapasse 10 horas. Use P(-1,96 < Z < 1,96) = 0,95. O menor tamanho de amostra que atende à exigência é",
   c, d, f"Se a amplitude total é 10, a margem de erro é 5. Então 1,96 × 40 ÷ √n ≤ 5, √n ≥ 15,68 e n ≥ 245,86, ou seja, {c}. Usar 10 como margem de erro (em vez de amplitude) leva a 62.",
   "Intervalo de confiança para a média com variância conhecida")
v = 1 - .8 ** 5 - 5 * .2 * .8 ** 4
c, d = nums(v * 100, [(1 - .8 ** 5) * 100, 5 * .2 * .8 ** 4 * 100, comb(5, 2) * .04 * .8 ** 3 * 100, 100 - v * 100], lambda x: br(x, 1) + "%")
RL("Distribuição binomial", "média",
   "Em certo setor, 20% das declarações retificadoras são entregues fora do prazo. Selecionam-se 5 declarações retificadoras, de forma independente. A probabilidade de que pelo menos 2 tenham sido entregues fora do prazo é de, aproximadamente,",
   c, d, f"P(X ≥ 2) = 1 − P(0) − P(1) = 1 − 0,8⁵ − 5 × 0,2 × 0,8⁴ = 1 − 0,32768 − 0,40960 = 0,26272 ≈ {c}. O valor 67,2% corresponde a pelo menos 1, e 20,5% corresponde a exatamente 2.",
   "Distribuição binomial")
RL("Correlação e regressão linear", "difícil",
   """Um analista ajustou, por mínimos quadrados, a reta Y = 12 − 3X, em que X é o número de anos de experiência do despachante e Y é o número de erros por cem declarações. O coeficiente de determinação foi R² = 0,64. Considere as afirmativas:

I. O coeficiente de correlação linear entre X e Y é −0,8.
II. Cada ano adicional de experiência está associado, em média, a 3 erros a menos por cem declarações.
III. O modelo prova que a experiência é a causa da redução dos erros.

Está correto o que se afirma em""",
   "I e II, apenas.", ["I, apenas.", "II, apenas.", "I e III, apenas.", "I, II e III."],
   "I é correta: |r| = √0,64 = 0,8, e o sinal acompanha o da inclinação, que é negativa. II é correta: é a interpretação do coeficiente angular. III é incorreta: regressão mede associação e, sozinha, não prova causalidade.",
   "Regressão linear simples – r, R² e interpretação dos coeficientes")
tot, A, B, C, AB, AC, BC, ABC = 200, 110, 90, 70, 45, 35, 30, 15
nenhum = tot - (A + B + C - AB - AC - BC + ABC)
so1 = (A - AB - AC + ABC) + (B - AB - BC + ABC) + (C - AC - BC + ABC)
c, d = nums(so1, [so1 + nenhum, A + B + C - AB - AC - BC, tot - so1, AB + AC + BC - 3 * ABC, 60], br)
RL("Conjuntos e diagramas", "média",
   f"De {tot} empresas fiscalizadas, {A} tinham irregularidade no IRPJ, {B} na CSLL e {C} no IPI. Sabe-se que {AB} tinham irregularidade no IRPJ e na CSLL, {AC} no IRPJ e no IPI, {BC} na CSLL e no IPI, e {ABC} nos três tributos. O número de empresas com irregularidade em exatamente um tributo é",
   c, d, f"Só IRPJ: 110 − 45 − 35 + 15 = 45. Só CSLL: 90 − 45 − 30 + 15 = 30. Só IPI: 70 − 35 − 30 + 15 = 20. Total: {c}. É preciso devolver a interseção tripla, que foi descontada duas vezes.",
   "Princípio da inclusão-exclusão")
RL("Testes de hipóteses – valor-p", "difícil",
   "Em um teste de hipóteses com nível de significância de 5%, o valor-p obtido foi 0,03. É correto afirmar que",
   "há 3% de probabilidade de um resultado ao menos tão extremo, se a hipótese nula for verdadeira.",
   ["há 3% de probabilidade de a hipótese nula ser verdadeira, dado o resultado observado na amostra.",
    "a hipótese nula não deve ser rejeitada, porque o valor-p é inferior ao nível de significância.",
    "a hipótese nula deve ser rejeitada também ao nível de significância de 1%.",
    "o poder do teste é de 97%, já que corresponde ao complemento do valor-p."],
   "O valor-p é calculado supondo H0 verdadeira: é a probabilidade de um resultado tão ou mais extremo que o observado. Não é a probabilidade de H0 ser verdadeira. Como 0,03 < 0,05, rejeita-se H0 a 5%, mas não a 1%. O poder do teste é 1 − β e não se obtém do valor-p.",
   "Testes de hipóteses – valor-p, significância e poder")

DC = Materia("Direito Constitucional", BAS)
DC("Medidas provisórias e matéria tributária", "difícil",
   "Em outubro de 2025, o Presidente da República editou medida provisória que majorou a alíquota do imposto sobre a renda das pessoas jurídicas. A medida foi prorrogada e convertida em lei em março de 2026, sem alteração de texto. À luz da Constituição, a majoração",
   "não poderá alcançar o exercício de 2026, porque a conversão em lei não ocorreu até o último dia do exercício em que a medida foi editada.",
   ["produz efeitos desde 1º de janeiro de 2026, porque a medida provisória foi editada no exercício anterior.",
    "produz efeitos noventa dias depois da edição da medida provisória, por força da anterioridade nonagesimal.",
    "é inconstitucional, porque a Constituição veda o uso de medida provisória para majorar impostos.",
    "produz efeitos a partir da publicação da lei de conversão, porque o imposto sobre a renda não se sujeita à anterioridade nonagesimal."],
   "O art. 62, § 2º, da CF permite medida provisória que institua ou majore imposto, mas ela só produz efeitos no exercício seguinte se for convertida em lei até o último dia daquele em que foi editada, salvo II, IE, IPI, IOF e imposto extraordinário. Convertida só em 2026, a majoração do IR não alcança 2026. O IR é exceção à noventena (art. 150, § 1º), não à anterioridade anual.",
   "CF, art. 62, § 2º, e art. 150, III, b e c, e § 1º")
DC("Controle concentrado – efeitos da decisão", "média",
   "O Supremo Tribunal Federal julgou procedente ação direta de inconstitucionalidade contra lei federal que instituía taxa. Por razões de segurança jurídica, o relator propôs que a decisão só tivesse eficácia a partir do trânsito em julgado. Nesse caso, a restrição dos efeitos",
   "depende do voto de dois terços dos membros do Tribunal e, se não for aprovada, prevalece a regra da eficácia retroativa.",
   ["depende do voto da maioria absoluta dos membros do Tribunal, o mesmo quórum exigido para declarar a inconstitucionalidade.",
    "é vedada em matéria tributária, porque o contribuinte tem direito à restituição do que pagou.",
    "pode ser decidida pelo relator, sujeita a referendo do Plenário na sessão seguinte.",
    "é desnecessária, porque a decisão em ação direta tem, como regra, eficácia a partir do trânsito em julgado."],
   "O art. 27 da Lei nº 9.868/1999 exige maioria de dois terços dos membros, além de razões de segurança jurídica ou excepcional interesse social. A regra é a eficácia ex tunc. A maioria absoluta (art. 97 da CF) é o quórum para declarar a inconstitucionalidade. Não há vedação de modulação em matéria tributária.",
   "Lei nº 9.868/1999, art. 27; CF, art. 97")
DC("Repartição das receitas tributárias", "difícil",
   "O Estado Alfa contratou empresa para prestar serviços de limpeza e, ao pagar a fatura, reteve na fonte o imposto sobre a renda incidente. Conforme a Constituição e a jurisprudência do Supremo Tribunal Federal, o valor retido",
   "pertence ao Estado Alfa, inclusive quando a retenção recai sobre pagamento a fornecedor.",
   ["pertence à União, porque a titularidade estadual se limita ao imposto retido sobre a remuneração de servidores.",
    "pertence à União, que deve entregar ao Estado metade do produto da arrecadação.",
    "pertence ao Município em que o serviço foi prestado, por se tratar de retenção sobre serviços.",
    "integra o Fundo de Participação dos Estados, para rateio entre todas as unidades da Federação."],
   "O art. 157, I, da CF atribui aos Estados e ao DF o produto do IR retido na fonte sobre rendimentos pagos, a qualquer título, por eles, suas autarquias e fundações. No Tema 1130 da repercussão geral, o STF firmou que isso inclui os pagamentos a pessoas físicas ou jurídicas contratadas para fornecer bens ou serviços. O distrator da remuneração de servidores reproduz a tese vencida.",
   "CF, art. 157, I; STF, Tema 1130 (RE 1.293.453)")
DC("Direitos fundamentais – sigilo bancário", "difícil",
   "Autoridade fiscal, no curso de procedimento administrativo regularmente instaurado e por considerar indispensável o exame, requisitou diretamente a instituição financeira informações sobre a movimentação de um contribuinte. Segundo o Supremo Tribunal Federal, essa requisição, prevista na Lei Complementar nº 105/2001, é",
   "constitucional, porque há transferência do dever de sigilo da esfera bancária para a fiscal, e não quebra de sigilo.",
   ["inconstitucional, porque o acesso a dados bancários está sob reserva de jurisdição.",
    "constitucional, desde que o contribuinte seja previamente notificado e concorde com o fornecimento dos dados.",
    "constitucional apenas quando houver inquérito policial ou ação penal em curso contra o contribuinte.",
    "inconstitucional, porque matéria relativa a sigilo só pode ser tratada por emenda à Constituição."],
   "No RE 601.314 (Tema 225) e nas ADIs 2.390, 2.386, 2.397 e 2.859, o STF validou o art. 6º da LC nº 105/2001: há translado do dever de sigilo para o Fisco, sem ofensa à intimidade. A lei exige processo administrativo ou procedimento fiscal em curso e que o exame seja indispensável, não ordem judicial, anuência ou inquérito.",
   "LC nº 105/2001, art. 6º; STF, Tema 225")
DC("Administração tributária", "média",
   "De acordo com a Constituição da República, as administrações tributárias da União, dos Estados, do Distrito Federal e dos Municípios",
   "são atividades essenciais ao funcionamento do Estado, com recursos prioritários e atuação integrada.",
   ["podem ser objeto de delegação a particulares, desde que mediante licitação e sob fiscalização do Tribunal de Contas.",
    "atuam de forma isolada, vedado o compartilhamento de cadastros e de informações fiscais entre os entes.",
    "não podem receber recursos vinculados, em razão da proibição de vincular receita de impostos a órgão, fundo ou despesa.",
    "subordinam-se tecnicamente à administração tributária da União, que fixa as normas de fiscalização dos demais entes."],
   "É o que dispõe o art. 37, XXII, da CF, que ainda prevê o compartilhamento de cadastros e informações, na forma da lei ou convênio. O art. 167, IV, ressalva expressamente da não vinculação a destinação de recursos para atividades da administração tributária. Não existe subordinação entre os entes.",
   "CF, art. 37, XXII, e art. 167, IV")
DC("Competência legislativa concorrente", "difícil",
   "Na ausência de lei federal de normas gerais sobre determinado tema de direito financeiro, o Estado Beta editou lei disciplinando integralmente a matéria. Dois anos depois, a União editou lei de normas gerais em sentido parcialmente contrário. Nessa situação, a lei estadual",
   "tem a eficácia suspensa no que contrariar a lei federal e pode recuperá-la se esta for revogada.",
   ["é revogada integralmente, porque a União passou a exercer a sua competência.",
    "é revogada apenas no que for contrário à lei federal, sem possibilidade de voltar a produzir efeitos.",
    "prevalece sobre a lei federal, por ser anterior e por atender a peculiaridades regionais.",
    "é nula desde a origem, porque o Estado não poderia legislar sem lei federal de normas gerais."],
   "Na competência concorrente (art. 24), se não houver lei federal de normas gerais, o Estado exerce competência legislativa plena (§ 3º). A superveniência da lei federal suspende a eficácia da estadual no que lhe for contrário (§ 4º). É suspensão, não revogação: por isso, se a lei federal for revogada, a estadual recupera a eficácia.",
   "CF, art. 24, I e §§ 1º a 4º")
DC("Controle externo – Tribunal de Contas da União", "difícil",
   "O Tribunal de Contas da União constatou ilegalidade em contrato administrativo em execução e fixou prazo para que o órgão adotasse as providências necessárias, sem que fosse atendido. Quanto à sustação do contrato, a Constituição estabelece que o ato",
   "caberá ao Congresso Nacional e, se nada for feito em noventa dias, o Tribunal decidirá a respeito.",
   ["será adotado diretamente pelo Tribunal, que comunicará a decisão à Câmara dos Deputados e ao Senado Federal.",
    "é privativo do Poder Judiciário, mediante ação proposta pelo Ministério Público junto ao Tribunal.",
    "será adotado pelo Senado Federal, que tem competência privativa para sustar contratos da União.",
    "será adotado diretamente pelo Congresso Nacional, vedada qualquer atuação posterior do Tribunal."],
   "O art. 71 distingue: na sustação de ato, o próprio TCU age e comunica às Casas (inciso X); na de contrato, a sustação cabe diretamente ao Congresso Nacional, que solicita de imediato ao Executivo as medidas cabíveis (§ 1º). Se em noventa dias nada for feito, o Tribunal decide a respeito (§ 2º). O principal distrator troca a regra do contrato pela do ato.",
   "CF, art. 71, X e §§ 1º e 2º")
DC("Poder constituinte e limites ao poder de reforma", "média",
   "Proposta de emenda à Constituição com o objetivo de extinguir a imunidade recíproca de impostos entre os entes federativos foi rejeitada em primeiro turno na Câmara dos Deputados. Considerando a Constituição e a jurisprudência do Supremo Tribunal Federal, a matéria",
   "não pode ser reapresentada na mesma sessão legislativa e, no mérito, esbarra na cláusula pétrea da forma federativa de Estado.",
   ["pode ser reapresentada na mesma sessão legislativa, desde que por iniciativa da maioria absoluta dos membros de qualquer das Casas.",
    "não pode ser reapresentada na mesma legislatura, embora não encontre limite material na Constituição.",
    "pode ser reapresentada a qualquer tempo e não encontra limite material, porque imunidade tributária não é direito fundamental.",
    "não pode ser reapresentada na mesma sessão legislativa, mas não encontra limite material na Constituição."],
   "Pelo art. 60, § 5º, matéria de PEC rejeitada ou prejudicada não pode ser objeto de nova proposta na mesma sessão legislativa. A exceção por maioria absoluta vale para projeto de lei (art. 67). Na ADI 939, o STF reconheceu que a imunidade recíproca é garantia da Federação, protegida pelo art. 60, § 4º, I.",
   "CF, art. 60, §§ 4º, I, e 5º, e art. 67; STF, ADI 939")

DA = Materia("Direito Administrativo", BAS)
DA("Processo administrativo – delegação de competência", "média",
   "O superintendente de um órgão federal delegou a um chefe de divisão, sem relação de subordinação com ele, competência para autorizar viagens a serviço. À luz da Lei nº 9.784/1999, a delegação é",
   "possível, ainda que não haja subordinação hierárquica, e as decisões tomadas consideram-se editadas pelo delegado.",
   ["nula, porque a delegação pressupõe subordinação hierárquica entre delegante e delegado.",
    "possível, ainda que não haja subordinação hierárquica, e as decisões tomadas consideram-se editadas pelo delegante.",
    "possível, mas irrevogável até o término do prazo fixado no ato de delegação.",
    "possível também para a decisão de recursos administrativos, desde que publicada em meio oficial."],
   "O art. 12 admite delegação a órgão ou titular não subordinado, quando conveniente. Pelo art. 14, § 3º, as decisões por delegação mencionam essa qualidade e consideram-se editadas pelo delegado. O ato é revogável a qualquer tempo (art. 14, § 2º), e não se delegam atos normativos, decisão de recursos e matérias de competência exclusiva (art. 13).",
   "Lei nº 9.784/1999, arts. 12 a 14")
DA("Improbidade administrativa", "difícil",
   "Um servidor, por negligência na conferência de documentos, permitiu o pagamento em duplicidade a um fornecedor, o que causou prejuízo ao erário. Não se provou intenção de beneficiar o fornecedor. Conforme a Lei nº 8.429/1992, com a redação atual, a conduta",
   "não configura improbidade, que exige dolo, mas pode gerar ressarcimento e punição disciplinar.",
   ["configura improbidade por lesão ao erário, modalidade que admite a forma culposa.",
    "configura improbidade por lesão ao erário, se a negligência for qualificada como culpa grave.",
    "configura improbidade por violação de princípios, porque a eficiência foi descumprida.",
    "não configura improbidade administrativa, o que afasta também o dever de ressarcir o dano."],
   "A Lei nº 14.230/2021 passou a exigir dolo em todas as modalidades (art. 1º, §§ 1º a 3º), definido como vontade livre e consciente de alcançar o resultado ilícito. A forma culposa, inclusive a culpa grave, deixou de existir para esse fim. A conduta ainda pode gerar ressarcimento e punição disciplinar, por serem instâncias independentes.",
   "Lei nº 8.429/1992, art. 1º, §§ 1º a 3º, e art. 10 (redação da Lei nº 14.230/2021)")
DA("Anulação e decadência administrativa", "difícil",
   "Em 2019, a Administração Federal concedeu gratificação a uma servidora, que a recebeu de boa-fé, em parcelas mensais. O primeiro pagamento ocorreu em março de 2019. Em outubro de 2025, sem ter havido antes qualquer medida de impugnação, a Administração concluiu que a concessão fora ilegal. Conforme a Lei nº 9.784/1999, o direito de anular o ato",
   "decaiu, pois transcorreram mais de cinco anos do primeiro pagamento, recebido de boa-fé.",
   ["não decaiu, pois, em atos de efeitos patrimoniais contínuos, o prazo se renova a cada pagamento.",
    "não decaiu, pois atos ilegais podem ser anulados a qualquer tempo, em razão do poder de autotutela.",
    "decaiu, pois transcorreram mais de cinco anos da ciência da ilegalidade pela Administração.",
    "não decaiu, pois o prazo de cinco anos só se aplica à revogação de atos, e não à anulação."],
   "O art. 54 fixa em cinco anos o prazo para anular atos com efeitos favoráveis ao destinatário, salvo comprovada má-fé. Se os efeitos patrimoniais são contínuos, conta-se da percepção do primeiro pagamento (§ 1º): março de 2019 a março de 2024. A decadência limita a autotutela e não depende da ciência da ilegalidade.",
   "Lei nº 9.784/1999, art. 54, caput e §§ 1º e 2º")
DA("Contratos administrativos – alteração unilateral", "difícil",
   "Contrato para reforma de edifício público, regido pela Lei nº 14.133/2021, tem valor inicial atualizado de R$ 10 milhões. Por fato superveniente, a Administração pretende alterá-lo unilateralmente. Quanto aos limites, o contratado é obrigado a aceitar, nas mesmas condições,",
   "acréscimos de até R$ 5 milhões e supressões de até R$ 2,5 milhões.",
   ["acréscimos de até R$ 2,5 milhões e supressões de até R$ 2,5 milhões.",
    "acréscimos de até R$ 5 milhões e supressões de até R$ 5 milhões.",
    "acréscimos de até R$ 2,5 milhões e supressões de até R$ 5 milhões.",
    "quaisquer acréscimos ou supressões, desde que mantido o equilíbrio econômico-financeiro."],
   "O art. 125 obriga o contratado a aceitar acréscimos ou supressões de até 25% do valor inicial atualizado. Na reforma de edifício ou de equipamento, o limite sobe para 50%, mas só para os acréscimos. As supressões continuam em 25%.",
   "Lei nº 14.133/2021, art. 125")
DA("Processo administrativo disciplinar – prescrição", "difícil",
   "Segundo a Lei nº 8.112/1990 e a jurisprudência do Superior Tribunal de Justiça, a prescrição da ação disciplinar quanto à infração punível com demissão que não constitua crime",
   "tem prazo de cinco anos, contado do conhecimento do fato, e volta a correr por inteiro 140 dias após a interrupção.",
   ["tem prazo de cinco anos, contado da data em que o fato foi praticado, e fica suspensa até a decisão final do processo.",
    "tem prazo de dois anos, contado da data em que o fato se tornou conhecido, e não se interrompe.",
    "tem prazo de cinco anos, contado da data em que o fato se tornou conhecido, e a interrupção perdura, sem limite, até a decisão final.",
    "tem prazo de 180 dias, contado da data em que o fato se tornou conhecido, e se interrompe uma única vez."],
   "O art. 142 fixa cinco anos para infrações puníveis com demissão, dois anos para suspensão e 180 dias para advertência, contados do conhecimento do fato. A abertura de sindicância ou PAD interrompe o prazo. Pela Súmula 635 do STJ, ele volta a fluir por inteiro após 140 dias da interrupção.",
   "Lei nº 8.112/1990, art. 142; STJ, Súmula 635")
DA("Responsabilidade civil do Estado", "média",
   "Servidor público, no exercício da função, causou dano a particular ao conduzir viatura oficial. O particular pretende obter reparação. Conforme a tese fixada pelo Supremo Tribunal Federal, a ação de indenização deve ser proposta",
   "contra o ente público, que terá regresso se houver dolo ou culpa.",
   ["contra o servidor e o ente público, em litisconsórcio necessário.",
    "contra o servidor, com responsabilidade subsidiária do ente público.",
    "contra o servidor ou contra o ente público, à escolha do particular.",
    "contra o ente público, que responde somente se provada a culpa do servidor."],
   "No Tema 940 (RE 1.027.633), o STF firmou que a ação deve ser proposta contra o Estado ou a pessoa jurídica prestadora de serviço público, sendo parte ilegítima o autor do ato, assegurado o regresso por dolo ou culpa (dupla garantia). A responsabilidade do ente é objetiva (CF, art. 37, § 6º).",
   "CF, art. 37, § 6º; STF, Tema 940")
DA("Proteção de dados pessoais – LGPD", "difícil",
   "Órgão público federal pretende tratar, de forma compartilhada com outro órgão federal, dados pessoais sensíveis de cidadãos necessários à execução de política pública prevista em lei. De acordo com a Lei nº 13.709/2018, o tratamento",
   "pode ocorrer sem o consentimento do titular, se for indispensável à política pública prevista em lei.",
   ["depende sempre do consentimento específico e destacado do titular, por se tratar de dado sensível.",
    "pode ocorrer sem o consentimento do titular, com fundamento no legítimo interesse do controlador.",
    "não se sujeita à lei, que não se aplica ao tratamento realizado por pessoas jurídicas de direito público.",
    "depende de autorização prévia da Autoridade Nacional de Proteção de Dados para cada operação."],
   "O art. 11, II, b, dispensa o consentimento no tratamento compartilhado de dados necessários à execução, pela Administração, de políticas públicas previstas em leis ou regulamentos; nesse caso, dá-se publicidade à dispensa (§ 2º). O legítimo interesse (art. 7º, IX) não consta entre as bases para dados sensíveis. A lei se aplica ao Poder Público (arts. 23 e seguintes).",
   "Lei nº 13.709/2018, arts. 11, II, b e § 2º, e 23")
DA("Atos administrativos – convalidação", "média",
   "Constatou-se que um ato administrativo vinculado foi praticado por agente incompetente, em matéria que não é de competência exclusiva. Não houve lesão ao interesse público nem prejuízo a terceiros. O ato",
   "pode ser convalidado pela autoridade competente, com efeitos retroativos.",
   ["deve ser revogado, porque o vício de competência torna o ato inoportuno.",
    "é insanável, porque o vício de competência não admite convalidação em nenhuma hipótese.",
    "pode ser convalidado, com efeitos apenas a partir da data da ratificação.",
    "é inexistente e dispensa declaração de nulidade."],
   "São sanáveis os vícios de competência, quando ela não é exclusiva, e de forma, quando não é essencial. O art. 55 da Lei nº 9.784/1999 autoriza convalidar atos com defeitos sanáveis se não houver lesão ao interesse público nem prejuízo a terceiros. Os efeitos retroagem (ex tunc). Revogação trata de conveniência e oportunidade, não de ilegalidade.",
   "Lei nº 9.784/1999, art. 55")

AG = Materia("Administração Geral e Pública e Finanças Públicas", BAS)
AG("Gestão de riscos", "média",
   "Ao mapear os riscos de um terminal de cargas, a equipe decidiu manter a operação e contratar seguro que cobre os prejuízos com avarias. Essa resposta ao risco é classificada como",
   "compartilhar, porque um terceiro passa a suportar parte do impacto.",
   ["evitar, porque a causa do risco deixa de existir.",
    "aceitar, porque a operação continua sem alteração.",
    "mitigar, porque o seguro reduz a probabilidade de ocorrência das avarias.",
    "explorar, porque a organização tira proveito da incerteza."],
   "No seguro, o impacto financeiro é transferido, no todo ou em parte, à seguradora. A probabilidade de avaria não muda, e por isso não é mitigação da causa. Evitar seria descontinuar a atividade. Aceitar seria não adotar providência. Explorar é resposta a oportunidades.",
   "Gestão de riscos – respostas ao risco")
AG("Governança pública", "difícil",
   "Em um órgão federal, o comitê de governança definiu prioridades estratégicas e passou a acompanhar indicadores para verificar se os resultados atendiam às partes interessadas. A execução dos planos ficou a cargo das áreas técnicas. Considerando a distinção entre governança e gestão, as atividades do comitê correspondem às funções de",
   "avaliar, direcionar e monitorar, próprias da governança.",
   ["planejar, executar e controlar, próprias da gestão.",
    "planejar, organizar, dirigir e controlar, próprias da governança.",
    "avaliar, direcionar e monitorar, próprias da gestão.",
    "executar, controlar e agir, próprias da governança."],
   "Governança avalia, direciona e monitora a gestão. Gestão planeja, executa, controla e age para cumprir o direcionamento. No caso, o comitê define prioridades e monitora resultados, e a execução cabe às áreas técnicas. Os distratores trocam os conjuntos de funções ou a quem pertencem.",
   "Governança pública – Decreto nº 9.203/2017 e referencial do TCU")
AG("Gestão de processos – BPM", "média",
   "Uma equipe concluiu o mapeamento da situação atual (as is) do processo de restituição e identificou retrabalho e gargalos. Seguindo o ciclo de gerenciamento de processos de negócio, a etapa seguinte é",
   "analisar as causas das falhas e desenhar o processo futuro (to be).",
   ["automatizar imediatamente o processo atual, para eliminar os gargalos com tecnologia.",
    "encerrar o ciclo, já que o objetivo do BPM é documentar os processos existentes.",
    "medir o desempenho do processo futuro, para depois decidir como desenhá-lo.",
    "redesenhar a estrutura hierárquica, porque o BPM se organiza por departamentos."],
   "Depois do as is vêm a análise e o desenho do to be, e só então a implementação, o monitoramento e o refinamento. Automatizar o processo atual consolida as falhas. O BPM é contínuo, não se limita a documentar, e olha o processo de ponta a ponta, atravessando os departamentos.",
   "BPM – ciclo de vida dos processos de negócio")
AG("Evolução da Administração Pública", "difícil",
   "Determinada reforma administrativa buscou transferir o controle do processo para o controle de resultados, ampliar a autonomia do gestor e tratar o cidadão como cliente, sem abandonar o concurso público e a avaliação de desempenho. Essas características permitem associá-la ao modelo",
   "gerencial, que se apoia no burocrático e conserva alguns de seus princípios.",
   ["burocrático, porque a manutenção do concurso público é incompatível com os demais modelos.",
    "patrimonial, porque a autonomia do gestor permite confundir o patrimônio público com o privado.",
    "gerencial, que rompe integralmente com o burocrático e elimina os controles formais.",
    "burocrático, porque o controle de resultados é o seu traço distintivo."],
   "O modelo gerencial, ligado à Nova Gestão Pública, apoia-se no burocrático, do qual conserva, com flexibilidade, a admissão por mérito e a avaliação de desempenho. A diferença central está no controle, que passa dos processos para os resultados. Dizer que rompe integralmente com o burocrático é o erro clássico.",
   "Modelos de administração pública – Plano Diretor de 1995 e NPM")
AG("Ciclo de políticas públicas", "média",
   "Um problema antigo só passou a receber atenção do governo depois de um acidente de grande repercussão, que coincidiu com a existência de uma proposta técnica já elaborada e com um ambiente político favorável. Essa descrição refere-se à fase de",
   "formação da agenda, na qual convergem problemas, soluções e política.",
   ["formulação, na qual se escolhe a alternativa que será executada.",
    "implementação, na qual os atores transformam a decisão em ações concretas.",
    "avaliação ex post, na qual se medem os efeitos do acidente sobre a política.",
    "monitoramento, na qual se acompanham os indicadores do problema."],
   "O enunciado descreve o modelo dos fluxos múltiplos, de Kingdon: quando problemas, soluções e política convergem, abre-se uma janela de oportunidade e o tema entra na agenda. As demais fases são posteriores.",
   "Ciclo de políticas públicas – formação da agenda (Kingdon)")
AG("Liderança situacional", "difícil",
   "De acordo com o modelo de liderança situacional de Hersey e Blanchard, um gestor que coordena um analista com alta capacidade técnica, mas inseguro para assumir a tarefa, deve adotar preferencialmente o estilo",
   "participativo, com muito apoio e pouca direção.",
   ["diretivo, com muita direção e pouco apoio.",
    "persuasivo, com muita direção e muito apoio.",
    "delegador, com pouca direção e pouco apoio.",
    "autocrático, com decisão centralizada e supervisão constante."],
   "O estilo depende da maturidade do liderado. Quem é capaz, mas está inseguro ou pouco disposto (M3), precisa de apoio e não de instrução: estilo participativo (E3). Direção é para quem não é capaz e está inseguro (M1), persuasão para quem não é capaz mas está disposto (M2), e delegação para quem é capaz e seguro (M4).",
   "Liderança situacional – Hersey e Blanchard")
AG("Funções econômicas do Estado", "média",
   "O governo decidiu custear diretamente um sistema de sinalização náutica, porque o consumo por um usuário não reduz o dos demais e não é viável excluir quem não paga. Nesse caso, a atuação estatal corresponde à função",
   "alocativa, voltada ao fornecimento de bens que o mercado não oferta adequadamente.",
   ["distributiva, voltada a corrigir desigualdades na repartição da renda.",
    "estabilizadora, voltada a manter o nível de emprego e a estabilidade de preços.",
    "reguladora, voltada a limitar o poder de mercado dos agentes privados.",
    "distributiva, voltada a transferir recursos dos usuários para os não usuários."],
   "Não rivalidade e não exclusão caracterizam o bem público puro, uma falha de mercado. Supri-lo é função alocativa. A distributiva ajusta a renda (transferências, progressividade), e a estabilizadora cuida de emprego, preços e crescimento.",
   "Finanças públicas – funções alocativa, distributiva e estabilizadora (Musgrave)")
AG("Ingressos e receitas públicas", "difícil",
   """Considere os seguintes ingressos nos cofres públicos:

I. Aluguel de imóvel da União cedido a empresa privada.
II. Multa aplicada por infração à legislação aduaneira.
III. Caução em dinheiro prestada por licitante, a ser devolvida ao final do contrato.

Quanto à natureza, os ingressos I, II e III são, respectivamente,""",
   "receita originária, receita derivada e ingresso extraorçamentário.",
   ["receita derivada, receita originária e ingresso extraorçamentário.",
    "receita originária, receita originária e receita derivada.",
    "receita derivada, receita derivada e receita originária.",
    "receita originária, receita derivada e receita orçamentária de capital."],
   "Aluguel vem da exploração do patrimônio, em relação de coordenação: receita originária. Multa decorre do poder de império: receita derivada, embora não seja tributo. A caução será devolvida, não integra em definitivo o patrimônio público e é ingresso extraorçamentário.",
   "Classificação das receitas públicas – originárias, derivadas e extraorçamentárias")

FD = Materia("Fluência em Dados", BAS)
db = sqlite3.connect(":memory:")
db.executescript("create table decl(id int, canal text, valor int);insert into decl values (1,'verde',100),(2,NULL,200),(3,'amarelo',300),(4,'vermelho',NULL),(5,NULL,500),(6,'verde',NULL);")
r = db.execute("select count(*), count(valor) from decl where canal <> 'verde'").fetchone()
assert r == (2, 1)
r2 = db.execute("select count(*), count(valor) from decl where canal <> 'verde' or canal is null").fetchone()
FD("SQL – valores nulos", "difícil",
   """A tabela DECL tem as linhas a seguir (id, canal, valor), em que NULL indica valor nulo:

(1, 'verde', 100)
(2, NULL, 200)
(3, 'amarelo', 300)
(4, 'vermelho', NULL)
(5, NULL, 500)
(6, 'verde', NULL)

O resultado do comando SELECT COUNT(*), COUNT(valor) FROM DECL WHERE canal <> 'verde' é""",
   f"{r[0]} e {r[1]}.", [f"{r2[0]} e {r2[1]}.", "4 e 4.", "2 e 2.", "6 e 4."],
   "A comparação com NULL resulta em desconhecido, e o WHERE só mantém o que é verdadeiro. Por isso as linhas 2 e 5 ficam de fora e restam a 3 e a 4: COUNT(*) = 2. COUNT(valor) ignora nulos, e a linha 4 tem valor nulo: resultado 1. Para incluir os nulos seria preciso acrescentar OR canal IS NULL.",
   "SQL – lógica de três valores e funções de agregação")
db.executescript("create table emp(id int);insert into emp values (1),(2),(3),(4);create table auto(emp int, multa int);insert into auto values (1,10),(1,20),(3,30),(5,40);")
n1 = db.execute("select count(*) from emp left join auto on emp.id=auto.emp").fetchone()[0]
n2 = db.execute("select count(*) from emp join auto on emp.id=auto.emp").fetchone()[0]
c, d = nums(n1, [n2, 4, 6, 16, 8], lambda x: br(x) + " linhas.")
FD("SQL – junções", "difícil",
   """A tabela EMP tem a coluna id com os valores 1, 2, 3 e 4. A tabela AUTO tem as colunas emp e multa, com as linhas (1, 10), (1, 20), (3, 30) e (5, 40). O comando

SELECT * FROM EMP LEFT JOIN AUTO ON EMP.id = AUTO.emp

retorna""",
   c, d, f"A empresa 1 combina com duas linhas; a 3, com uma; a 2 e a 4 não têm par, mas são mantidas pelo LEFT JOIN com nulos: 2 + 1 + 1 + 1 = {n1} linhas. A autuação da empresa 5 não aparece, porque a tabela preservada é a da esquerda. O INNER JOIN retornaria {n2} linhas.",
   "SQL – LEFT JOIN")
x = [n ** 2 for n in range(1, 10) if n % 3 != 0]
saida = x[1:-1:2]
FD("Python – listas e fatiamento", "difícil",
   """Considere o código em Python:

x = [n**2 for n in range(1, 10) if n % 3 != 0]
print(x[1:-1:2])

A saída é""",
   str(saida), [str(x[1::2]), str(x[1:-1]), str(x[0:-1:2]), str([n ** 2 for n in range(1, 11) if n % 3 != 0][2:-1:2])],
   f"range(1, 10) vai de 1 a 9. Sem os múltiplos de 3 restam 1, 2, 4, 5, 7 e 8, e os quadrados são {x}. A fatia começa no índice 1, para antes do último elemento e avança de 2 em 2: {saida}. Esquecer que o limite final é excluído leva a {x[1::2]}.",
   "Python – compreensão de listas, range e slicing")
tp, fp, fn, tn = 60, 40, 20, 880
prec, rec, acc = tp / (tp + fp), tp / (tp + fn), (tp + tn) / 1000
FD("Aprendizado de máquina – métricas", "difícil",
   f"Um modelo de detecção de fraude foi testado em 1.000 declarações. Das 80 fraudulentas, identificou corretamente {tp}. Das 920 regulares, classificou {fp} como fraudulentas. A precisão (precision), a revocação (recall) e a acurácia do modelo são, respectivamente,",
   "60%, 75% e 94%.", ["75%, 60% e 94%.", "60%, 75% e 88%.", "94%, 75% e 60%.", "75%, 94% e 60%."],
   f"VP = 60, FN = 20, FP = 40, VN = 880. Precisão = 60 ÷ 100 = {br(prec*100)}%. Revocação = 60 ÷ 80 = {br(rec*100)}%. Acurácia = 940 ÷ 1.000 = {br(acc*100)}%. A acurácia alta engana em bases desbalanceadas: um modelo que dissesse \"regular\" para tudo teria 92%.",
   "Matriz de confusão – precisão, revocação e acurácia")
assert (prec, rec, acc) == (.6, .75, .94)
FD("Aprendizado de máquina – sobreajuste", "média",
   "Um modelo de classificação de risco obteve 99% de acerto nos dados de treinamento e 71% em dados novos. O diagnóstico mais provável e uma providência adequada são, respectivamente,",
   "sobreajuste (overfitting) e uso de regularização ou de um modelo mais simples, com validação cruzada.",
   ["subajuste (underfitting) e aumento da complexidade do modelo.",
    "sobreajuste (overfitting) e aumento do número de parâmetros do modelo.",
    "subajuste (underfitting) e redução da quantidade de dados de treinamento.",
    "vazamento de dados e inclusão dos dados novos no conjunto de treinamento, seguida de novo teste com os mesmos dados."],
   "Desempenho muito melhor no treino do que em dados novos indica que o modelo memorizou particularidades do treino: sobreajuste. Regularização, simplificação, mais dados e validação cruzada ajudam. Aumentar parâmetros agrava o problema. No subajuste, o desempenho é ruim também no treino.",
   "Aprendizado de máquina – viés, variância e regularização")
FD("Governança de dados", "média",
   "Em um órgão, uma área central define padrões, políticas e catálogo de dados, enquanto cada unidade de negócio responde pela gestão e pela qualidade dos dados do seu domínio. Esse arranjo corresponde à governança de dados",
   "federada.", ["centralizada.", "descentralizada, sem coordenação.", "terceirizada.", "transacional."],
   "Na governança federada, o núcleo central fixa diretrizes comuns e os domínios têm autonomia para executá-las. Na centralizada, a mesma equipe define e executa. Na descentralizada, cada unidade define suas próprias regras. Terceirizada e transacional não são modelos de governança de dados previstos no edital.",
   "Governança de dados – tipos")
FD("Criptografia e assinatura digital", "difícil",
   "Ana envia a Bruno um documento assinado digitalmente, sem necessidade de sigilo. Em um esquema de chaves assimétricas, para assinar e para verificar a assinatura são usadas, respectivamente,",
   "a chave privada de Ana, aplicada sobre o resumo (hash) do documento, e a chave pública de Ana.",
   ["a chave pública de Bruno, aplicada sobre o documento, e a chave privada de Bruno.",
    "a chave pública de Ana, aplicada sobre o resumo (hash) do documento, e a chave privada de Ana.",
    "a chave privada de Bruno, aplicada sobre o documento, e a chave pública de Ana.",
    "uma chave secreta compartilhada por ambos, usada nas duas operações."],
   "Só Ana tem a sua chave privada, e isso garante autenticidade e não repúdio. Qualquer pessoa confere com a chave pública dela, e o hash garante a integridade. Usar a chave pública de Bruno para cifrar e a privada de Bruno para decifrar garante sigilo, que não é o objetivo no caso.",
   "Criptografia assimétrica e assinatura digital")
FD("Bancos de dados não relacionais", "média",
   "Um sistema precisa representar empresas, sócios e endereços e responder rapidamente a consultas como \"quais empresas estão ligadas entre si por uma cadeia de até quatro vínculos societários\". O tipo de banco NoSQL mais adequado é o",
   "orientado a grafos.", ["orientado a documentos.", "chave-valor.", "orientado a colunas.", "de séries temporais."],
   "Consultas que percorrem relacionamentos em vários níveis são o ponto forte dos grafos, com nós e arestas. Documentos servem a registros semiestruturados; chave-valor, a acesso direto por chave; colunas, a agregações em grande volume; séries temporais, a medições ao longo do tempo.",
   "NoSQL – modelos de armazenamento")
FD("Inteligência artificial generativa", "difícil",
   "Um servidor pediu a um modelo de linguagem de grande escala a relação de decisões administrativas sobre um tema. O texto obtido era fluente, mas citava acórdãos inexistentes. Sobre o episódio, é correto afirmar que",
   "o modelo gera sequências prováveis de palavras, sem garantia de correspondência com os fatos.",
   ["a falha indica que o modelo foi treinado sem dados jurídicos e não ocorreria com um modelo maior.",
    "a citação de documentos inexistentes decorre de ataque externo do tipo phishing contra o modelo.",
    "a responsabilidade pelo conteúdo é do modelo, o que dispensa o servidor de revisá-lo.",
    "reduzir a zero o parâmetro de temperatura elimina a possibilidade de informações falsas."],
   "É a alucinação: a resposta é plausível, mas falsa, porque o modelo é probabilístico e não consulta necessariamente uma base de fatos. Modelos maiores também alucinam, e a temperatura zero só reduz a variação das respostas. A supervisão humana e a responsabilidade do agente público permanecem.",
   "IA generativa – alucinação e supervisão humana")
FD("Versionamento de código – Git", "média",
   "Dois analistas trabalham no mesmo repositório Git. Um deles concluiu alterações em um ramo (branch) próprio, já registradas em commits locais, e quer disponibilizá-las no servidor remoto, sem ainda incorporá-las ao ramo principal. O comando adequado é",
   "git push, indicando o ramo em que trabalhou.",
   ["git commit, indicando o ramo principal.", "git merge, indicando o ramo principal.", "git pull, indicando o ramo em que trabalhou.", "git clone, indicando o endereço do repositório."],
   "git push envia ao repositório remoto os commits locais do ramo. git commit só registra localmente. git merge une históricos, o que ainda não se deseja. git pull traz as alterações do remoto. git clone cria uma cópia local do repositório.",
   "Versionamento – comandos do Git")
