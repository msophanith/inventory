import type { Movement } from '@/services/movement.types';

const NON_SALE_OUT_REASONS = ['transfer out', 'adjustment'];

type SaleMovement = Pick<
  Movement,
  'type' | 'quantity' | 'unitPrice' | 'isDamaged' | 'reference' | 'note'
> & {
  product?: { buyPrice?: number | null; sellPrice?: number | null } | null;
};

export function isDamagedMovement(
  item: Pick<Movement, 'isDamaged' | 'reference' | 'note'>,
): boolean {
  if (item.isDamaged) return true;
  const ref = (item.reference || '').trim().toLowerCase();
  if (ref.includes('damage')) return true;
  const note = (item.note || '').trim().toLowerCase();
  return note.includes('damage');
}

export function calculateSaleMovement(item: SaleMovement) {
  const reference = item.reference?.trim().toLowerCase() ?? '';
  const isOut =
    item.type === 'OUT' && !NON_SALE_OUT_REASONS.includes(reference);
  const isReturn = item.type === 'RETURN';
  const isDamaged = (isOut || isReturn) && isDamagedMovement(item);
  const quantity = Math.abs(item.quantity || 0);
  const quantitySold = isOut && !isDamaged ? quantity : 0;
  const quantityReturned = isReturn ? quantity : 0;
  const quantityDamaged = isDamaged ? quantity : 0;
  const netQuantity = quantitySold - quantityReturned;
  const unitPrice = item.unitPrice ?? item.product?.sellPrice ?? 0;
  const buyPrice = item.product?.buyPrice ?? 0;

  // A refund reverses the original COGS. A damaged return then writes that inventory off.
  return {
    quantitySold,
    quantityReturned,
    quantityDamaged,
    sales: netQuantity * unitPrice,
    costOfGoods: netQuantity * buyPrice,
    damageLoss: quantityDamaged * buyPrice,
  };
}

export function calculateNetProfit(
  sales: number,
  costOfGoods: number,
  damageLoss: number,
) {
  return sales - (costOfGoods + damageLoss);
}

/** Groups POS line items into one order key; manual sales count individually. */
export function getSaleOrderKey(
  item: Pick<Movement, 'id' | 'reference'>,
): string {
  const ref = item.reference || '';
  return ref.startsWith('POS Sale #') ? ref : `manual-${item.id}`;
}
