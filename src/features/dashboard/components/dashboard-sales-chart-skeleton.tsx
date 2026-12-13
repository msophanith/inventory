import type { MonthlySalesPurchasePoint } from '../utils/panze-chart-metrics';

interface Props {
  readonly data: MonthlySalesPurchasePoint[];
}

const BAR_HEIGHTS = [58, 76, 64, 88, 72, 52, 68, 82, 60, 78, 66, 74];

export function DashboardSalesChartSkeleton({ data }: Props) {
  return (
    <div
      className='relative z-10 flex-1 grid gap-2 sm:gap-4 items-end pb-6 pt-1'
      style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
    >
      {data.map((pt, idx) => {
        const h1 = BAR_HEIGHTS[idx % BAR_HEIGHTS.length];
        const h2 = Math.max(30, h1 - 14);
        return (
          <div
            key={`sk-${pt.key}`}
            className='flex h-full items-end justify-center gap-1 sm:gap-1.5'
          >
            <div
              style={{ height: `${h1}%` }}
              className='w-3.5 sm:w-5 animate-pulse rounded-t-md bg-slate-200/80'
            />
            <div
              style={{ height: `${h2}%` }}
              className='w-3.5 sm:w-5 animate-pulse rounded-t-md bg-slate-100'
            />
          </div>
        );
      })}
    </div>
  );
}
