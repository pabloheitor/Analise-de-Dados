# Análise financeira da Horizonte Suprimentos

A Horizonte Suprimentos é uma distribuidora fictícia de materiais para escritórios. O projeto simula uma análise gerencial para entender como vendas, custos e despesas afetam o lucro e o retorno sobre o capital investido.

O estudo cobre janeiro de 2024 a dezembro de 2025, em reais. A demonstração do resultado (DRE) vai mostrar o desempenho pelo mês em que cada fato econômico ocorreu. Uma visão de caixa vai acompanhar os recebimentos e pagamentos efetivos.

## Etapas do projeto

| Etapa | Entrega | Situação |
| --- | --- | --- |
| 1 | [Cenário, regras de negócio e indicadores](docs/01-cenario-e-regras.md) | Concluída |
| 2 | [Modelo relacional e criação das tabelas no PostgreSQL](docs/02-modelo-relacional.md) | Modelo pronto, execução a validar |
| 3 | [Base fictícia com 24 meses de movimentações](dados/) | Gerada |
| 4 | [Consultas SQL comentadas para apurar a DRE e comparar períodos](sql/04-analise.sql) | Documentadas |
| 5 | [Média, mediana, desvio padrão, variação percentual e tendências](docs/03-a-09-execucao-e-resultados.md#etapa-5--estatística-descritiva) | Analisadas |
| 6 | [Margens, lucratividade e retorno sobre o capital](docs/03-a-09-execucao-e-resultados.md#etapa-6--margens-e-rentabilidade) | Analisados |
| 7 | [Planilha de conciliação financeira](outputs/horizonte-financeiro/conciliacao-financeira.xlsx) | Gerada e conciliada |
| 8 | [Projeto Power BI e medidas DAX](power-bi/) | Projeto gerado, abertura a validar |
| 9 | [Descobertas e recomendações à gestão](docs/03-a-09-execucao-e-resultados.md#etapa-9--apresentação-à-gestão) | Documentadas |

## Ferramentas

Os resultados publicados vêm dos CSVs simulados e podem ser reproduzidos com `node scripts/simular.mjs`. O material SQL documenta a apuração em PostgreSQL. A planilha confere os fechamentos e o projeto Power BI traz o modelo analítico e as medidas DAX. A geração e as verificações do projeto usam arquivos locais.
