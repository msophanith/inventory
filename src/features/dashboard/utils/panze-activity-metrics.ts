import moment from 'moment';
import type { Movement } from '@/services/movement';
import { PHNOM_PENH_TZ_OFFSET } from '@/utils/date';
import { calculateSaleMovement } from '@/utils/financial-calculator';

export interface StockHistoryStats {
  salesItems: number;
  salesReturnItems: number;
  purchaseItems: number;
  damagedItems: number;
}

export interface DailyPaymentPoint {
  label: string;
  received: number;
  sent: number;
}

export function buildStockHistoryStats(
  movements: Movement[],
  days: 7 | 30 | 'ALL',
): StockHistoryStats {
  const cutoff =
    days === 'ALL'
      ? null
      : moment()
          .utcOffset(PHNOM_PENH_TZ_OFFSET)
          .subtract(days, 'days')
          .startOf('day');

  let salesItems = 0;
  let salesReturnItems = 0;
  let purchaseItems = 0;
  let damagedItems = 0;

  for (const item of movements) {
    if (cutoff) {
      const dt = moment(item.createdAt).utcOffset(PHNOM_PENH_TZ_OFFSET);
      if (dt.isBefore(cutoff)) continue;
    }
    if (item.type === 'IN') {
      purchaseItems += Math.abs(item.quantity || 0);
    } else {
      const calc = calculateSaleMovement(item);
      salesItems += calc.quantitySold;
      salesReturnItems += calc.quantityReturned;
      damagedItems += calc.quantityDamaged;
    }
  }

  return { salesItems, salesReturnItems, purchaseItems, damagedItems };
}

export function buildPaymentsSeries(
  movements: Movement[],
  days: 7 | 15 | 30,
): DailyPaymentPoint[] {
  const now = moment().utcOffset(PHNOM_PENH_TZ_OFFSET).startOf('day');
  const map = new Map<
    string,
    { label: string; received: number; stockIn: number; cogs: number }
  >();

  for (let i = days - 1; i >= 0; i--) {
    const d = now.clone().subtract(i, 'days');
    map.set(d.format('YYYY-MM-DD'), {
      label: d.format(days <= 15 ? 'D' : 'DD/MM'),
      received: 0,
      stockIn: 0,
      cogs: 0,
    });
  }

  for (const item of movements) {
    const dt = moment(item.createdAt).utcOffset(PHNOM_PENH_TZ_OFFSET);
    const bucket = map.get(dt.format('YYYY-MM-DD'));
    if (!bucket) continue;

    if (item.type === 'IN') {
      const unitCost = item.unitPrice ?? item.product?.buyPrice ?? 0;
      bucket.stockIn += Math.abs(item.quantity || 0) * unitCost;
    } else {
      const calc = calculateSaleMovement(item);
      bucket.received += Math.max(0, calc.sales);
      bucket.cogs += Math.max(0, calc.costOfGoods);
    }
  }

  return Array.from(map.values()).map((b) => ({
    label: b.label,
    received: b.received,
    sent: b.stockIn > 0 ? b.stockIn : b.cogs,
  }));
}
