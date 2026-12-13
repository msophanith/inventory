import { useMemo, useState } from 'react';
import { ChevronDown, TrendingDown, TrendingUp } from 'lucide-react';
import type { Movement } from '@/services/movement';
import { useLanguage } from '@/i18n/language-context';
import { buildStockHistoryStats } from '../utils/panze-activity-metrics';

interface Props {
  readonly movements: Movement[];
}

export function DashboardStockHistoryCard({ movements }: Props) {
  const { t } = useLanguage();
  const [days, setDays] = useState<7 | 30 | 'ALL'>(7);

  const stats = useMemo(
    () => buildStockHistoryStats(movements, days),
    [movements, days],
  );

  const cycleDays = () => {
    setDays((prev) => (prev === 7 ? 30 : prev === 30 ? 'ALL' : 7));
  };

  const rows = [
    {
      label: t('movement.out'),
      value: stats.salesItems,
      positive: true,
      badge: `${stats.salesItems} ${t('reports.units')}`,
    },
    {
      label: t('movement.return'),
      value: stats.salesReturnItems,
      positive: false,
      badge: `${stats.salesReturnItems} ${t('reports.units')}`,
    },
    {
      label: t('movement.in'),
      value: stats.purchaseItems,
      positive: true,
      badge: `${stats.purchaseItems} ${t('reports.units')}`,
    },
    {
      label: t('reports.damageLoss'),
      value: stats.damagedItems,
      positive: false,
      badge: `${stats.damagedItems} ${t('reports.units')}`,
    },
  ];

  const periodLabel =
    days === 7
      ? t('reports.last7Days')
      : days === 30
        ? t('reports.thisMonth')
        : t('reports.allTime');

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <div className='flex items-center justify-between gap-2 mb-4'>
        <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>
          {t('reports.stockMovement')}
        </h2>

        <button
          type='button'
          onClick={cycleDays}
          className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer'
        >
          <span>{periodLabel}</span>
          <ChevronDown size={13} className='text-slate-400' />
        </button>
      </div>

      <div className='space-y-3 flex-1 flex flex-col justify-between'>
        {rows.map((row) => (
          <div
            key={row.label}
            className='flex items-center justify-between rounded-2xl bg-[#F7F8FC] px-4 py-3 transition hover:bg-[#F1F3FA]'
          >
            <div>
              <p className='text-[11px] font-medium text-slate-400'>
                {row.label}
              </p>
              <p className='mt-0.5 text-xl font-extrabold text-[#1B1E2B]'>
                {row.value.toLocaleString()}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                row.positive ? 'text-teal-600' : 'text-rose-500'
              }`}
            >
              {row.positive ? (
                <TrendingUp size={13} />
              ) : (
                <TrendingDown size={13} />
              )}
              {row.badge}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
