import type { Movement } from '@/services/movement';
import type {
  MonthlyReportSummary,
  ProductReportItem,
} from '@/features/report/types/report.types';
import {
  calculateNetProfit,
  calculateSaleMovement,
  getSaleOrderKey,
} from '@/utils/financial-calculator';

export function calculateReportSummary(
  movements: Movement[],
): MonthlyReportSummary {
  let totalSales = 0;
  let totalCost = 0;
  let totalItemsSold = 0;
  let totalItemsReturned = 0;
  let totalItemsDamaged = 0;
  let totalLosses = 0;
  const orderKeys = new Set<string>();

  movements.forEach((movement) => {
    const calc = calculateSaleMovement(movement);
    totalItemsSold += calc.quantitySold;
    totalItemsReturned += calc.quantityReturned;
    totalItemsDamaged += calc.quantityDamaged;
    totalCost += calc.costOfGoods;
    totalSales += calc.sales;
    totalLosses += calc.damageLoss;
    if (calc.quantitySold > 0) orderKeys.add(getSaleOrderKey(movement));
  });

  const netMargin = calculateNetProfit(totalSales, totalCost, totalLosses);
  const marginPercentage = totalSales > 0 ? (netMargin / totalSales) * 100 : 0;

  return {
    totalSales,
    totalCost,
    netMargin,
    marginPercentage,
    totalItemsSold,
    totalItemsReturned,
    totalItemsDamaged,
    totalLosses,
    orderCount: orderKeys.size,
  };
}

export function calculateProductReport(
  movements: Movement[],
): ProductReportItem[] {
  const productMap = new Map<string, ProductReportItem>();

  movements.forEach((rawItem) => {
    const productId = rawItem.productId ?? rawItem.product?.id;
    if (!productId) return;

    const calc = calculateSaleMovement(rawItem);
    const productName = rawItem.product?.name || `Product #${productId}`;
    const category = rawItem.product?.category || 'General';
    const buyPrice = rawItem.product?.buyPrice ?? 0;
    const sellPrice = rawItem.product?.sellPrice ?? 0;

    if (!productMap.has(productId)) {
      productMap.set(productId, {
        productId,
        productName,
        category,
        buyPrice,
        sellPrice,
        quantitySold: 0,
        quantityReturned: 0,
        quantityDamaged: 0,
        totalDamage: 0,
        totalSales: 0,
        totalCost: 0,
        netMargin: 0,
        marginPercentage: 0,
      });
    }

    const item = productMap.get(productId)!;

    item.quantitySold += calc.quantitySold;
    item.quantityReturned += calc.quantityReturned;
    item.quantityDamaged += calc.quantityDamaged;
    item.totalSales += calc.sales;
    item.totalCost += calc.costOfGoods;
    item.totalDamage += calc.damageLoss;
  });

  const results = Array.from(productMap.values()).map((p) => {
    const netMargin = calculateNetProfit(
      p.totalSales,
      p.totalCost,
      p.totalDamage,
    );
    const marginPercentage =
      p.totalSales > 0 ? (netMargin / p.totalSales) * 100 : 0;
    return {
      ...p,
      netMargin,
      marginPercentage,
    };
  });

  return results.sort((a, b) => b.totalSales - a.totalSales);
}
