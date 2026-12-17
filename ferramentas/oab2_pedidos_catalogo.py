"""Catálogo do que se pode pedir em cada uma das 14 peças da 2ª fase OAB (Direito Constitucional),
com o artigo de lei que fundamenta cada pedido. É a lista "Pedidos — grife de verde" da aba Vade Mecum.

Cada item: r = referências [norma, artigo, detalhe]; p = o que pedir; t = 'atencao' quando o
dispositivo é um limite ou um requisito (não é algo a pedir, mas convém grifar junto com os pedidos);
t = 'invalido' quando o dispositivo foi declarado inconstitucional (não grifar: só um aviso).
Textos conferidos no Portal da Legislação do Planalto (versão compilada) em 16/12/2026; arts. 7º, § 2º, e 22, § 2º,
da Lei nº 12.016/2009 declarados inconstitucionais na ADI 4.296 (STF, 09/06/2021).
"""

L9868 = 'Lei nº 9.868/1999'
L9882 = 'Lei nº 9.882/1999'
L12016 = 'Lei nº 12.016/2009'
L13300 = 'Lei nº 13.300/2016'
L9507 = 'Lei nº 9.507/1997'
L7347 = 'Lei nº 7.347/1985'
L4717 = 'Lei nº 4.717/1965'
L11417 = 'Lei nº 11.417/2006'
L8038 = 'Lei nº 8.038/1990'
CF = 'CRFB/88'


def i(r, p, t=None):
    d = {'r': r, 'p': p}
    if t:
        d['t'] = t
    return d


MS_COMUM = [
    i([[L12016, '7º', 'III']], 'Liminar para suspender o ato impugnado (fundamento relevante e risco de ineficácia da medida).'),
    i([[L12016, '7º', '§ 2º']], 'Proibição de liminar (compensação tributária, mercadorias do exterior, servidores) declarada inconstitucional pelo STF na ADI 4.296: não impede pedir a liminar.', 'invalido'),
    i([[L12016, '7º', 'I']], 'Notificação da autoridade coatora para prestar informações em 10 dias.'),
    i([[L12016, '7º', 'II']], 'Ciência ao órgão de representação judicial da pessoa jurídica interessada, para que, querendo, ingresse no feito.'),
    i([[L12016, '6º', '§ 1º']], 'Exibição de documento que esteja em poder de repartição, autoridade ou terceiro que se recuse a fornecê-lo.'),
    i([[L12016, '12', '']], 'Oitiva do Ministério Público (10 dias).'),
    i([[CF, '5º', 'LXIX'], [L12016, '1º', '']], 'Ao final, concessão da segurança, confirmando a liminar, para anular o ato ou determinar a providência.'),
    i([[L12016, '14', '§ 4º']], 'Se o impetrante for servidor: pagamento das parcelas vencidas a partir do ajuizamento da inicial.'),
    i([[L12016, '25', '']], 'Não cabe condenação em honorários advocatícios: não peça honorários.', 'atencao'),
]

MI_COMUM = [
    i([[L13300, '5º', 'I']], 'Notificação do impetrado para prestar informações em 10 dias.'),
    i([[L13300, '5º', 'II']], 'Ciência ao órgão de representação judicial da pessoa jurídica interessada, para que, querendo, ingresse no feito.'),
    i([[L13300, '4º', '§ 2º']], 'Exibição de documento que esteja em poder de órgão, autoridade ou terceiro que se recuse a fornecê-lo.'),
    i([[L13300, '7º', '']], 'Oitiva do Ministério Público (10 dias).'),
    i([[L13300, '8º', 'I']], 'Reconhecida a mora, fixação de prazo razoável para o impetrado editar a norma regulamentadora.'),
    i([[L13300, '8º', 'II']], 'Estabelecimento das condições para o exercício do direito (ou para promover ação própria), se a mora não for suprida no prazo.'),
    i([[L13300, '8º', 'parágrafo único']], 'Dispensa da fixação de prazo, se o impetrado já descumpriu prazo dado em mandado de injunção anterior.'),
    i([[L13300, '9º', '§ 1º']], 'Eficácia ultra partes ou erga omnes, quando for inerente ou indispensável ao exercício do direito.'),
    i([], 'Não peça liminar: o STF não admite medida liminar em mandado de injunção.', 'atencao'),
]

