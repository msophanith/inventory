import type { Movement } from '@/services/movement';
import type {
  CalculatedMovementItem,
  MonthOption,
} from '@/features/report/types/report.types';
import { formatDate } from '@/utils/date';
import {
  calculateNetProfit,
  calculateSaleMovement,
} from '@/utils/financial-calculator';
import {
  calculateProductReport,
  calculateReportSummary,
} from './report-product-calculator';

export { calculateProductReport, calculateReportSummary };

export function getAvailableMonths(movements: Movement[]): MonthOption[] {
  const monthMap = new Map<string, string>();

  movements.forEach((item) => {
    if (!item.createdAt) return;
    const key = formatDate(item.createdAt, 'yyyy-MM', '');
    const label = formatDate(item.createdAt, 'MMMM yyyy', '');
    if (key && label) {
      monthMap.set(key, label);
    }
  });

  const sortedKeys = Array.from(monthMap.keys()).sort((a, b) =>
    b.localeCompare(a),
  );

  return [
    { value: 'ALL', label: 'All Months' },
    ...sortedKeys.map((key) => ({
      value: key,
      label: monthMap.get(key) || key,
    })),
  ];
}

export function filterMovementsByMonth(
  movements: Movement[],
  selectedMonth: string,
): Movement[] {
  if (!selectedMonth || selectedMonth === 'ALL') {
    return movements;
  }

  return movements.filter((item) => {
    if (!item.createdAt) return false;
    const itemMonth = formatDate(item.createdAt, 'yyyy-MM', '');
    return itemMonth === selectedMonth;
  });
}

/**
 * Compute detailed sale, cost, and margin for a single movement item.
 */
export function calculateMovementItem(item: Movement): CalculatedMovementItem {
  const { sales, costOfGoods, damageLoss } = calculateSaleMovement(item);
  return {
    ...item,
    effectiveSaleAmount: sales,
    effectiveCostAmount: costOfGoods,
    effectiveDamageLoss: damageLoss,
    effectiveMarginAmount: calculateNetProfit(sales, costOfGoods, damageLoss),
  };
}
