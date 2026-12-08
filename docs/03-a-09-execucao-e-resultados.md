# Etapas 3 a 9 — Simulação, análise e decisões gerenciais

## Etapa 3 — Base simulada

Os [dados de origem](../dados/origem/) cobrem 24 meses, seis produtos, três fornecedores e doze clientes. Há uma compra e uma venda agregada por produto por mês. Cada venda representa um lote comercial, com abatimento e devolução vinculados à operação. Fornecedores recebem no mês seguinte. Clientes pagam em duas baixas e parte das vendas de impressão em 2025 tem atraso contratado na simulação. O fechamento mantém títulos de 2025 em aberto quando a baixa ocorre em 2026.

A simulação usa horários fixos para compra, entrega, devolução e baixa. Todas as devoluções ocorrem antes da primeira baixa e voltam ao estoque. A base tem um ativo operacional de abertura e um financiamento recebido em 2025, com parcelas de principal e juros separados. A categoria de impressão enfrenta simultaneamente maior custo de compra e maior desconto em 2025. Essas mudanças são premissas da geração. O efeito nos indicadores vem dos registros calculados.

Os arquivos [monthly_finance.csv](../dados/monthly_finance.csv) e [product_month.csv](../dados/product_month.csv) já estão prontos para análise. Para reproduzi-los, execute `node scripts/simular.mjs` a partir da raiz com Node.js. O script é determinístico e usa apenas módulos nativos. O trabalho de análise continua em SQL, Excel e DAX. A simulação tem 17 arquivos de origem. A tabela `direct_cost_reversal` do modelo fica vazia, pois fretes e comissões permanecem incorridos nas devoluções simuladas.

## Etapa 4 — DRE em SQL

A [consulta da DRE](../sql/04-analise.sql) é somente leitura e pressupõe dados disponíveis no esquema da etapa anterior. As tabelas de origem continuam em CSV. Os blocos `WITH` dão um nome para cada subtotal intermediário. `UNION ALL` reúne eventos que precisam ser somados, como venda e devolução. `GROUP BY` fixa o nível de soma. O calendário fornece todos os meses, enquanto `LEFT JOIN` mantém períodos mesmo quando uma origem fica vazia.

A consulta agrupa receitas e custos antes das junções para evitar multiplicar linhas. O CMV usa o custo registrado na saída e reverte esse mesmo custo na devolução. Nesta simulação o CMV é arredondado no subtotal de produto e mês antes da soma da empresa, para que os totais publicados por produto fechem em centavos. O imposto corresponde a 20% do lucro positivo do mês, após juros.

## Etapa 5 — Estatística descritiva

| Receita mensal | 2024 | 2025 |
| --- | ---: | ---: |
| Média | R$ 53.936,95 | R$ 64.817,84 |
| Mediana | R$ 53.706,75 | R$ 63.936,86 |
| Desvio padrão populacional | R$ 5.808,10 | R$ 7.513,19 |

A **média** é o total dividido por doze. A **mediana** é a média entre o sexto e o sétimo meses depois de ordenar os valores por tamanho. O **desvio padrão populacional** mede quanto os meses se dispersam em torno da média, em reais. O desvio subiu em 2025 junto com o nível de vendas.

| Despesa total mensal | 2024 | 2025 |
| --- | ---: | ---: |
| Média | R$ 13.304,17 | R$ 14.049,07 |
| Mediana | R$ 13.233,19 | R$ 13.897,60 |
| Desvio padrão populacional | R$ 468,74 | R$ 325,30 |

A média móvel de três meses da receita passou de R$ 72.285,92 em março para R$ 65.066,72 em dezembro de 2025. Em dezembro de 2024, ela era de R$ 53.933,61. Assim, o fechamento de 2025 ficou abaixo do primeiro trimestre do próprio ano e acima da janela equivalente de 2024.

`LAG` recupera o valor anterior conforme o mês ordenado. A troca de um para doze meses permite investigar sazonalidade comparando o mesmo mês entre anos. A variação percentual divide a diferença pelo valor anterior positivo. A média móvel de três meses suaviza oscilações e começa quando há três meses disponíveis. A [consulta estatística](../sql/05-estatistica-e-rentabilidade.sql) usa `AVG`, `PERCENTILE_CONT` e `STDDEV_POP` também para despesas. A série curta sustenta uma leitura histórica.

## Etapa 6 — Margens e rentabilidade

| Indicador | 2024 | 2025 |
| --- | ---: | ---: |
| Receita líquida | R$ 647.243,40 | R$ 777.814,03 |
| Custos operacionais diretos | R$ 25.702,88 | R$ 38.125,25 |
| Despesas totais | R$ 159.650,01 | R$ 168.588,83 |
| Lucro bruto | R$ 225.353,01 | R$ 199.468,00 |
| Lucro líquido | R$ 40.000,12 | −R$ 7.246,08 |
| Margem bruta | 34,82% | 25,64% |
| Margem líquida | 6,18% | −0,93% |
| Retorno sobre capital operacional | 134,01% | −8,43% |

As margens anuais dividem o lucro anual pela receita anual. O retorno divide o lucro operacional após imposto simulado pelo capital operacional médio. O valor de 2024 reflete um denominador pequeno, influenciado por estoque enxuto e pelo financiamento operacional dos fornecedores. O denominador varia com o prazo dos clientes em 2025.

| Categoria | Contribuição 2024 | Contribuição 2025 |
| --- | ---: | ---: |
| Papelaria | R$ 49.623,80 | R$ 55.671,21 |
| Organização | R$ 66.365,23 | R$ 75.210,40 |
| Impressão | R$ 83.661,10 | R$ 30.461,14 |

Contribuição é a receita do grupo após CMV, frete e comissão. A margem de contribuição divide esse saldo pela receita do mesmo grupo. O arquivo `product_month.csv` detalha os seis produtos.

## Etapas 7 e 8 — Excel e Power BI

Na [planilha Excel](../outputs/horizonte-financeiro/conciliacao-financeira.xlsx), as verificações recompõem lucro líquido, caixa final e receita por produto. A tabela mensal serve de referência para localizar diferenças. O [projeto do Power BI](../power-bi/README.md) traz as relações, medidas DAX e visuais para DRE, produtos e caixa.

## Etapa 9 — Apresentação à gestão

**A receita cresceu 20,17%, mas a empresa encerrou 2025 no prejuízo.** A margem bruta caiu 9,18 pontos percentuais e a contribuição de Impressão diminuiu R$ 53.199,96, apesar de a receita da categoria subir de R$ 364.680,17 para R$ 452.644,03. Organização passou a liderar a contribuição.

**Contas a receber pressionaram o caixa.** O saldo a receber subiu de R$ 21.654,78 para R$ 66.900,45. Desse último total, R$ 33.392,59 estavam vencidos no fechamento. O caixa terminou 2025 em R$ 129.514,18, ante R$ 155.847,38 no ano anterior, mesmo com o crédito de um financiamento.

| Decisão proposta | Acompanhamento |
| --- | --- |
| Compras e Comercial devem revisar o custo, o desconto e o frete de Toner e Cartucho antes de aprovar novas condições. | Margem de contribuição por produto e por condição comercial, com revisão mensal. |
| Financeiro deve priorizar a cobrança dos títulos vencidos e rever prazos nas próximas vendas a clientes com atraso. | Saldo vencido, percentual vencido sobre o saldo a receber e caixa no fechamento. |
| Gestão deve acompanhar rentabilidade e margem em conjunto e revisar o preço por categoria no fechamento trimestral. | Margem bruta, lucro operacional e capital operacional médio. |
