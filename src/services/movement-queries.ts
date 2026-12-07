import { supabase } from '@/utils/supabase';
import { getMoment } from '@/utils/date';
import {
  calculateSaleMovement,
  getSaleOrderKey,
} from '@/utils/financial-calculator';
import type {
  Movement,
  MovementFilter,
  TodaySaleSummary,
} from './movement.types';

const TABLE_NAME = 'StockMovement';

export async function fetchAllMovements(
  filters?: MovementFilter,
): Promise<Movement[]> {
  const PAGE_SIZE = 1000;
  let allMovements: Movement[] = [];
  let from = 0;
  let hasMore = true;

  while (hasMore) {
    let query = supabase
      .from(TABLE_NAME)
      .select('*, product:Product(*)')
      .order('createdAt', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (filters?.type) {
      query = query.eq('type', filters.type);
    }

    if (filters?.isDamaged !== undefined) {
      query = query.eq('isDamaged', filters.isDamaged);
    }

    if (filters?.productId) {
      query = query.eq('productId', filters.productId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    if (data && data.length > 0) {
      allMovements = allMovements.concat(data as Movement[]);
      if (data.length < PAGE_SIZE) {
        hasMore = false;
      } else {
        from += PAGE_SIZE;
      }
    } else {
      hasMore = false;
    }
  }

  return allMovements;
}

export async function fetchMovementsByProductId(
  productId: string,
): Promise<Movement[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*, product:Product(name)')
    .eq('productId', productId)
    .order('createdAt', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as Movement[];
}

export async function fetchMovementById(id: number): Promise<Movement | null> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function fetchTodaySaleSummary(
  targetDate: Date = new Date(),
): Promise<TodaySaleSummary> {
  const day = getMoment(targetDate);
  if (!day) throw new RangeError('Invalid sales summary date');

  const start = day.startOf('day').toISOString();
  const end = day.add(1, 'day').toISOString();

  let totalSales = 0;
  let totalItemsSold = 0;
  const orderKeys = new Set<string>();
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select(
        'id, quantity, unitPrice, type, isDamaged, reference, note, product:Product(sellPrice)',
      )
      .in('type', ['OUT', 'RETURN'])
      .gte('createdAt', start)
      .lt('createdAt', end)
      .order('id')
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(error.message);

    type TodayMovement = Pick<
      Movement,
      | 'id'
      | 'quantity'
      | 'unitPrice'
      | 'type'
      | 'isDamaged'
      | 'reference'
      | 'note'
    > & { product: { sellPrice: number | null } | null };
    const movements = (data ?? []) as unknown as TodayMovement[];

    for (const item of movements) {
      const calc = calculateSaleMovement(item);
      totalSales += calc.sales;
      totalItemsSold += calc.quantitySold - calc.quantityReturned;
      if (calc.quantitySold > 0) orderKeys.add(getSaleOrderKey(item));
    }

    if (movements.length < pageSize) break;
  }

  return {
    totalSales: Math.round(totalSales * 100) / 100,
    totalOrders: orderKeys.size,
    totalItemsSold: Math.max(0, totalItemsSold),
  };
}
