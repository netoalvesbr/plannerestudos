// Aula da plataforma. Legislação conferida em jan/2027.
export default {
  id: 'base:reconhecimento-de-fala',
  materia: "Reconhecimento de Fala, Transcrição e Inteligência Artificial",
  topico: "Reconhecimento automático de fala (ASR – Automatic Speech Recognition)",
  conteudo: `# Reconhecimento automático de fala e diarização

## 1. O que é ASR
O reconhecimento automático de fala transforma **áudio em texto**. Não confunda com:

- **Síntese de fala (TTS)**: o caminho inverso, texto em áudio.
- **Diarização**: descobre **quem falou quando**.
- **Identificação de locutor**: diz **qual pessoa** é, comparando com vozes cadastradas.

## 2. Como funciona
**Sistema tradicional**, em módulos:
1. extração de características do sinal de áudio;
2. **modelo acústico**: liga sons a unidades da fala;
3. **dicionário de pronúncia**: liga unidades a palavras;
4. **modelo de linguagem**: escolhe a sequência de palavras mais provável.

**Sistema end-to-end**: uma única rede aprende a ir do áudio ao texto. Precisa de muito dado de treino e dispensa o treinamento separado de cada módulo.

## 3. Como se mede a qualidade
**WER** (taxa de erro de palavras) = (**substituições + supressões + inserções**) ÷ palavras da **referência**.

:::caso Calculando o WER
Referência: “a sessão está aberta” (4 palavras). O sistema escreveu: “a seção está”. Há 1 substituição (sessão por seção) e 1 supressão (aberta). WER = 2 ÷ 4 = **50%**.
:::

:::atencao Dois cuidados
- O WER pode passar de **100%**, porque as inserções também contam.
- Ele trata todos os erros como iguais. Trocar “aprovado” por “reprovado” é 1 erro, mas muda tudo. Por isso não substitui a revisão humana.
:::

## 4. Diarização
Etapas comuns: detectar onde há fala, dividir em trechos, extrair a “assinatura” da voz e **agrupar** os trechos parecidos. O resultado é “Falante 1, Falante 2…”. Para virar “Deputado Fulano”, é preciso identificação ou conferência humana.

A maior dificuldade é a **sobreposição de vozes**, comum em debate com apartes.

## 5. Desafios no plenário brasileiro
- sotaques e ritmos variados;
- nomes próprios, siglas de comissões e termos como “destaque”, “apensado” e “obstrução”;
- microfones abertos, ruído e falas simultâneas;
- **homófonos**: sessão, seção e cessão.

:::dica Vocabulário adaptado
Fornecer ao sistema a lista de nomes de parlamentares, siglas e expressões regimentais aumenta a chance de acerto desses termos, sem treinar um modelo novo.
:::

## 6. Tempo real ou gravado
- **Em tempo real** (streaming): o texto sai durante a fala. Há menos contexto à frente, e os trechos podem ser corrigidos logo depois.
- **Em lote**: o áudio inteiro está disponível. Em geral, a qualidade é melhor.

## 7. Do automático ao oficial
Transcrição automática é o **rascunho**. Na degravação assistida (**human in the loop**), a pessoa confere o áudio, corrige, identifica os oradores e valida. Só então o texto pode virar registro oficial.

## 8. Ferramentas citadas no edital
- **Whisper** (OpenAI): modelo multilíngue com código e pesos publicados; pode rodar em servidor próprio.
- **Google Speech-to-Text, Azure Speech e Amazon (AWS) Transcribe**: em regra, serviços em nuvem, usados por API.

Para áudio sigiloso, a pergunta principal é **para onde o áudio vai** e quem pode acessá-lo.

:::resumo O que levar para a prova
- ASR: áudio em texto. Diarização: quem falou quando.
- End-to-end: uma só rede, sem módulos treinados em separado.
- WER soma substituições, supressões e inserções; pode passar de 100%.
- Homófonos e nomes próprios são pontos fracos; vocabulário adaptado ajuda.
- Transcrição automática não dispensa a revisão humana.
:::

:::pergunta
Um sistema separou o áudio em “Falante A” e “Falante B”. Ele já identificou os deputados?
---
**Não.** Isso é diarização. Saber quem são exige identificação de locutor ou conferência humana.
:::

:::pergunta
Um WER de 8% garante que a transcrição está pronta para publicação?
---
**Não.** O número não mostra a gravidade dos erros. Uma só palavra trocada pode inverter o sentido de um voto.
:::
`,
};
