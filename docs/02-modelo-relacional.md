# Etapa 2 — Modelo relacional no PostgreSQL

O banco registra a venda quando os itens são entregues, o custo do estoque quando as unidades saem e o caixa quando um título é baixado. Essas datas permitem explicar por que uma venda pode gerar lucro em um mês e recebimento em outro.

## Como criar as tabelas

1. No PostgreSQL, crie um banco vazio para o projeto, por exemplo, `horizonte_financeiro`.
2. Conecte-se a esse banco no cliente SQL que você usa.
3. Abra e execute todo o arquivo [02-criar-modelo.sql](../sql/02-criar-modelo.sql).
4. Rode a consulta abaixo para conferir as tabelas criadas.

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'horizon'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

A consulta lista as 18 tabelas do esquema `horizon`. Um esquema é um agrupamento de objetos dentro do banco. Use o prefixo `horizon.` ao consultar suas tabelas. O script usa `BEGIN` e `COMMIT` para criar a estrutura em uma única transação. Execute a criação uma vez por banco de projeto.

## Como ler o modelo

Cada tabela tem um **grão**, ou seja, o que uma linha representa. Em `sale`, cada linha representa um pedido. Em `sale_item`, cada linha representa um produto dentro de um pedido. A **chave primária** identifica uma linha. A **chave estrangeira** liga essa linha a outra tabela e exige que a referência exista. Assim, um pedido com três itens tem uma linha em `sale` e três linhas em `sale_item`, todas com o mesmo `sale_id`.

No diagrama, as setas apontam para as tabelas que guardam as referências. Uma mesma origem pode aparecer em várias linhas de destino, conforme as regras descritas abaixo.

```mermaid
flowchart LR
    category --> product
    product --> inventory_opening_balance
    product --> purchase_item
    product --> sale_item
    supplier --> purchase --> purchase_item
    customer --> sale --> sale_item --> sale_return
    sale_item --> profit_loss_entry
    fixed_asset --> profit_loss_entry
    loan --> profit_loss_entry
    sale_return --> direct_cost_reversal
    profit_loss_entry --> direct_cost_reversal
    sale --> financial_document
    purchase --> financial_document
    profit_loss_entry --> financial_document
    sale_return --> financial_document
    direct_cost_reversal --> financial_document
    fixed_asset --> financial_document
    loan --> financial_document
    financial_document --> document_settlement
    financial_document --> document_adjustment
    sale_return --> document_adjustment
    direct_cost_reversal --> document_adjustment
    cash_opening_balance
```

## O que cada tabela registra

| Tabela | Uma linha representa |
| --- | --- |
| `category` | Uma categoria comercial. |
| `product` | Um produto identificado por SKU e vinculado a uma categoria. |
| `customer` | Um cliente. |
| `supplier` | Um fornecedor. |
| `inventory_opening_balance` | A quantidade e o custo unitário de um produto no saldo inicial. |
| `purchase` | Um recebimento de mercadorias de um fornecedor. |
| `purchase_item` | Uma linha da compra com produto, quantidade e custo unitário. |
| `sale` | Um pedido de um cliente, com datas de registro, entrega ou cancelamento. |
| `sale_item` | Uma linha do pedido com produto, quantidade, preço, desconto e custo histórico da saída. |
| `sale_return` | A aceitação de uma devolução, total ou parcial, de um item de venda. |
| `cash_opening_balance` | O saldo disponível no início de 1º de janeiro de 2024. |
| `fixed_asset` | Um ativo operacional com valor contábil inicial. Para ativos anteriores à janela, esse valor é o saldo líquido na abertura de 2024. Para os demais, é o valor de aquisição. |
| `loan` | Um contrato com crédito de principal em uma única data. |
| `profit_loss_entry` | Um frete, comissão, despesa operacional, juro ou imposto reconhecido por competência. |
| `direct_cost_reversal` | A reversão de um frete ou comissão associado a uma devolução. |
| `financial_document` | Um valor a receber ou a pagar com origem, emissão e vencimento. |
| `document_adjustment` | A redução de um título existente provocada por uma devolução ou um estorno. |
| `document_settlement` | Um recebimento ou pagamento efetivo, parcial ou total. |

