import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = process.env.HORIZONTE_ARTIFACT_MODULES;
if (!modules) throw new Error('Defina HORIZONTE_ARTIFACT_MODULES com a pasta node_modules do runtime.');
const require = createRequire(join(modules, '..', 'horizonte.cjs'));
const { Workbook, SpreadsheetFile } = require('@oai/artifact-tool');
const book = Workbook.create();
const summary = book.worksheets.add('Resumo');
const checks = book.worksheets.add('Conciliação');
const monthly = book.worksheets.add('Financeiro');
const products = book.worksheets.add('Produtos');
const money = '#,##0.00;[Red](#,##0.00);0.00';
const pct = '0.00%;[Red](0.00%);0.00%';

function layout(sheet, title, end, headers) {
  sheet.getRange(`A1:${end}31`).format.font.name = 'Helvetica Neue';
  sheet.getRange(`A1:${end}31`).format.font.size = 10;
  sheet.getRange('A:A').format.columnWidth = 2;
  sheet.getRange(`B:${end}`).format.columnWidth = 19;
  sheet.getRange('B2').values = [[title]];
  sheet.getRange('B2').format.font.size = 14;
  sheet.getRange('B2').format.font.bold = true;
  sheet.getRange('B3').values = [[sheet.name]];
  const header = sheet.getRange(`B5:${end}5`);
  header.values = [headers];
  header.format.fill = '#DFEAF1';
  header.format.font.color = '#233B50';
  header.format.font.bold = true;
}
function load(sheet, filename, title, end, dimensions) {
  const [header, ...body] = readFileSync(join(root, 'dados', filename), 'utf8').trim().split('\n').map(row => row.split(','));
  layout(sheet, title, end, header);
  const rows = body.map(row => row.map((value, i) => dimensions.includes(i) ? value : Number(value)));
  sheet.getRange(`B6:${end}${rows.length + 5}`).values = rows;
  sheet.getRange(`C6:${end}${rows.length + 5}`).setNumberFormat(money);
  sheet.getRange(`B:${end}`).format.columnWidth = 21;
}
load(monthly, 'monthly_finance.csv', 'Fonte mensal em R$', 'Y', [0]);
load(products, 'product_month.csv', 'Fonte de produtos em R$', 'L', [0, 2, 3]);
products.getRange('C6:C149').setNumberFormat('0');
products.getRange('D6:E149').setNumberFormat('General');

layout(summary, 'Desempenho financeiro anual', 'D', ['Indicador', 2024, 2025]);
summary.getRange('B:B').format.columnWidth = 35;
const labels = ['Receita líquida (R$)', 'Lucro bruto (R$)', 'Despesas totais (R$)', 'Lucro líquido (R$)', 'Margem bruta', 'Margem líquida', 'Receita mensal média (R$)', 'Receita mensal mediana (R$)', 'Desvio padrão da receita (R$)', 'Caixa no fechamento (R$)', 'Retorno sobre capital operacional'];
summary.getRange('B6:B16').values = labels.map(label => [label]);
const years = [[6, 17, 'C'], [18, 29, 'D']];
const annual = years.map(([first, last, col]) => [
  `=SUM(Financeiro!C${first}:C${last})`, `=SUM(Financeiro!E${first}:E${last})`,
  `=SUM(Financeiro!J${first}:J${last})`, `=SUM(Financeiro!L${first}:L${last})`,
  `=IF(${col}6>0,${col}7/${col}6,"")`, `=IF(${col}6>0,${col}9/${col}6,"")`,
  `=AVERAGE(Financeiro!C${first}:C${last})`, `=MEDIAN(Financeiro!C${first}:C${last})`,
  `=STDEVP(Financeiro!C${first}:C${last})`, `=Financeiro!P${last}`,
  `=IF(AVERAGE(Financeiro!X${first}:X${last})>0,SUM(Financeiro!Y${first}:Y${last})/AVERAGE(Financeiro!X${first}:X${last}),"")`
]);
summary.getRange('C6:D16').formulas = labels.map((_, i) => [annual[0][i], annual[1][i]]);
summary.getRange('C6:D16').setNumberFormat(money);
summary.getRange('C10:D11').setNumberFormat(pct);
summary.getRange('C16:D16').setNumberFormat(pct);

layout(checks, 'Diferenças de conciliação em R$', 'F', ['Mês', 'Receita', 'Lucro líquido', 'Caixa final', 'Abertura de caixa']);
checks.getRange('B6:F29').formulas = Array.from({ length: 24 }, (_, i) => {
  const r = i + 6;
  return [
    `=Financeiro!B${r}`,
    `=ROUND(SUMIF(Produtos!$B$6:$B$149,B${r},Produtos!$I$6:$I$149)-Financeiro!C${r},2)`,
    `=ROUND(Financeiro!C${r}-Financeiro!D${r}-Financeiro!F${r}-Financeiro!J${r}-Financeiro!L${r},2)`,
    `=ROUND(Financeiro!M${r}+Financeiro!N${r}-Financeiro!O${r}-Financeiro!P${r},2)`,
    i === 0 ? null : `=ROUND(Financeiro!M${r}-Financeiro!P${r - 1},2)`
  ];
});
checks.getRange('C6:F29').setNumberFormat(money);
book.recalculate();
const differences = checks.getRange('C6:F29').values.flat().filter(value => value !== null && value !== 0);
if (differences.length) throw Error('Diferenças encontradas: ' + JSON.stringify(differences));
if (summary.getRange('C6:D16').values.flat().some(value => !Number.isFinite(value))) throw Error('Há indicadores anuais inválidos.');
for (const sheet of [summary, checks, monthly, products]) {
  const png = await book.render({ sheetName: sheet.name, range: 'A1:F16', scale: 1 });
  if (process.env.HORIZONTE_PREVIEW) writeFileSync(join(process.env.HORIZONTE_PREVIEW, sheet.name + '.png'), Buffer.from(await png.arrayBuffer()));
}
const output = join(root, 'outputs', 'horizonte-financeiro');
mkdirSync(output, { recursive: true });
const file = join(output, 'conciliacao-financeira.xlsx');
await (await SpreadsheetFile.exportXlsx(book)).save(file);
rmSync(file + '.inspect.ndjson', { force: true });
console.log(JSON.stringify(summary.getRange('C6:D16').values));
