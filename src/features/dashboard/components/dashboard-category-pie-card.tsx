import { useMemo } from 'react';
import type { Movement } from '@/services/movement';
import type { ProductSummary } from '@/services/product';
import { useLanguage } from '@/i18n/language-context';
import { buildCategoryShare } from '../utils/panze-chart-metrics';

interface Props {
  readonly movements: Movement[];
  readonly productSummary?: ProductSummary;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function createSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function DashboardCategoryPieCard({ movements, productSummary }: Props) {
  const { t } = useLanguage();
  const slices = useMemo(
    () => buildCategoryShare(movements, productSummary),
    [movements, productSummary],
  );

  const total = Math.max(
    1,
    slices.reduce((s, item) => s + item.value, 0),
  );

  const computedSlices = useMemo(() => {
    return slices.reduce<
      Array<
        (typeof slices)[number] & {
          start: number;
          end: number;
          sweep: number;
          labelPos: { x: number; y: number };
        }
      >
    >((acc, slice) => {
      const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
      const sweep = (slice.value / total) * 360;
      const end = start + sweep;
      const labelPos = polarToCartesian(90, 90, 48, start + sweep / 2);
      acc.push({ ...slice, start, end, sweep, labelPos });
      return acc;
    }, []);
  }, [slices, total]);

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>
        {t('reports.categoryReport')}
      </h2>

      {/* Pie Chart SVG */}
      <div className='my-4 flex items-center justify-center'>
        <svg viewBox='0 0 180 180' className='h-44 w-44 drop-shadow-xs'>
          {computedSlices.length === 1 ? (
            <>
              <circle cx='90' cy='90' r='78' fill={computedSlices[0].color} />
              <text
                x='90'
                y='94'
                textAnchor='middle'
                className='fill-white text-[13px] font-bold'
              >
                100%
              </text>
            </>
          ) : (
            computedSlices.map((slice) => (
              <g key={slice.label}>
                <path
                  d={createSlicePath(90, 90, 78, slice.start, slice.end)}
                  fill={slice.color}
                  stroke='#FFFFFF'
                  strokeWidth='1.5'
                  className='transition-opacity hover:opacity-90'
                />
                {slice.pct >= 6 && (
                  <text
                    x={slice.labelPos.x}
                    y={slice.labelPos.y + 4}
                    textAnchor='middle'
                    className='fill-white text-[11px] font-bold pointer-events-none'
                  >
                    {slice.pct}%
                  </text>
                )}
              </g>
            ))
          )}
        </svg>
      </div>

      {/* Multi-item Pill Legend */}
      <div className='flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-600'>
        {slices.map((slice) => (
          <span key={slice.label} className='inline-flex items-center gap-1.5'>
            <span
              className='h-2 w-4 rounded-full shrink-0'
              style={{ backgroundColor: slice.color }}
            />
            <span className='truncate max-w-[96px]'>{slice.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
