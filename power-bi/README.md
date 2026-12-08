# Painel financeiro no Power BI

Abra [Horizonte.pbip](Horizonte.pbip) no Power BI Desktop e selecione **Atualizar** para carregar os dados incorporados ao modelo. Para atualizar a definição após regenerar os CSVs, execute `node scripts/gerar-power-bi.mjs` com o Desktop fechado. A estrutura do projeto segue o formato PBIP. [Documentação da Microsoft](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview)

## Reconstrução manual

## Carregamento e modelo

1. No Power BI Desktop, importe `dados/monthly_finance.csv` e `dados/product_month.csv` como Texto/CSV. Use UTF-8 e vírgula como delimitador. No Power Query, converta `month` para Data e as colunas monetárias para Número decimal fixo com localidade Inglês (Estados Unidos). Deixe `product_id` como número inteiro e nomes como texto.
2. Crie a tabela abaixo e marque-a como tabela de datas usando a coluna `Date`. Relacione `Calendar[Date]` a `month` em cada tabela, com filtro único do calendário para os fatos. Use `YearMonth` para o eixo mensal e `Year` para o filtro anual.

```dax
Calendar = ADDCOLUMNS(
    CALENDAR(DATE(2024,1,1), DATE(2025,12,31)),
    "Year", YEAR([Date]),
    "YearMonth", FORMAT([Date], "yyyy-MM")
)
```

3. Crie as medidas de [medidas.dax](medidas.dax) individualmente. Formate margens, retorno e variações como percentuais e as demais medidas como BRL.

## Páginas do relatório

| Página | Visuais e campos |
| --- | --- |
| Visão executiva | Segmentação de ano. Cartões de receita líquida, lucro líquido, margem bruta, margem líquida e retorno sobre capital. Linha por mês com receita e despesas totais. Colunas mensais para lucro líquido, incluindo o eixo zero. |
| Produtos | Segmentação de ano e categoria. Tabela com categoria, produto, receita, contribuição e margem de contribuição. Barras com contribuição por categoria. |
| Caixa | Segmentação de ano. Linha de caixa final por mês. Colunas agrupadas com soma de `cash_in` e `cash_out`. Cartão de contas vencidas. |

Mantenha o filtro de categoria na página de Produtos. A DRE da empresa inclui despesas compartilhadas e utiliza medidas da tabela mensal. Confira 2025 com receita de R$ 777.814,03, lucro líquido de −R$ 7.246,08 e caixa de dezembro de R$ 129.514,18. Ao consolidar meses, use a medida de caixa final para mostrar apenas o último fechamento.
