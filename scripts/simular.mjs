import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = {};
function add(table, row) {
  (data[table] ??= []).push(row);
}
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const date = (month, day = 1) => new Date(Date.UTC(2024, month, day)).toISOString().slice(0, 10);
const cents = value => Math.round(value);
const real = value => (value / 100).toFixed(2);
const products = [
  [1, 'Papelaria', 'Papel A4', 3650, 2310, 230],
  [1, 'Papelaria', 'Caderno', 2490, 1300, 150],
  [2, 'Organização', 'Pasta arquivo', 3290, 1500, 175],
  [2, 'Organização', 'Caixa organizadora', 4590, 2150, 125],
  [3, 'Impressão', 'Toner', 25900, 19100, 75],
  [3, 'Impressão', 'Cartucho', 11900, 7810, 94]
];
const season = [1.22, 1.16, 1.04, .96, .94, .95, .91, 1.04, 1.00, 1.08, 1.17, .83];
['Papelaria', 'Organização', 'Impressão'].forEach((name, i) => add('category', { category_id: i + 1, name }));
for (let i = 1; i <= 12; i++) add('customer', { customer_id: i, name: 'Cliente ' + String(i).padStart(2, '0') });
['Vale Papel', 'Prisma Organização', 'Nexo Impressão'].forEach((name, i) => add('supplier', { supplier_id: i + 1, name }));
add('cash_opening_balance', { opening_date: date(0), amount: real(9000000) });
add('fixed_asset', { fixed_asset_id: 1, description: 'Equipamentos e mobiliário', acquisition_date: '2023-12-15', initial_carrying_amount: real(4200000) });
add('loan', { loan_id: 1, lender: 'Banco Arcada', disbursement_date: date(12, 8), principal_amount: real(2400000) });
const stock = products.map(([category_id, , name, , cost], i) => {
  const product_id = i + 1;
  add('product', { product_id, category_id, sku: 'HZ-' + product_id, name });
  add('inventory_opening_balance', { product_id, quantity: 35, unit_cost: real(cost) });
  return { quantity: 35, value: 35 * cost };
});
let documentId = 0;
let settlementId = 0;
let cash = 9000000;
let capital = sum(stock, 'value') + 4200000;
const documents = [];
const settlements = [];
function document(origin, issue, due, amount, incoming, payments, operational = true) {
  const id = ++documentId;
  const record = { financial_document_id: id, issue_date: issue, due_date: due, original_amount: real(amount) };
  for (const key of ['sale_id','purchase_id','profit_loss_entry_id','sale_return_id','direct_cost_reversal_id','fixed_asset_id','principal_loan_id']) record[key] = origin[key] ?? '';
  add('financial_document', record);
  const doc = { id, issue, amount, incoming, operational, adjustment: 0, adjustedOn: '' };
  documents.push(doc);
  for (const [day, value] of payments) {
    settlements.push({ id, day, value, incoming });
    add('document_settlement', { document_settlement_id: ++settlementId, financial_document_id: id, settled_at: day + ' 16:00:00', amount: real(value) });
  }
  return doc;
}
let entryId = 0;
function expense(month, entry_type, amount, item = '', asset = '', loan = '', payable = true) {
  const profit_loss_entry_id = ++entryId;
  add('profit_loss_entry', { profit_loss_entry_id, recognition_date: date(month, 27), entry_type, description: entry_type, amount: real(amount), sale_item_id: item, fixed_asset_id: asset, loan_id: loan });
  if (payable) {
    const due = date(month + 1, 7);
    document({ profit_loss_entry_id }, date(month, 27), due, amount, false, [[due, amount]], !['interest','income_tax'].includes(entry_type));
  }
}
const monthly = [];
const detail = [];
for (let month = 0; month < 24; month++) {
  const start = date(month);
  const next = date(month + 1);
  const yearTwo = month >= 12;
  const lines = products.map(([category_id, category, product, price, cost, baseline], i) => {
    const product_id = i + 1;
    const purchase_id = month * 6 + product_id;
    const quantity = cents(baseline * season[month % 12] * (yearTwo ? (i >= 4 ? 1.26 : 1.10) : 1) * (1 + ((month * 13 + i * 7) % 9 - 4) / 100));
    const received = quantity + (month % 2 === 0 ? 3 : -3);
    const purchaseCost = cents(cost * (yearTwo ? (i >= 4 ? 1.19 : 1.045) : 1) * (1 + ((month + i) % 4) / 200));
    add('purchase', { purchase_id, supplier_id: category_id, received_at: date(month, 3) + ' 09:00:00' });
    add('purchase_item', { purchase_item_id: purchase_id, purchase_id, product_id, quantity: received, unit_cost: real(purchaseCost) });
    const payable = received * purchaseCost;
    document({ purchase_id }, date(month, 3), date(month + 1, 3), payable, false, [[date(month + 1, 3), payable]]);
    const balance = stock[i];
    balance.quantity += received;
    balance.value += payable;
    const costOfIssue = Math.round(balance.value / balance.quantity * 10000) / 10000;
    balance.quantity -= quantity;
    balance.value -= quantity * costOfIssue;
    const unitPrice = cents(price * (yearTwo ? 1.045 : 1));
    const gross = quantity * unitPrice;
    const discount = cents(gross * (yearTwo && i >= 4 ? .085 : .025));
    const returned = (month + i) % 5 === 0 ? 2 : 0;
    const returnedAmount = cents((gross - discount) * returned / quantity);
    const revenue = gross - discount - returnedAmount;
    const costOfSales = cents((quantity - returned) * costOfIssue);
    const shipping = cents(gross * (yearTwo ? .029 : .021));
    const commission = cents((gross - discount) * .018);
    const sale_id = purchase_id;
    add('sale', { sale_id, customer_id: (month + i * 2) % 12 + 1, recorded_at: date(month, 10) + ' 09:00:00', delivered_at: date(month, 12) + ' 10:00:00', canceled_at: '' });
    add('sale_item', { sale_item_id: sale_id, sale_id, product_id, quantity, unit_price: real(unitPrice), total_discount: real(discount), issue_unit_cost: (costOfIssue / 100).toFixed(6) });
    const finalDue = date(month + 1, 12);
    const firstPayment = cents(revenue * (yearTwo && i >= 4 ? .25 : .50));
    const paidOn = yearTwo && i >= 4 ? date(month + 2, 5) : finalDue;
    const doc = document({ sale_id }, date(month, 12), finalDue, gross - discount, true, [[date(month, 24), firstPayment], [paidOn, revenue - firstPayment]]);
    if (returned) {
      const sale_return_id = data.sale_return?.length + 1 || 1;
      add('sale_return', { sale_return_id, sale_item_id: sale_id, accepted_at: date(month, 19) + ' 10:00:00', quantity: returned });
      add('document_adjustment', { document_adjustment_id: sale_return_id, financial_document_id: doc.id, sale_return_id, direct_cost_reversal_id: '', amount: real(returnedAmount) });
      doc.adjustment = returnedAmount;
      doc.adjustedOn = date(month, 19);
      balance.quantity += returned;
      balance.value += returned * costOfIssue;
    }
    if (balance.quantity < 0) throw Error('Estoque negativo');
    expense(month, 'outbound_shipping', shipping, sale_id);
    expense(month, 'sales_commission', commission, sale_id);
    const direct_cost = shipping + commission;
    const line = { month: start, product_id, category, product, gross_revenue: gross, discount, returns: returnedAmount, revenue, cogs: costOfSales, direct_cost, contribution: revenue - costOfSales - direct_cost };
    detail.push(line);
    return line;
  });
  const salaries = yearTwo ? 970000 : 875000;
  const rent = yearTwo ? 235000 : 210000;
  const marketing = 85000 + (month % 12 === 10 ? 85000 : 0);
  const depreciation = 70000;
  const operating_expense = salaries + rent + marketing + depreciation;
  expense(month, 'administrative_payroll', salaries);
  expense(month, 'rent', rent);
  expense(month, 'corporate_marketing', marketing);
  expense(month, 'depreciation', depreciation, '', 1, '', false);
  const interest = yearTwo ? cents((2400000 - (month - 12) * 120000) * .016) : 0;
  if (yearTwo) {
    expense(month, 'interest', interest, '', '', 1);
    const day = date(month, 26);
    document({ principal_loan_id: 1 }, day, day, 120000, false, [[day, 120000]], false);
  }
  const revenue = sum(lines, 'revenue');
  const cogs = sum(lines, 'cogs');
  const direct_cost = sum(lines, 'direct_cost');
  const gross_profit = revenue - cogs;
  const operating_profit = gross_profit - direct_cost - operating_expense;
  const tax = cents(Math.max(0, operating_profit - interest) * .20);
  if (tax) expense(month, 'income_tax', tax);
  const net_profit = operating_profit - interest - tax;
  const payments = settlements.filter(row => row.day >= start && row.day < next);
  const cash_in = sum(payments.filter(row => row.incoming), 'value') + (month === 12 ? 2400000 : 0);
  const cash_out = sum(payments.filter(row => !row.incoming), 'value');
  const cash_open = cash;
  cash += cash_in - cash_out;
  const paid = new Map();
  for (const row of settlements.filter(row => row.day < next)) paid.set(row.id, (paid.get(row.id) ?? 0) + row.value);
  let receivables = 0;
  let operating_payables = 0;
  let overdue_receivables = 0;
  for (const doc of documents) {
    const remaining = doc.amount - (doc.adjustedOn && doc.adjustedOn < next ? doc.adjustment : 0) - (paid.get(doc.id) ?? 0);
    if (remaining < 0) throw Error('Título com saldo negativo');
    if (doc.incoming) {
      receivables += remaining;
      if (data.financial_document[doc.id - 1].due_date < date(month + 1, 0)) overdue_receivables += remaining;
    } else if (doc.operational) operating_payables += remaining;
  }
  const inventory = cents(sum(stock, 'value'));
  const fixed_assets = 4200000 - depreciation * (month + 1);
  const capital_close = inventory + receivables + fixed_assets - operating_payables;
  const capital_average = (capital_close + capital) / 2;
  monthly.push({ month: start, revenue, cogs, gross_profit, direct_cost, operating_expense, interest, tax, total_expense: operating_expense + interest + tax, operating_profit, net_profit, cash_open, cash_in, cash_out, cash_close: cash, inventory, receivables, overdue_receivables, fixed_assets, operating_payables, capital_open: capital, capital_close, capital_average, nopat: operating_profit - cents(Math.max(0, operating_profit) * .20) });
  capital = capital_close;
}

