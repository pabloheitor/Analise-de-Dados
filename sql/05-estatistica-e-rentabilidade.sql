-- Consultas de leitura sobre os dois CSVs analíticos, caso estejam disponíveis no PostgreSQL.
-- Tipos esperados: month como date, valores monetários como numeric.
SELECT extract(year FROM month) AS year,
       count(*) AS months,
       round(avg(revenue), 2) AS revenue_mean,
       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY revenue)::numeric, 2) AS revenue_median,
       round(stddev_pop(revenue), 2) AS revenue_stddev,
       round(avg(total_expense), 2) AS expense_mean,
       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY total_expense)::numeric, 2) AS expense_median,
       round(stddev_pop(total_expense), 2) AS expense_stddev,
       CASE WHEN sum(revenue) > 0 THEN sum(net_profit) / sum(revenue) END AS net_margin,
       CASE WHEN count(*) = 12 AND avg(capital_average) > 0
            THEN sum(nopat) / avg(capital_average) END AS return_on_operating_capital
FROM monthly_finance
GROUP BY 1 ORDER BY 1;

SELECT extract(year FROM month) AS year, category, product,
       sum(revenue) AS revenue,
       sum(revenue - cogs - direct_cost) AS contribution,
       CASE WHEN sum(revenue) > 0
            THEN sum(revenue - cogs - direct_cost) / sum(revenue) END AS contribution_margin
FROM product_month
GROUP BY GROUPING SETS ((1, category, product), (1, category))
ORDER BY year, category, product NULLS FIRST;
