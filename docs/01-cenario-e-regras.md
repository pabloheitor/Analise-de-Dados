# Etapa 1 — Cenário e regras de negócio

A gestão da Horizonte Suprimentos quer entender quais produtos ajudam a sustentar o lucro e em quais meses o faturamento, as despesas e o caixa seguem trajetórias diferentes. A empresa vende papelaria, itens de organização e suprimentos de impressão para empresas de pequeno e médio porte.

## Perguntas da gestão

- O lucro acompanhou a evolução da receita? Quanto da diferença veio do custo dos produtos, das despesas operacionais ou dos juros?
- Quais produtos e categorias geraram mais contribuição para pagar as despesas compartilhadas? Quais venderam bem mesmo com margem de contribuição baixa?
- Quais meses tiveram maior distância entre o resultado por competência e a movimentação de caixa? Qual foi o papel dos prazos de clientes e fornecedores?
- Quanto resultado operacional a empresa gerou em relação ao capital empregado ao longo de cada ano?

## Premissas da simulação

| Decisão | Motivo |
| --- | --- |
| De janeiro de 2024 a dezembro de 2025, com fechamento mensal e valores em BRL. | Os 24 meses permitem comparar o mesmo mês em anos diferentes e observar mudanças ao longo do tempo. |
| Vendas à vista ou a prazo, compras com fornecedores recorrentes e despesas fixas e variáveis. | As condições comerciais criam diferenças entre o mês do resultado e o mês do caixa. |
| A geração incluirá variações de volume, preços, custos de compra e descontos, além de devoluções, pagamentos parciais e atrasos. | Esses casos permitem testar as regras e investigar a origem das diferenças nos indicadores. |
| A empresa começa a janela com caixa, estoque e ativos operacionais. Contas a receber, contas a pagar e financiamentos começam zerados. | Os saldos de abertura permitem acompanhar capital e caixa desde o primeiro mês. As vendas e compras da janela originam os títulos a conciliar. |
| A simulação usa 20% de imposto sobre o lucro positivo de cada mês. Prejuízos mensais geram imposto zero e ficam fora da compensação de períodos futuros. | A alíquota é uma premissa da empresa fictícia e simplifica a passagem do lucro antes do imposto para o lucro líquido. Tributos sobre vendas ficam fora do escopo. |

## Reconhecimento na DRE

1. **Vendas e devoluções.** A receita bruta é registrada quando a mercadoria é entregue, pelo valor dos itens antes dos descontos. A receita líquida de vendas deduz descontos e devoluções. Cada devolução referencia o item original, reverte o valor devolvido após o desconto original proporcional e entra no mês em que é aceita. Vendas canceladas antes da entrega ficam sem efeito na DRE.
2. **Estoque e custo da mercadoria vendida (CMV).** As entradas de estoque seguem o custo médio ponderado móvel por produto. Ao sair para uma venda, o item registra o custo médio daquela data. Esse valor histórico é a base do CMV. Uma devolução aceita, com mercadoria reaproveitável, retorna ao estoque e estorna o CMV pelo custo registrado na venda original. A compra de mercadoria aumenta o estoque na entrada. O custo passa à DRE conforme a mercadoria é vendida.
3. **Custos operacionais diretos.** Frete de entrega e comissão de venda são vinculados aos itens. Quando registrados para toda a venda, são distribuídos entre os itens pela participação de cada um no valor após descontos. Em vendas com valor total zero, o rateio usa a quantidade de unidades. Os valores entram na DRE quando incorridos. Devoluções revertem esses custos somente na medida em que houver estorno efetivo do frete ou da comissão.
4. **Despesas operacionais.** Salários administrativos, aluguel, serviços, marketing institucional e depreciação entram no mês de competência. Essas despesas são compartilhadas e permanecem no resultado total da empresa. A depreciação reduz o valor contábil dos ativos e integra a DRE sem gerar saída direta de caixa.
5. **Resultado financeiro e imposto.** Juros de financiamentos entram na competência em que são incorridos. A amortização de principal reduz a dívida e o caixa. O imposto simulado entra na DRE do mês em que é apurado.

## Recebimentos, pagamentos e saldos

Cada obrigação de cliente ou com fornecedor tem valor original, vencimento e baixas efetivas. O saldo em aberto é o valor original após ajustes comerciais e baixas. O caixa reconhece cada baixa na data efetiva, inclusive quando há várias baixas parciais para o mesmo título. No fechamento, um título está vencido quando tem saldo positivo e a data de vencimento é anterior à data de fechamento.

Uma devolução reduz primeiro o saldo a receber vinculado à venda. Se parte do valor devolvido já foi recebida, o excedente gera uma obrigação de reembolso ao cliente, baixada no caixa quando paga. Compras de mercadorias, outras obrigações operacionais, impostos, reembolsos e financiamentos têm naturezas distintas na visão de caixa.

Títulos originados no período podem vencer ou ser liquidados depois de dezembro de 2025. O fechamento de 2025 considera somente ajustes e baixas ocorridos até 31 de dezembro, mantendo o restante em aberto nessa data.

## Indicadores e uso na gestão

