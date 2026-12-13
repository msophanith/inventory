import { useMemo, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Movement, MovementType } from '@/services/movement';
import { formatCurrencyKhr, formatCurrencyUsd } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly movements: Movement[];
  readonly isLoading?: boolean;
}

type FilterOption = 'ALL' | MovementType;

const STATUS_BADGE: Record<MovementType, string> = {
  OUT: 'bg-[#EAF7D6] text-[#5B8C1B]',
  IN: 'bg-[#EEF0FF] text-[#5260D6]',
  RETURN: 'bg-[#FFE8E5] text-[#D94A3D]',
};

export function DashboardRecentInvoicesTable({ movements, isLoading }: Props) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterOption>('ALL');

  const rows = useMemo(() => {
    const filtered = filter === 'ALL' ? movements : movements.filter((m) => m.type === filter);
    return filtered.slice(0, 7);
  }, [movements, filter]);

  const cycleFilter = () => {
    const order: FilterOption[] = ['ALL', 'OUT', 'IN', 'RETURN'];
    setFilter((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  };

  const filterLabel =
    filter === 'ALL'
      ? t('common.all')
      : filter === 'OUT'
        ? t('movement.out')
        : filter === 'IN'
          ? t('movement.in')
          : t('movement.return');

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      {/* Header */}
      <div className='flex items-center justify-between gap-3 mb-4'>
        <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>
          {t('reports.recentActivity')}
        </h2>

        <button
          type='button'
          onClick={cycleFilter}
          className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer'
        >
          <span>{filterLabel}</span>
          <ChevronDown size={13} className='text-slate-400' />
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className='space-y-2.5'>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className='h-10 animate-pulse rounded-xl bg-slate-50' />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className='py-12 text-center text-xs font-medium text-slate-400'>
          {t('reports.noSalesDataYet')}
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[540px] text-left border-collapse'>
            <thead>
              <tr className='rounded-xl bg-[#F7F8FC] text-[11px] font-semibold text-slate-400'>
                <th className='py-2.5 pl-3 pr-2 rounded-l-xl'>{t('reports.idColumn')}</th>
                <th className='py-2.5 px-2'>{t('products.productName')}</th>
                <th className='py-2.5 px-2'>{t('reports.dateRange')}</th>
                <th className='py-2.5 px-2 text-right'>{t('reports.total')}</th>
                <th className='py-2.5 pl-2 pr-3 text-right rounded-r-xl'>
                  {t('common.status')}
                </th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100/80 text-xs'>
              {rows.map((m) => {
                const amount = Math.abs(m.quantity || 0) * (m.unitPrice ?? m.product?.sellPrice ?? 0);
                const statusLabel = m.type === 'OUT' ? t('movement.out') : m.type === 'IN' ? t('movement.in') : t('movement.return');

                return (
                  <tr
                    key={m.id}
                    onClick={() => navigate('/movement')}
                    className='group transition hover:bg-slate-50/70 cursor-pointer'
                  >
                    <td className='py-2.5 pl-3 pr-2'>
                      <div className='flex items-center gap-2 text-slate-500 font-medium'>
                        <span className='flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-200 text-slate-400 group-hover:border-slate-300'>
                          <Plus size={10} />
                        </span>
                        <span className='truncate max-w-[90px]'>
                          {m.reference || `#${m.id.slice(0, 6)}`}
                        </span>
                      </div>
                    </td>

                    <td className='py-2.5 px-2 font-semibold text-[#1B1E2B] truncate max-w-[160px]'>
                      {m.product?.name || t('reports.stockMovement')}
                    </td>

                    <td className='py-2.5 px-2 text-slate-400 font-medium whitespace-nowrap'>
                      {formatDate(m.createdAt, 'dd MMM yyyy', '')}
                    </td>

                    <td className='py-2.5 px-2 text-right whitespace-nowrap'>
                      <span className='font-semibold text-[#1B1E2B]'>
                        {formatCurrencyUsd(amount)}
                      </span>
                      <span className='block text-[10px] text-slate-400'>
                        {formatCurrencyKhr(amount)}
                      </span>
                    </td>

                    <td className='py-2.5 pl-2 pr-3 text-right'>
                      <span
                        className={`inline-block rounded-lg px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE[m.type]}`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