CPC_COMUM = [
    i([['CPC', '319', 'VI']], 'Produção de todas as provas admitidas em direito.'),
    i([['CPC', '319', 'VII']], 'Opção pela realização (ou não) de audiência de conciliação ou de mediação.'),
]

CATALOGO = {
    'Ação Direta de Inconstitucionalidade (ADI)': [
        i([[L9868, '10', '']], 'Medida cautelar para suspender a eficácia da norma impugnada até o julgamento final (maioria absoluta).'),
        i([[L9868, '10', '§ 3º']], 'Em caso de excepcional urgência, cautelar sem a audiência prévia dos órgãos que editaram a norma.'),
        i([[L9868, '11', '§ 1º']], 'Eficácia retroativa (ex tunc) da cautelar, se necessário — a regra é ex nunc.'),
        i([[L9868, '11', '§ 2º']], 'Afastar a volta da legislação anterior (efeito repristinatório), se ela também for inconstitucional.'),
        i([[L9868, '12', '']], 'Adoção do rito abreviado, com julgamento definitivo da ação.'),
        i([[L9868, '6º', '']], 'Pedido de informações ao órgão ou autoridade de que emanou a norma (30 dias).'),
        i([[L9868, '8º', ''], [CF, '103', '§ 3º']], 'Citação do Advogado-Geral da União para defender a norma impugnada.'),
        i([[L9868, '8º', ''], [CF, '103', '§ 1º']], 'Oitiva do Procurador-Geral da República.'),
        i([[L9868, '9º', '§ 1º']], 'Se houver matéria de fato: requisição de informações, perícia ou audiência pública.'),
        i([[L9868, '24', ''], [L9868, '28', 'parágrafo único'], [CF, '102', '§ 2º']], 'Ao final, procedência para declarar a inconstitucionalidade, com eficácia contra todos e efeito vinculante.'),
        i([[L9868, '28', 'parágrafo único']], 'Pedido subsidiário: interpretação conforme a Constituição ou declaração parcial de inconstitucionalidade sem redução de texto.'),
        i([[L9868, '27', '']], 'Se pertinente, modulação dos efeitos da declaração (dois terços dos membros).'),
        i([[L9868, '3º', 'parágrafo único']], 'Juntada da procuração com poderes específicos e da cópia da norma impugnada.'),
    ],
    'Ação Declaratória de Constitucionalidade (ADC)': [
        i([[L9868, '21', '']], 'Medida cautelar para que juízes e tribunais suspendam o julgamento dos processos que envolvam a aplicação da norma até o julgamento final (maioria absoluta).'),
        i([[L9868, '21', 'parágrafo único']], 'Publicação da parte dispositiva da cautelar; o Tribunal julga a ação em 180 dias.'),
        i([[L9868, '19', ''], [CF, '103', '§ 1º']], 'Oitiva do Procurador-Geral da República (15 dias). Na ADC não há citação do AGU nem pedido de informações.'),
        i([[L9868, '20', '§ 1º']], 'Se houver matéria de fato: requisição de informações, perícia ou audiência pública.'),
        i([[L9868, '14', 'III']], 'Demonstrar a existência de controvérsia judicial relevante sobre a aplicação da norma.', 'atencao'),
        i([[L9868, '24', ''], [L9868, '28', 'parágrafo único'], [CF, '102', '§ 2º']], 'Ao final, procedência para declarar a constitucionalidade, com eficácia contra todos e efeito vinculante.'),
        i([[L9868, '14', 'parágrafo único']], 'Juntada da procuração e das cópias do ato normativo e dos documentos que comprovam a controvérsia.'),
    ],
    'Ação Direta de Inconstitucionalidade por Omissão (ADO)': [
        i([[L9868, '12-F', '']], 'Medida cautelar em caso de excepcional urgência e relevância (maioria absoluta).'),
        i([[L9868, '12-F', '§ 1º']], 'Conteúdo da cautelar: suspender a aplicação da norma (omissão parcial), suspender processos judiciais ou procedimentos administrativos, ou outra providência.'),
        i([[L9868, '12-E', ''], [L9868, '6º', '']], 'Pedido de informações aos órgãos ou autoridades responsáveis pela omissão.'),
        i([[L9868, '12-E', '§ 2º']], 'Manifestação do Advogado-Geral da União (o relator pode solicitar, em 15 dias).'),
        i([[L9868, '12-E', '§ 3º'], [CF, '103', '§ 1º']], 'Oitiva do Procurador-Geral da República (quando não for o autor).'),
        i([[L9868, '12-H', ''], [CF, '103', '§ 2º']], 'Ao final, procedência para declarar a omissão inconstitucional e dar ciência ao Poder competente para a adoção das providências.'),
        i([[L9868, '12-H', '§ 1º']], 'Se a omissão for de órgão administrativo: providências em 30 dias ou em prazo razoável fixado pelo Tribunal.'),
        i([[L9868, '12-B', 'parágrafo único']], 'Juntada da procuração e dos documentos que comprovam a omissão.'),
    ],
    'Arguição de Descumprimento de Preceito Fundamental (ADPF)': [
        i([[L9882, '5º', '']], 'Medida liminar (maioria absoluta).'),
        i([[L9882, '5º', '§ 1º']], 'Em extrema urgência, perigo de lesão grave ou recesso: liminar pelo relator, ad referendum do Pleno.'),
        i([[L9882, '5º', '§ 3º']], 'Conteúdo da liminar: suspender processos ou efeitos de decisões judiciais (salvo coisa julgada) ou outra medida relacionada.'),
        i([[L9882, '5º', '§ 2º']], 'Oitiva prévia das autoridades responsáveis, do AGU ou do PGR (5 dias), a critério do relator.'),
        i([[L9882, '6º', '']], 'Pedido de informações às autoridades responsáveis pelo ato (10 dias).'),
        i([[L9882, '6º', '§ 1º']], 'Se necessário: oitiva das partes, perícia ou audiência pública.'),
        i([[L9882, '7º', 'parágrafo único'], [CF, '103', '§ 1º']], 'Vista ao Ministério Público (PGR), quando não for o autor (5 dias).'),
        i([[L9882, '10', '']], 'Ao final, procedência para reconhecer o descumprimento e fixar as condições e o modo de interpretação e aplicação do preceito fundamental.'),
        i([[L9882, '10', '§ 3º'], [CF, '102', '§ 1º']], 'Eficácia contra todos e efeito vinculante.'),
        i([[L9882, '11', '']], 'Se pertinente, modulação dos efeitos (dois terços dos membros).'),
        i([[L9882, '3º', 'parágrafo único']], 'Juntada da procuração e das cópias do ato questionado e dos documentos que comprovam a violação.'),
    ],
    'Mandado de Segurança individual': MS_COMUM,
    'Mandado de Segurança coletivo': [
        MS_COMUM[0],
        i([[L12016, '22', '§ 2º']], 'Exigência de ouvir a pessoa jurídica em 72 horas antes da liminar no coletivo declarada inconstitucional pelo STF na ADI 4.296: pode pedir a liminar direto.', 'invalido'),
        *MS_COMUM[1:7],
        i([[L12016, '22', '']], 'A coisa julgada alcança os membros do grupo ou categoria substituídos pelo impetrante.'),
        *MS_COMUM[7:],
    ],
    'Mandado de Injunção individual': MI_COMUM,
    'Mandado de Injunção coletivo': [
        *MI_COMUM,
        i([[L13300, '13', '']], 'A coisa julgada alcança os integrantes da coletividade, grupo, classe ou categoria substituídos.'),
    ],
    'Habeas Data': [
        i([[L9507, '7º', 'I']], 'Para conhecer informações sobre o impetrante em registros ou bancos de dados públicos.'),
        i([[L9507, '7º', 'II']], 'Para retificar dados.'),
        i([[L9507, '7º', 'III']], 'Para anotar contestação ou explicação sobre dado verdadeiro, mas justificável.'),
        i([[L9507, '9º', '']], 'Notificação do coator para prestar informações em 10 dias.'),
        i([[L9507, '12', '']], 'Oitiva do Ministério Público (5 dias).'),
        i([[L9507, '13', 'I']], 'Ao final, procedência, marcando data e horário para o coator apresentar as informações ao impetrante.'),
        i([[L9507, '13', 'II']], 'Ao final, procedência, marcando data e horário para o coator apresentar em juízo a prova da retificação ou da anotação.'),
        i([[L9507, '14', '']], 'Comunicação da decisão ao coator pelo meio que o impetrante requerer.'),
        i([[L9507, '19', '']], 'Prioridade de tramitação.'),
        i([[L9507, '21', ''], [CF, '5º', 'LXXVII']], 'Gratuidade da ação: não há custas.'),
        i([[L9507, '8º', 'parágrafo único']], 'Juntada da prova da recusa (ou do decurso de 10 dias, para acesso, ou de 15 dias, para retificação e anotação, sem decisão).', 'atencao'),
    ],
    'Ação Civil Pública': [
        i([[L7347, '12', '']], 'Liminar, com ou sem justificação prévia.'),
        i([[L7347, '12', '§ 2º']], 'Multa liminar (devida desde o descumprimento, exigível após o trânsito em julgado).'),
        i([[L7347, '11', '']], 'Cumprimento da obrigação de fazer ou cessação da atividade nociva, sob pena de execução específica ou multa diária.'),
        i([[L7347, '3º', '']], 'Condenação em dinheiro ou ao cumprimento de obrigação de fazer ou não fazer.'),
        i([[L7347, '13', '']], 'Indenização revertida ao fundo de reconstituição dos bens lesados (dano moral coletivo).'),
        i([[L7347, '5º', '§ 1º']], 'Intimação do Ministério Público para atuar como fiscal da ordem jurídica.'),
        i([[L7347, '21', ''], ['CDC', '6º', 'VIII']], 'Inversão do ônus da prova, quando se tratar de relação de consumo.'),
        i([['CDC', '94', '']], 'Direitos individuais homogêneos: publicação de edital para que os interessados possam intervir.'),
        i([['CDC', '95', '']], 'Direitos individuais homogêneos: condenação genérica.'),
        i([[L7347, '18', '']], 'Sem adiantamento de custas e honorários; a associação autora não é condenada, salvo má-fé.'),
        *CPC_COMUM,
    ],
    'Ação Popular': [
        i([[L4717, '5º', '§ 4º']], 'Suspensão liminar do ato lesivo.'),
        i([[L4717, '7º', 'I, a']], 'Citação dos réus e intimação do Ministério Público.'),
        i([[L4717, '7º', 'I, b']], 'Requisição dos documentos às entidades (prazo de 15 a 30 dias).'),
        i([[L4717, '7º', 'II']], 'Citação dos beneficiários por edital, se o autor preferir.'),
        i([[L4717, '6º', '§ 3º']], 'Intimação da pessoa jurídica para, querendo, deixar de contestar ou atuar ao lado do autor.'),
        i([[L4717, '1º', '§ 7º']], 'Requisição judicial de certidões ou informações negadas ao autor.'),
        i([[L4717, '11', '']], 'Ao final, procedência para anular o ato e condenar os responsáveis e beneficiários em perdas e danos.'),
        i([[L4717, '12', '']], 'Condenação dos réus nas custas, despesas e honorários advocatícios.'),
        i([[CF, '5º', 'LXXIII']], 'Isenção de custas e do ônus da sucumbência para o autor, salvo má-fé.'),
        i([[L4717, '1º', '§ 3º']], 'Juntada do título de eleitor (prova da cidadania).', 'atencao'),
        *CPC_COMUM,
    ],
    'Reclamação Constitucional': [
        i([['CPC', '989', 'II']], 'Liminar para suspender o processo ou o ato impugnado (evitar dano irreparável).'),
        i([['CPC', '989', 'I']], 'Requisição de informações à autoridade reclamada (10 dias).'),
        i([['CPC', '989', 'III']], 'Citação do beneficiário da decisão impugnada (15 dias para contestar).'),
        i([['CPC', '991', '']], 'Vista ao Ministério Público, quando não for o autor (5 dias).'),
        i([['CPC', '992', '']], 'Ao final, procedência para cassar a decisão ou determinar a medida adequada à preservação da competência ou da autoridade da decisão.'),
        i([[CF, '103-A', '§ 3º'], [L11417, '7º', '§ 2º']], 'Contra súmula vinculante: anular o ato administrativo ou cassar a decisão judicial, determinando que outra seja proferida.'),
        i([['CPC', '993', '']], 'Cumprimento imediato da decisão.'),
        i([['CPC', '988', '§ 2º']], 'Instruir com prova documental e dirigir ao presidente do tribunal.', 'atencao'),
        i([['CPC', '988', '§ 5º']], 'Não cabe após o trânsito em julgado da decisão reclamada.', 'atencao'),
        i([[L11417, '7º', '§ 1º']], 'Contra ato ou omissão da administração pública: só após esgotar as vias administrativas.', 'atencao'),
    ],
    'Recurso Extraordinário': [
        i([['CPC', '1.029', '']], 'Interposição perante o presidente ou vice-presidente do tribunal recorrido (petição de interposição + razões).'),
        i([['CPC', '1.030', '']], 'Intimação do recorrido para contrarrazões (15 dias).'),
        i([['CPC', '1.030', 'V']], 'Juízo de admissibilidade positivo e remessa ao STF.'),
        i([['CPC', '1.029', '§ 5º']], 'Se necessário, efeito suspensivo ao recurso.'),
        i([['CPC', '1.035', '§ 2º'], [CF, '102', '§ 3º']], 'Preliminar formal de repercussão geral.', 'atencao'),
        i([[CF, '102', 'III'], ['CPC', '1.029', 'III']], 'Conhecimento e provimento do recurso, para reformar ou invalidar o acórdão recorrido.'),
        i([['CPC', '1.007', '']], 'Comprovação do preparo.'),
        i([['CPC', '85', '']], 'Inversão dos ônus da sucumbência.'),
    ],
    'Recurso Ordinário Constitucional': [
        i([[CF, '102', 'II, a'], [CF, '105', 'II, a e b']], 'Cabimento: ao STF (MS, HD, MI e HC denegados em única instância pelos Tribunais Superiores) ou ao STJ (HC denegado por TRF ou TJ; MS denegado em única instância por TRF ou TJ).', 'atencao'),
        i([['CPC', '1.028', '§ 2º']], 'Interposição no tribunal de origem e intimação do recorrido para contrarrazões (15 dias).'),
        i([['CPC', '1.028', '§ 3º']], 'Remessa ao tribunal superior, independentemente de juízo de admissibilidade.'),
        i([['CPC', '1.027', '§ 2º'], ['CPC', '1.029', '§ 5º']], 'Efeito suspensivo ou liminar no recurso, se necessário.'),
        i([['CPC', '1.027', '§ 2º'], ['CPC', '1.013', '§ 3º']], 'Julgamento imediato do mérito pelo tribunal superior (causa madura).'),
        i([[L8038, '35', '']], 'RO em mandado de segurança no STJ: vista ao Ministério Público (5 dias).'),
        i([[L8038, '31', '']], 'RO em habeas corpus: vista ao Ministério Público (2 dias).'),
        i([[L8038, '32', '']], 'RO em habeas corpus: aplica-se o regime do habeas corpus originário (inclusive liminar).'),
        i([[L8038, '30', '']], 'RO em habeas corpus: prazo de 5 dias, com as razões do pedido de reforma.', 'atencao'),
        i([[L12016, '25', '']], 'RO em mandado de segurança: não peça honorários advocatícios.', 'atencao'),
        i([[CF, '102', 'II, a'], [CF, '105', 'II, a e b']], 'Conhecimento e provimento do recurso, para reformar o acórdão e conceder a segurança (ou a ordem).'),
    ],
}
