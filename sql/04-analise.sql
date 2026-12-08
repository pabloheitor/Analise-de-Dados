-- Receitas e CMV apurados na origem. Somente leitura.
-- Pré-requisito para esta consulta opcional: CSVs de origem já carregados no esquema horizon.
WITH sale_events AS (
    SELECT date_trunc('month', s.delivered_at)::date AS month,
           i.product_id,
           i.quantity * i.unit_price AS gross_revenue,
           i.total_discount AS discount,
           0::numeric AS returns,
           i.quantity * i.issue_unit_cost AS cogs
    FROM horizon.sale AS s
    JOIN horizon.sale_item AS i USING (sale_id)
    WHERE s.delivered_at IS NOT NULL
    UNION ALL
    SELECT date_trunc('month', r.accepted_at)::date,
           i.product_id, 0, 0,
           round((i.quantity * i.unit_price - i.total_discount)
                 * r.quantity / i.quantity, 2),
           -r.quantity * i.issue_unit_cost
    FROM horizon.sale_return AS r
    JOIN horizon.sale_item AS i USING (sale_item_id)
    -- Na simulação há no máximo uma devolução por item.
), sales AS (
    SELECT month, product_id, sum(gross_revenue) AS gross_revenue,
           sum(discount) AS discount, sum(returns) AS returns,
           round(sum(cogs), 2) AS cogs
    FROM sale_events GROUP BY month, product_id
), cost_events AS (
    SELECT date_trunc('month', l.recognition_date)::date AS month, i.product_id, l.amount
    FROM horizon.profit_loss_entry AS l
    JOIN horizon.sale_item AS i USING (sale_item_id)
    WHERE l.entry_type IN ('outbound_shipping', 'sales_commission')
    UNION ALL
    SELECT date_trunc('month', r.reversed_at)::date, i.product_id, -r.amount
    FROM horizon.direct_cost_reversal AS r
    JOIN horizon.profit_loss_entry AS l USING (profit_loss_entry_id)
    JOIN horizon.sale_item AS i USING (sale_item_id)
), direct_costs AS (
    SELECT month, product_id, sum(amount) AS direct_cost
    FROM cost_events GROUP BY month, product_id
), calendar AS (
    SELECT generate_series(DATE '2024-01-01', DATE '2025-12-01', INTERVAL '1 month')::date AS month
), product_month AS (
    SELECT m.month, p.product_id,
           coalesce(s.gross_revenue - s.discount - s.returns, 0) AS revenue,
           coalesce(s.cogs, 0) AS cogs,
           coalesce(d.direct_cost, 0) AS direct_cost
    FROM calendar AS m CROSS JOIN horizon.product AS p
    LEFT JOIN sales AS s USING (month, product_id)
    LEFT JOIN direct_costs AS d USING (month, product_id)
), monthly_sales AS (
    SELECT month, sum(revenue) AS revenue, sum(cogs) AS cogs, sum(direct_cost) AS direct_cost
    FROM product_month GROUP BY month
), expenses AS (
    SELECT date_trunc('month', recognition_date)::date AS month,
           sum(amount) FILTER (WHERE entry_type NOT IN ('outbound_shipping','sales_commission','interest','income_tax')) AS operating_expense,
           sum(amount) FILTER (WHERE entry_type = 'interest') AS interest,
           sum(amount) FILTER (WHERE entry_type = 'income_tax') AS tax
    FROM horizon.profit_loss_entry GROUP BY 1
), income AS (
    SELECT s.*, revenue - cogs AS gross_profit,
           coalesce(operating_expense, 0) + coalesce(interest, 0) + coalesce(tax, 0) AS total_expense,
           revenue - cogs - direct_cost - coalesce(operating_expense, 0)
               - coalesce(interest, 0) - coalesce(tax, 0) AS net_profit
    FROM monthly_sales AS s LEFT JOIN expenses USING (month)
), comparison AS (
    SELECT *, lag(revenue) OVER (ORDER BY month) AS revenue_previous_month,
           lag(revenue, 12) OVER (ORDER BY month) AS revenue_previous_year,
           CASE WHEN count(*) OVER trailing = 3 THEN avg(revenue) OVER trailing END AS revenue_moving_avg_3m
    FROM income
    WINDOW trailing AS (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
)
SELECT *,
       CASE WHEN revenue > 0 THEN gross_profit / revenue END AS gross_margin,
       CASE WHEN revenue > 0 THEN net_profit / revenue END AS net_margin,
       CASE WHEN revenue_previous_month > 0 THEN revenue / revenue_previous_month - 1 END AS revenue_mom,
       CASE WHEN revenue_previous_year > 0 THEN revenue / revenue_previous_year - 1 END AS revenue_yoy
FROM comparison ORDER BY month;
