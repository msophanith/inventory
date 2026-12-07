import type { Movement } from '@/services/movement';
import { formatDate } from '@/utils/date';
import {
  calculateProductReport,
  calculateReportSummary,
} from './report-product-calculator';
import { downloadFileWithOptionalPassword } from './export-helper';

export async function exportTodaySalesToCsv(
  movements: Movement[],
  password?: string,
) {
  const todayStr = formatDate(new Date(), 'yyyy-MM-dd');
  const todayMovements = movements.filter(
    (movement) => formatDate(movement.createdAt, 'yyyy-MM-dd', '') === todayStr,
  );
  const summary = calculateReportSummary(todayMovements);
  const products = calculateProductReport(todayMovements).filter(
    (product) =>
      product.quantitySold ||
      product.quantityReturned ||
      product.quantityDamaged,
  );

  const rows: (string | number)[][] = [
    ['TODAY SALES & NET PROFIT REPORT'],
    [`Date: ${todayStr}`],
    [''],
    ['EXECUTIVE SUMMARY'],
    ['Metric', 'Value'],
    ['Today Total Sales Amount', `$${summary.totalSales.toFixed(2)}`],
    ['Today Total Cost (COGS)', `$${summary.totalCost.toFixed(2)}`],
    ['Today Damage Losses', `$${summary.totalLosses.toFixed(2)}`],
    ['Today Transactions', summary.orderCount],
    [''],
    ['TODAY PRODUCT SALES BREAKDOWN'],
    [
      'Product Name',
      'Category',
      'Buy Price ($)',
      'Sell Price ($)',
      'Units Sold',
      'Total Sales ($)',
      'Total Cost ($)',
      'Damage Loss ($)',
    ],
  ];

  for (const product of products) {
    rows.push([
      `"${product.productName.replace(/"/g, '""')}"`,
      `"${product.category.replace(/"/g, '""')}"`,
      product.buyPrice.toFixed(2),
      product.sellPrice.toFixed(2),
      product.quantitySold,
      product.totalSales.toFixed(2),
      product.totalCost.toFixed(2),
      product.totalDamage.toFixed(2),
    ]);
  }

  if (!products.length) {
    rows.push([
      'No sales recorded for today',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
  }

  const csvContent = rows.map((r) => r.join(',')).join('\n');
  const filename = `Today_Sales_NetProfit_${todayStr}.csv`;

  await downloadFileWithOptionalPassword(
    csvContent,
    filename,
    'text/csv;charset=utf-8;',
    password,
  );
}
