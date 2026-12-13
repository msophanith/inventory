import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import type { Movement } from '@/services/movement';
import { formatCurrencyKhr, formatCurrencyUsd } from '@/utils/currency';
import { useLanguage } from '@/i18n/language-context';
import { buildMonthlySalesAndPurchases } from '../utils/panze-chart-metrics';
import { DashboardSalesChartSkeleton } from './dashboard-sales-chart-skeleton';

interface Props {
  readonly movements: Movement[];
  readonly isLoading?: boolean;
}

export function DashboardSalesPurchasesChart({ movements, isLoading }: Props) {
  const { t } = useLanguage();
  const [monthsCount, setMonthsCount] = useState<6 | 12>(6);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const handleToggleRange = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setIsSwitching(true);
    setHoveredKey(null);
    setMonthsCount((m) => (m === 6 ? 12 : 6));
    timerRef.current = window.setTimeout(() => setIsSwitching(false), 220);
  };

  const showLoading = Boolean(isLoading) || isSwitching;
  const data = useMemo(() => buildMonthlySalesAndPurchases(movements, monthsCount), [movements, monthsCount]);
  const maxVal = useMemo(() => Math.max(...data.map((d) => d.target), 100), [data]);
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(maxVal * ratio));
  const colsStyle = { gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` };

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <div className='flex items-center justify-between gap-3 mb-5'>
        <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>{t('reports.salesVsMargin')}</h2>
        <button
          type='button'
          onClick={handleToggleRange}
          disabled={showLoading}
          className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-70 cursor-pointer'
        >
          <span>{t('reports.monthsCount', { count: monthsCount })}</span>
          {showLoading ? <Loader2 size={13} className='animate-spin text-indigo-500' /> : <ChevronDown size={13} className='text-slate-400' />}
        </button>
      </div>

      <div className='relative flex gap-3 h-56'>
        <div className='flex flex-col justify-between pb-6 text-[11px] font-medium text-slate-400 text-right shrink-0 w-11'>
          {yTicks.map((tick, idx) => (
            <span key={idx}>{tick >= 1000 ? `$${(tick / 1000).toFixed(1)}k` : `$${tick}`}</span>
          ))}
        </div>

        <div className='relative flex-1 flex flex-col justify-end'>
          <div className='pointer-events-none absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between'>
            {yTicks.map((_, idx) => <div key={idx} className='w-full border-t border-slate-100' />)}
          </div>

          {showLoading ? (
            <DashboardSalesChartSkeleton data={data} />
          ) : (
            <div className='relative z-10 flex-1 grid gap-2 sm:gap-4 items-end pb-6 pt-1' style={colsStyle}>
              {data.map((pt) => {
                const targetH = pt.target > 0 ? Math.max(6, Math.round((pt.target / maxVal) * 100)) : 0;
                const salesH = pt.target > 0 && pt.sales > 0 ? Math.min(100, Math.max(4, Math.round((pt.sales / pt.target) * 100))) : 0;
                const purchH = pt.purchases > 0 ? Math.max(4, Math.round((pt.purchases / maxVal) * 100)) : 0;

                return (
                  <div
                    key={pt.key}
                    onMouseEnter={() => setHoveredKey(pt.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    className='relative flex h-full items-end justify-center gap-1 sm:gap-1.5 group cursor-pointer'
                  >
                    {hoveredKey === pt.key && (
                      <div className='absolute -top-14 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[#0F111A] px-3 py-2 text-[10px] text-white shadow-xl pointer-events-none'>
                        <p className='font-bold text-slate-300 mb-0.5'>{pt.label}</p>
                        <p className='text-rose-300 font-semibold'>{t('reports.revenue')}: {formatCurrencyUsd(pt.sales)} ({formatCurrencyKhr(pt.sales)})</p>
                        <p className='text-indigo-300 font-semibold'>{t('reports.costOfGoods')}: {formatCurrencyUsd(pt.purchases)} ({formatCurrencyKhr(pt.purchases)})</p>
                      </div>
                    )}

                    <div style={{ height: `${targetH}%` }} className='relative flex w-3.5 sm:w-5 items-end overflow-hidden rounded-t-md bg-[#ECEEF4]'>
                      <div style={{ height: `${salesH}%` }} className='w-full rounded-t-md bg-linear-to-b from-[#FF9A85] to-[#F25656] transition-all duration-300' />
                    </div>
                    <div style={{ height: `${purchH}%` }} className='w-3.5 sm:w-5 rounded-t-md bg-linear-to-b from-[#B99FFF] to-[#8C70F6] transition-all duration-300' />
                  </div>
                );
              })}
            </div>
          )}

          <div className='grid text-center text-[11px] font-medium text-slate-500' style={colsStyle}>
            {data.map((pt) => <span key={`lbl-${pt.key}`}>{pt.label}</span>)}
          </div>
        </div>
      </div>

      <div className='mt-4 flex flex-wrap items-center justify-center gap-5 text-[11px] font-medium text-slate-500'>
        <span className='inline-flex items-center gap-1.5'><span className='h-2 w-4 rounded-full bg-[#E5E7F0]' />{t('reports.target')}</span>
        <span className='inline-flex items-center gap-1.5'><span className='h-2 w-4 rounded-full bg-linear-to-r from-[#FF9A85] to-[#F25656]' />{t('reports.revenue')}</span>
        <span className='inline-flex items-center gap-1.5'><span className='h-2 w-4 rounded-full bg-linear-to-r from-[#B99FFF] to-[#8C70F6]' />{t('reports.costOfGoods')}</span>
      </div>
    </div>
  );
}