function csv(path, rows) {
  const columns = Object.keys(rows[0]);
  const cell = value => /[",\n]/.test(String(value)) ? '"' + String(value).replaceAll('"', '""') + '"' : value;
  writeFileSync(root + path, [columns.join(','), ...rows.map(row => columns.map(key => cell(row[key])).join(','))].join('\n') + '\n');
}
function formatted(rows, dimensions) {
  return rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, dimensions.includes(key) ? value : real(value)])));
}
mkdirSync(root + 'dados/origem', { recursive: true });
for (const [table, rows] of Object.entries(data)) csv('dados/origem/' + table + '.csv', rows);
csv('dados/monthly_finance.csv', formatted(monthly, ['month']));
csv('dados/product_month.csv', formatted(detail, ['month', 'product_id', 'category', 'product']));
for (const rows of [monthly.slice(0, 12), monthly.slice(12)]) {
  const revenues = rows.map(row => row.revenue).sort((a, b) => a - b);
  const mean = sum(rows, 'revenue') / rows.length;
  console.log(JSON.stringify({
    year: rows[0].month.slice(0, 4), revenue: real(sum(rows, 'revenue')), gross: real(sum(rows, 'gross_profit')),
    net: real(sum(rows, 'net_profit')), direct: real(sum(rows, 'direct_cost')), expense: real(sum(rows, 'total_expense')),
    average: real(mean), median: real((revenues[5] + revenues[6]) / 2), sd: real(Math.sqrt(revenues.reduce((total, value) => total + (value - mean) ** 2, 0) / 12)),
    closingCash: real(rows.at(-1).cash_close), ar: real(rows.at(-1).receivables), overdue: real(rows.at(-1).overdue_receivables),
    roic: sum(rows, 'nopat') / (sum(rows, 'capital_average') / rows.length),
    categories: [1, 2, 3].map(id => {
      const group = detail.filter(row => row.month.slice(0, 4) === rows[0].month.slice(0, 4) && products[row.product_id - 1][0] === id);
      return [group[0].category, real(sum(group, 'revenue')), real(sum(group, 'contribution'))];
    })
  }));
}
