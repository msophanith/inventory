import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Movement } from '@/services/movement';
import { formatCurrencyKhr, formatCurrencyUsd } from '@/utils/currency';
import { useLanguage } from '@/i18n/language-context';
import { buildPaymentsSeries } from '../utils/panze-activity-metrics';

interface Props {
  readonly movements: Movement[];
}

export function DashboardPaymentsLineChart({ movements }: Props) {
  const { t } = useLanguage();
  const [days, setDays] = useState<7 | 15 | 30>(15);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => buildPaymentsSeries(movements, days), [movements, days]);
  const maxVal = useMemo(() => Math.max(...points.flatMap((p) => [p.received, p.sent]), 100) * 1.1, [points]);

  const width = 520;
  const height = 180;
  const padX = 12;
  const padY = 14;

  const coords = useMemo(() => {
    return points.map((p, i) => {
      const x = padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
      const yRec = height - padY - (p.received / maxVal) * (height - padY * 2);
      const ySent = height - padY - (p.sent / maxVal) * (height - padY * 2);
      return { ...p, x, yRec, ySent };
    });
  }, [points, maxVal]);

  const receivedPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yRec}`).join(' ');
  const sentPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.ySent}`).join(' ');
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((r) => Math.round(maxVal * r));
  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <div className='flex items-center justify-between gap-3 mb-4'>
        <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>
          {t('reports.revenueTrend')}
        </h2>
        <button
          type='button'
          onClick={() => setDays((d) => (d === 15 ? 30 : d === 30 ? 7 : 15))}
          className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer'
        >
          <span>{t('reports.daysCount', { count: days })}</span>
          <ChevronDown size={13} className='text-slate-400' />
        </button>
      </div>

      <div className='relative flex gap-3'>
        <div className='flex flex-col justify-between pb-6 text-[11px] font-medium text-slate-400 text-right w-11 shrink-0'>
          {yTicks.map((tick, idx) => (
            <span key={idx}>{tick >= 1000 ? `$${(tick / 1000).toFixed(1)}K` : `$${tick}`}</span>
          ))}
        </div>

        <div className='relative flex-1 min-w-0'>
          {hovered && (
            <div className='absolute right-2 top-0 z-20 rounded-xl bg-[#0F111A] px-3 py-2 text-[10px] text-white shadow-lg pointer-events-none'>
              <p className='font-bold text-slate-300 mb-0.5'>{t('reports.dayLabel', { label: hovered.label })}</p>
              <p className='text-indigo-300 font-semibold'>
                {t('reports.revenue')}: {formatCurrencyUsd(hovered.received)} ({formatCurrencyKhr(hovered.received)})
              </p>
              <p className='text-rose-300 font-semibold'>
                {t('reports.costOfGoods')}: {formatCurrencyUsd(hovered.sent)} ({formatCurrencyKhr(hovered.sent)})
              </p>
            </div>
          )}

          <svg viewBox={`0 0 ${width} ${height}`} className='h-48 w-full overflow-visible'>
            {[0, 0.25, 0.5, 0.75, 1].map((r, i) => (
              <line key={i} x1={padX} x2={width - padX} y1={padY + r * (height - padY * 2)} y2={padY + r * (height - padY * 2)} stroke='#F1F5F9' strokeWidth='1' />
            ))}
            {sentPath && <path d={sentPath} fill='none' stroke='#F35B5B' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />}
            {receivedPath && <path d={receivedPath} fill='none' stroke='#6675F7' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />}
            {coords.map((c, idx) => (
              <g key={idx} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)} className='cursor-pointer'>
                <circle cx={c.x} cy={c.ySent} r='3.5' fill='#FFFFFF' stroke='#F35B5B' strokeWidth='2' />
                <circle cx={c.x} cy={c.yRec} r='3.5' fill='#FFFFFF' stroke='#6675F7' strokeWidth='2' />
                <rect x={c.x - 10} y={0} width='20' height={height} fill='transparent' />
              </g>
            ))}
          </svg>

          <div className='mt-1 flex items-center justify-between px-2 text-[10px] font-medium text-slate-400'>
            {coords.filter((_, i) => days <= 15 || i % 2 === 0).map((c, idx) => (
              <span key={idx}>{c.label}</span>
            ))}
          </div>
        </div>
      </div>

      <div className='mt-4 flex flex-wrap items-center justify-center gap-6 text-[11px] font-medium text-slate-500'>
        <span className='inline-flex items-center gap-1.5'>
          <span className='h-2 w-4 rounded-full bg-[#F35B5B]' />
          {t('reports.costOfGoods')}
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='h-2 w-4 rounded-full bg-[#6675F7]' />
          {t('reports.revenue')}
        </span>
      </div>
    </div>
  );
}
