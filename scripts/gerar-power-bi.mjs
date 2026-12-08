import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const folder = join(root, 'power-bi');
const report = 'Horizonte.Report';
const semantic = 'Horizonte.SemanticModel';
const schemaBase = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition';
const definition = (name, version = '1.0.0') => ({ $schema: `${schemaBase}/${name}/${version}/schema.json` });
function write(path, object) {
  const file = join(folder, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(object, null, 2) + '\n');
}
const dax = readFileSync(join(folder, 'medidas.dax'), 'utf8');
const [financialDax, productDax] = dax.replace(/^\/\/ Crie uma medida.*\n/, '').split(/^\/\/ Crie as medidas.*\n/m);
function measures(source) {
  return [...source.matchAll(/^([^=\n]+?) =\s*([\s\S]*?)(?=^[^=\n]+? =|$(?![\s\S]))/gm)].map(([, name, expression]) => ({
    name, expression: expression.trim().split('\n'),
    formatString: /Margem|Retorno|variação/.test(name) ? '0.00%;-0.00%;0.00%' : '"R$" #,##0.00;-"R$" #,##0.00'
  }));
}
function table(name, source, entries) {
  const headers = source.split('\n')[0].split(',');
  const type = column => ['month', 'Date'].includes(column) ? ['dateTime', 'type date']
    : ['Year', 'product_id'].includes(column) ? ['int64', 'Int64.Type']
      : ['category', 'product', 'YearMonth'].includes(column) ? ['string', 'type text'] : ['decimal', 'Currency.Type'];
  const transforms = headers.map(column => `{"${column}", ${type(column)[1]}}`).join(', ');
  const encoded = Buffer.from(source, 'utf8').toString('base64');
  return {
    name, columns: headers.map(column => ({
      name: column, sourceColumn: column, dataType: type(column)[0], summarizeBy: 'none',
      ...(['month', 'Date'].includes(column) ? { formatString: 'yyyy-MM-dd' } : {}),
      ...(column === 'Date' ? { isKey: true } : {})
    })), measures: entries,
    partitions: [{ name, mode: 'import', source: { type: 'm', expression: [
      'let',
      `    Source = Csv.Document(Binary.FromText("${encoded}", BinaryEncoding.Base64), [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),`,
      '    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),',
      `    Typed = Table.TransformColumnTypes(Headers, {${transforms}}, "en-US")`,
      'in Typed'
    ] } }]
  };
}
let calendar = 'Date,Year,YearMonth\n';
for (let day = Date.UTC(2024, 0, 1); day < Date.UTC(2026, 0, 1); day += 86400000) {
  const iso = new Date(day).toISOString().slice(0, 10);
  calendar += `${iso},${iso.slice(0, 4)},${iso.slice(0, 7)}\n`;
}
const financial = 'monthly_finance';
const product = 'product_month';
const tables = [
  { ...table('Calendar', calendar, []), dataCategory: 'Time' },
  table(financial, readFileSync(join(root, 'dados/monthly_finance.csv'), 'utf8'), [
    ...measures(financialDax),
    ...[['Entradas de caixa', 'cash_in'], ['Saídas de caixa', 'cash_out']].map(([name, field]) => ({
      name, expression: `SUM(${financial}[${field}])`, formatString: '"R$" #,##0.00'
    }))
  ]),
  table(product, readFileSync(join(root, 'dados/product_month.csv'), 'utf8'), measures(productDax))
];
write(`${semantic}/definition.pbism`, { version: '1.0', settings: {} });
write(`${semantic}/model.bim`, { name: 'Horizonte', compatibilityLevel: 1600, model: {
  culture: 'pt-BR', defaultPowerBIDataSourceVersion: 'powerBI_V3', tables,
  relationships: [financial, product].map(fromTable => ({
    name: `${fromTable}_calendar`, fromTable, fromColumn: 'month', toTable: 'Calendar', toColumn: 'Date',
    crossFilteringBehavior: 'oneDirection'
  }))
} });
write('Horizonte.pbip', { version: '1.0', artifacts: [{ report: { path: report } }], settings: { enableAutoRecovery: true } });
write(`${report}/definition.pbir`, { version: '4.0', datasetReference: { byPath: { path: `../${semantic}` } } });
const reportPath = `${report}/definition`;
write(`${reportPath}/version.json`, { ...definition('versionMetadata'), version: '1.0.0' });
write(`${reportPath}/report.json`, { ...definition('report'), layoutOptimization: 'None', themeCollection: {} });
const pages = { executive: 'Visão executiva', products: 'Produtos', cash: 'Caixa' };
write(`${reportPath}/pages/pages.json`, { ...definition('pagesMetadata'), pageOrder: Object.keys(pages), activePageName: 'executive' });
for (const [name, displayName] of Object.entries(pages)) {
  write(`${reportPath}/pages/${name}/page.json`, { ...definition('page'), name, displayName, displayOption: 'FitToPage', width: 1280, height: 720 });
}
const column = (tableName, property) => field('Column', tableName, property);
const measure = (property, tableName = financial) => field('Measure', tableName, property);
function field(type, entity, property) {
  const owner = tables.find(item => item.name === entity);
  if (!owner[(type === 'Measure' ? 'measures' : 'columns')].some(item => item.name === property)) throw Error(`${entity}.${property}`);
  return { field: { [type]: { Expression: { SourceRef: { Entity: entity } }, Property: property } }, queryRef: `${entity}.${property}`, nativeQueryRef: property, active: true };
}
function visual(page, name, visualType, x, y, width, height, roles) {
  const queryState = Object.fromEntries(Object.entries(roles).map(([role, projections]) => [role, { projections }]));
  write(`${reportPath}/pages/${page}/visuals/${name}/visual.json`, {
    ...definition('visualContainer', '2.0.0'), name, position: { x, y, width, height, z: 0 },
    visual: { visualType, query: { queryState }, drillFilterOtherVisuals: true }
  });
}
const year = column('Calendar', 'Year');
const month = column('Calendar', 'YearMonth');
for (const page of Object.keys(pages)) visual(page, 'year', 'slicer', 20, 16, 220, 90, { Values: [year] });
for (const [i, name] of ['Receita líquida', 'Lucro líquido', 'Margem bruta', 'Margem líquida', 'Retorno sobre capital operacional'].entries()) {
  visual('executive', `kpi_${i}`, 'card', 20 + i * 250, 115, 240, 110, { Values: [measure(name)] });
}
visual('executive', 'revenue_and_expense', 'lineChart', 20, 250, 790, 425, { Category: [month], Y: [measure('Receita líquida'), measure('Despesas totais')] });
visual('executive', 'net_income', 'clusteredColumnChart', 830, 250, 430, 425, { Category: [month], Y: [measure('Lucro líquido')] });
visual('products', 'category', 'slicer', 260, 16, 240, 90, { Values: [column(product, 'category')] });
visual('products', 'contribution_chart', 'clusteredBarChart', 20, 125, 560, 545, { Category: [column(product, 'category')], Y: [measure('Contribuição dos produtos', product)] });
visual('products', 'product_detail', 'tableEx', 600, 125, 660, 545, { Values: [
  column(product, 'category'), column(product, 'product'), measure('Receita dos produtos', product),
  measure('Contribuição dos produtos', product), measure('Margem de contribuição', product)
] });
visual('cash', 'overdue', 'card', 260, 16, 270, 90, { Values: [measure('Contas vencidas')] });
visual('cash', 'cash_balance', 'lineChart', 20, 125, 1240, 265, { Category: [month], Y: [measure('Caixa final')] });
visual('cash', 'cash_movements', 'clusteredColumnChart', 20, 405, 1240, 265, { Category: [month], Y: [measure('Entradas de caixa'), measure('Saídas de caixa')] });
