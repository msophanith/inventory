import type { Movement } from '@/services/movement';
import {
  isToday,
  isYesterday,
  isWithinLastNDays,
  isCurrentMonth,
} from '@/utils/date';
import {
  calculateNetProfit,
  calculateSaleMovement,
  getSaleOrderKey,
} from '@/utils/financial-calculator';

export type DashboardSalesFilter =
  | 'TODAY'
  | 'YESTERDAY'
  | 'LAST_7'
  | 'LAST_15'
  | 'THIS_MONTH'
  | 'ALL';

export interface DashboardSalesStats {
  totalSales: number;
  totalOrders: number;
  totalItemsSold: number;
  totalCost: number;
  totalDamageLoss: number;
  netProfit: number;
  marginRate: number;
}

export function calculateDashboardSales(
  movements: Movement[],
  filter: DashboardSalesFilter,
): DashboardSalesStats {
  const filtered = movements.filter((item) => {
    if (filter === 'TODAY') return isToday(item.createdAt);
    if (filter === 'YESTERDAY') return isYesterday(item.createdAt);
    if (filter === 'LAST_7') return isWithinLastNDays(item.createdAt, 7);
    if (filter === 'LAST_15') return isWithinLastNDays(item.createdAt, 15);
    if (filter === 'THIS_MONTH') return isCurrentMonth(item.createdAt);
    return true;
  });

  let totalSales = 0;
  let totalCost = 0;
  let totalItemsSold = 0;
  let totalDamageLoss = 0;
  const orderKeys = new Set<string>();

  for (const item of filtered) {
    const calc = calculateSaleMovement(item);
    totalSales += calc.sales;
    totalCost += calc.costOfGoods;
    totalDamageLoss += calc.damageLoss;
    totalItemsSold += calc.quantitySold - calc.quantityReturned;
    if (calc.quantitySold > 0) orderKeys.add(getSaleOrderKey(item));
  }

  const netProfit = calculateNetProfit(totalSales, totalCost, totalDamageLoss);
  const marginRate =
    totalSales > 0 ? Math.round((netProfit / totalSales) * 100) : 0;

  return {
    totalSales,
    totalOrders: orderKeys.size,
    totalItemsSold: Math.max(0, totalItemsSold),
    totalCost,
    totalDamageLoss,
    netProfit,
    marginRate,
  };
}