| Indicador | Cálculo | Pergunta que ajuda a responder |
| --- | --- | --- |
| Receita total, apresentada como receita líquida de vendas | Receita bruta de vendas − descontos − devoluções líquidas de desconto. | Quanto das vendas foi reconhecido após ajustes comerciais? |
| CMV | Custo histórico das unidades vendidas − custo histórico das unidades devolvidas. | Quanto custaram as mercadorias que geraram receita? |
| Custos operacionais diretos | Frete de entrega + comissões de venda, considerando os respectivos estornos. | Quanto custou vender e entregar os itens? |
| Despesas operacionais | Soma das despesas compartilhadas do período. | Quanto custa manter a operação e a estrutura administrativa? |
| Despesas totais | Despesas operacionais + despesas financeiras + imposto sobre o lucro. | Quanto foi reconhecido em despesas após os custos? |
| Lucro bruto | Receita líquida de vendas − CMV. | Quanto sobrou das vendas após o custo das mercadorias? |
| Lucro operacional | Lucro bruto − custos operacionais diretos − despesas operacionais. | Quanto a operação gerou antes de juros e imposto sobre o lucro? |
| Lucro líquido | Lucro operacional − despesas financeiras − imposto sobre o lucro. | Quanto restou após todos os custos e despesas da simulação? |
| Margem bruta | Lucro bruto ÷ receita líquida de vendas × 100. | Que parcela da receita restou após o custo das mercadorias? |
| Margem líquida ou lucratividade | Lucro líquido ÷ receita líquida de vendas × 100. | Que parcela da receita virou lucro? |
| Contribuição por produto ou categoria | Receita líquida dos itens − CMV dos itens − custos operacionais diretos dos itens. A margem de contribuição divide esse valor pela receita líquida do grupo e multiplica por 100. | Quanto cada grupo gerou para cobrir as despesas compartilhadas e formar lucro? |
| Rentabilidade da empresa | Resultado operacional após imposto operacional simulado ÷ capital operacional médio × 100, para cada ano fechado. | Quanto a operação gerou em relação ao capital empregado? |
| Evolução mensal de receita e despesas | Totais mensais por competência. | Em quais meses houve mudanças de desempenho? |
| Comparação entre períodos | Diferença absoluta e variação percentual sobre o mês anterior ou sobre o mesmo mês do ano anterior. Para margens, a comparação usa pontos percentuais. | Qual foi a magnitude da mudança em períodos comparáveis? |

**Lucratividade** relaciona o lucro às vendas. **Rentabilidade** relaciona o resultado ao capital empregado. Na rentabilidade anual da empresa, o resultado operacional após imposto simulado é a soma dos resultados operacionais mensais após aplicar, em cada mês, 20% sobre o lucro operacional positivo. O capital operacional de cada fechamento é calculado como estoque + contas a receber de clientes + ativos imobilizados líquidos − contas a pagar de fornecedores e outras obrigações operacionais. O caixa, os financiamentos e as obrigações de juros e imposto ficam fora dessa base. O capital médio anual usa a média dos capitais médios de cada mês, calculados com os saldos de abertura e fechamento.

A análise por produto e categoria usa contribuição em R$ e margem de contribuição em %. Os saldos de capital serão apurados para a empresa como um todo. A contribuição da categoria usa a soma dos valores de seus itens e sua própria receita líquida como denominador.

Margens são exibidas quando a receita líquida é positiva. O retorno anual é exibido quando o capital operacional médio é positivo. A variação percentual usa `(valor atual − valor de referência) ÷ valor de referência × 100` quando há valor de referência positivo. Quando a referência é zero ou negativa, a diferença em reais continua disponível. Quando o mês de referência está fora da série, a comparação fica sem valor. Nos consolidados, os percentuais são recalculados a partir dos valores agregados.

## Análise estatística prevista

- **Média** é a soma dos valores dividida pela quantidade de meses. Será usada para resumir o nível mensal de receita e despesas.
- **Mediana** é o valor central dos meses ordenados. Com quantidade par, é a média dos dois valores centrais. Compará-la com a média ajuda a perceber quando poucos meses extremos afetam o resumo.
- **Desvio padrão populacional** mede a dispersão em torno da média e tem a mesma unidade da série. Será usado para descrever todos os meses de cada janela comparada.
- **Variação percentual** mede a mudança em relação a uma base de comparação. Os pontos percentuais medem a diferença direta entre duas taxas, como as margens de dois meses.
- **Tendência** será examinada com a média móvel dos três meses completos até cada fechamento, incluindo o mês corrente. Ela suaviza oscilações de curto prazo. A comparação com o mesmo mês do ano anterior complementará a leitura, considerando que haverá apenas dois anos de dados.

## Critérios de conferência

- A receita deve reconciliar da linha de venda ao total mensal da DRE. As contribuições dos itens devem somar a contribuição das categorias e da empresa.
- O estoque deve reconciliar o saldo inicial, as compras, as saídas para vendas, as devoluções e o saldo final em quantidade e valor.
- Os saldos dos títulos devem reconciliar as origens, os ajustes e as baixas. O caixa final deve ser igual ao caixa inicial mais entradas menos saídas.
- A base deverá permitir conferir os 24 fechamentos, inclusive meses com valor zero em alguma categoria. PostgreSQL, Excel e Power BI devem apresentar os mesmos valores sob o mesmo filtro e a mesma convenção de arredondamento.
- A geração SQL deverá registrar seus parâmetros e produzir as mesmas movimentações em uma base vazia quando executada novamente com os mesmos valores de entrada.
