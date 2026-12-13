import { useMemo } from 'react';
import { BadgeDollarSign, Landmark, Receipt, Tag, TrendingDown, TrendingUp } from 'lucide-react';
import type { Movement } from '@/services/movement';
import type { ProductSummary } from '@/services/product';
import { formatCurrencyKhr, formatCurrencyUsd } from '@/utils/currency';
import { useLanguage } from '@/i18n/language-context';
import { calculateDashboardSales } from '../utils/dashboard-sales-calculator';

interface Props {
  readonly movements: Movement[];
  readonly productSummary?: ProductSummary;
  readonly isLoading?: boolean;
}

export function DashboardTopKpiStrip({
  movements,
  productSummary,
  isLoading,
}: Props) {
  const { t } = useLanguage();

  const todayStats = useMemo(() => calculateDashboardSales(movements, 'TODAY'), [movements]);
  const yesterdayStats = useMemo(() => calculateDashboardSales(movements, 'YESTERDAY'), [movements]);

  const salesPct = useMemo(() => {
    if (yesterdayStats.totalSales <= 0) return todayStats.totalSales > 0 ? 100 : 0;
    return Math.round(((todayStats.totalSales - yesterdayStats.totalSales) / yesterdayStats.totalSales) * 100);
  }, [todayStats.totalSales, yesterdayStats.totalSales]);

  const cards = [
    {
      label: t('reports.todayNetSales'),
      value: formatCurrencyUsd(todayStats.totalSales),
      khr: formatCurrencyKhr(todayStats.totalSales),
      trendPct: salesPct,
      sub: t('reports.yesterday'),
      bg: 'bg-[#F7F3FF]',
      iconBg: 'bg-linear-to-br from-[#C49BFF] to-[#9E75F5]',
      Icon: Tag,
    },
    {
      label: t('reports.todayNetProfit'),
      value: formatCurrencyUsd(todayStats.netProfit),
      khr: formatCurrencyKhr(todayStats.netProfit),
      trendPct: todayStats.marginRate,
      sub: t('reports.margin'),
      bg: 'bg-[#F3F5FF]',
      iconBg: 'bg-linear-to-br from-[#8EA2FF] to-[#6E7BF2]',
      Icon: Receipt,
    },
    {
      label: t('reports.ordersToday'),
      value: todayStats.totalOrders.toLocaleString(),
      khr: `${todayStats.totalItemsSold} ${t('reports.units')}`,
      trendPct:
        todayStats.totalOrders > 0
          ? Math.round(
              (todayStats.totalItemsSold / todayStats.totalOrders) * 10,
            ) / 10
          : 0,
      sub: t('reports.units'),
      bg: 'bg-[#F1F8FE]',
      iconBg: 'bg-linear-to-br from-[#62C0F9] to-[#4298E8]',
      Icon: BadgeDollarSign,
    },
    {
      label: t('reports.totalValue'),
      value: formatCurrencyUsd(productSummary?.totalValue || 0),
      khr: formatCurrencyKhr(productSummary?.totalValue || 0),
      trendPct:
        (productSummary?.totalItems || 0) > 0
          ? -Math.round(
              (((productSummary?.lowStockItems || 0) +
                (productSummary?.outOfStockItems || 0)) /
                (productSummary?.totalItems || 1)) *
                100,
            )
          : 0,
      sub: `${productSummary?.totalItems || 0} ${t('reports.items')}`,
      bg: 'bg-[#F4FAED]',
      iconBg: 'bg-linear-to-br from-[#A6DB64] to-[#7CC43D]',
      Icon: Landmark,
    },
  ];

  return (
    <div className='rounded-3xl border border-slate-100 bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {cards.map((card) => {
          const isPositive = card.trendPct >= 0;
          const Icon = card.Icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl ${card.bg} p-4 sm:p-5 transition hover:-translate-y-0.5`}
            >
              <div
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${card.iconBg}`}
              >
                <Icon size={18} />
              </div>

              <p className='mt-3.5 text-xs font-medium text-slate-500 truncate'>
                {card.label}
              </p>

              <p className='mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-[#1B1E2B]'>
                {isLoading ? '...' : card.value}
              </p>
              <p className='mt-0.5 text-[11px] font-semibold text-slate-500'>
                {isLoading ? '...' : card.khr}
              </p>

              <div className='mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold'>
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    isPositive ? 'text-teal-600' : 'text-rose-500'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp size={12} />
                  ) : (
                    <TrendingDown size={12} />
                  )}
                  {Math.abs(card.trendPct)}%
                </span>
                <span className='text-slate-400 font-medium truncate'>
                  {card.sub}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
