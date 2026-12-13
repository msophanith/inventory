import moment from 'moment';
import type { Movement } from '@/services/movement';
import type { ProductSummary } from '@/services/product';
import { PHNOM_PENH_TZ_OFFSET } from '@/utils/date';
import { calculateSaleMovement } from '@/utils/financial-calculator';

export interface MonthlySalesPurchasePoint {
  key: string;
  label: string;
  sales: number;
  purchases: number;
  target: number;
}

export interface CategoryPieSlice {
  label: string;
  value: number;
  pct: number;
  color: string;
}

const PIE_COLORS = ['#A6D84F', '#F86A6A', '#3DA3E2', '#6675F7', '#A986F7'];

export function buildMonthlySalesAndPurchases(
  movements: Movement[],
  monthsCount: 6 | 12 = 6,
): MonthlySalesPurchasePoint[] {
  const now = moment().utcOffset(PHNOM_PENH_TZ_OFFSET).startOf('month');
  const map = new Map<
    string,
    { label: string; sales: number; stockIn: number; cogs: number }
  >();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const m = now.clone().subtract(i, 'months');
    map.set(m.format('YYYY-MM'), {
      label: m.format('MMM'),
      sales: 0,
      stockIn: 0,
      cogs: 0,
    });
  }

  for (const item of movements) {
    const dt = moment(item.createdAt).utcOffset(PHNOM_PENH_TZ_OFFSET);
    const bucket = map.get(dt.format('YYYY-MM'));
    if (!bucket) continue;

    if (item.type === 'IN') {
      const unitCost = item.unitPrice ?? item.product?.buyPrice ?? 0;
      bucket.stockIn += Math.abs(item.quantity || 0) * unitCost;
    } else {
      const calc = calculateSaleMovement(item);
      bucket.sales += Math.max(0, calc.sales);
      bucket.cogs += Math.max(0, calc.costOfGoods);
    }
  }

  return Array.from(map.entries()).map(([key, val]) => {
    const purchases = val.stockIn > 0 ? val.stockIn : val.cogs;
    const peak = Math.max(val.sales, purchases);
    return {
      key,
      label: val.label,
      sales: val.sales,
      purchases,
      target: peak > 0 ? peak * 1.18 : 0,
    };
  });
}

export function buildCategoryShare(
  movements: Movement[],
  productSummary?: ProductSummary,
): CategoryPieSlice[] {
  const catMap = new Map<string, number>();

  for (const item of movements) {
    const calc = calculateSaleMovement(item);
    if (calc.quantitySold <= 0) continue;
    const cat = item.product?.category?.trim() || 'General';
    catMap.set(cat, (catMap.get(cat) || 0) + calc.quantitySold);
  }

  const sorted = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 4);
  const restSum = sorted.slice(4).reduce((s, [, v]) => s + v, 0);
  if (restSum > 0) top.push(['Other', restSum]);

  const totalSold = top.reduce((s, [, v]) => s + v, 0);
  if (totalSold > 0) {
    return top.map(([label, value], i) => ({
      label,
      value,
      pct: Math.round((value / totalSold) * 100),
      color: PIE_COLORS[i % PIE_COLORS.length],
    }));
  }

  const total = Math.max(1, productSummary?.totalItems || 0);
  const low = productSummary?.lowStockItems || 0;
  const out = productSummary?.outOfStockItems || 0;
  const healthy = Math.max(0, total - low - out);
  const fallback = (
    [
      ['In Stock', healthy],
      ['Low Stock', low],
      ['Out of Stock', out],
    ] as [string, number][]
  ).filter(([, v]) => v > 0);

  const sum = Math.max(1, fallback.reduce((s, [, v]) => s + v, 0));
  return fallback.map(([label, value], i) => ({
    label,
    value,
    pct: Math.round((value / sum) * 100),
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));
}