## Como o modelo sustenta os indicadores

### Vendas, estoque e devoluções

A data de entrega determina a competência da receita e da saída do estoque. Os pedidos cancelados antes da entrega preservam o histórico comercial. O custo histórico do item é preenchido na entrega com o custo médio ponderado vigente. O estoque tem quatro fontes de movimento, que são o saldo inicial, os recebimentos de compra, as saídas de vendas entregues e as devoluções aceitas. A base simulada adotará entrega e saída de estoque no mesmo instante e trabalhará com devoluções reaproveitáveis.

O valor da devolução é calculado com o preço e o desconto do item original. Quando há várias devoluções parciais, o valor de cada uma é a diferença entre os valores acumulados arredondados antes e depois dela. Isso preserva os centavos quando todas as unidades são devolvidas. O custo do item retornado vem do custo histórico da venda.

Valores monetários usados em títulos e baixas têm duas casas decimais. Custos unitários de estoque podem ter seis para manter precisão durante o custeio. A DRE vai arredondar os totais apresentados em reais após somar os valores de CMV com sua precisão de origem.

### Despesas, títulos e caixa

Em `profit_loss_entry`, frete e comissão apontam para o item vendido, depreciação aponta para o ativo e juros apontam para o financiamento. Salários administrativos, aluguel, serviços e marketing são despesas compartilhadas. O imposto positivo tem até um registro por competência mensal. Meses com imposto zero ficam sem lançamento de imposto.

Cada venda entregue com valor positivo terá um título a receber. Os títulos de compra, reembolso a cliente, despesa com desembolso, aquisição de ativo e amortização são contas a pagar. Um crédito financeiro decorrente de estorno de custo gera título a receber quando há valor a recuperar. Contratos de financiamento podem ter vários títulos de amortização. O crédito de principal do contrato entra no caixa em `disbursement_date`. A depreciação é registrada apenas como lançamento de resultado.

Uma devolução pode reduzir o título da venda em `document_adjustment` e gerar um título a pagar pelo valor já recebido que precisa ser reembolsado. A data do ajuste vem de `sale_return.accepted_at`. Quando o ajuste decorre de um estorno de custo, a data vem de `direct_cost_reversal.reversed_at`. É a data da baixa que movimenta o caixa. Para fechar dezembro de 2025, considere baixas e ajustes anteriores a 1º de janeiro de 2026.

### Capital operacional

O valor contábil do imobilizado vem dos saldos iniciais e das aquisições, deduzida a depreciação por ativo. A simulação considera ativos mantidos durante a janela, sem alienações. Os demais componentes do capital operacional vêm do estoque e dos saldos de títulos por natureza. Os pagamentos de aquisição integram a visão de caixa de investimentos.

## Regras do banco e conferência da carga

O banco aplica `PRIMARY KEY` e `FOREIGN KEY` para identificar e relacionar registros, `UNIQUE` para limitar repetições e `CHECK` para verificar condições como quantidade positiva, desconto limitado ao valor bruto e uma única origem por título.

A etapa de geração também deverá conferir as regras que dependem de somar ou comparar várias linhas. Os principais casos são a quantidade devolvida acumulada, a disponibilidade de estoque, a igualdade entre os valores dos documentos e seus títulos, e o saldo após cada ajuste ou baixa. As datas devem seguir a sequência dos fatos, e a geração deve dar uma ordem estável a movimentos de um mesmo produto. Um estorno deve apontar para um frete ou comissão do mesmo item devolvido, respeitando o limite original do custo. As verificações de conciliação também deverão confirmar a depreciação acumulada por ativo e a amortização acumulada por contrato.

Ao analisar, some os valores de itens, ajustes e baixas em suas respectivas origens antes de reunir os totais. Se um pedido com três itens e duas baixas for ligado diretamente às duas tabelas pelo pedido, o resultado terá seis linhas. Esse tipo de multiplicação pode inflar receitas e recebimentos.
