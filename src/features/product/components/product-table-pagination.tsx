import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Table } from '@tanstack/react-table';
import type { Product } from '@/services/product';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly table: Table<Product>;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly pageCount: number;
  readonly totalRows: number;
}

export function ProductTablePagination({
  table,
  pageIndex,
  pageSize,
  pageCount,
  totalRows,
}: Props) {
  const { t } = useLanguage();
  const startRow = totalRows > 0 ? pageIndex * pageSize + 1 : 0;
  const endRow = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-500 font-medium'>
      <p className='text-center sm:text-left'>
        {t('products.productsCount', { count: `${startRow}-${endRow}`, total: totalRows })}
      </p>

      <div className='flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto'>
        <button
          type='button'
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className='flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer'
        >
          <ChevronLeft size={18} />
        </button>

        <span className='text-sm font-semibold text-slate-700'>
          {t('common.pageOf', { page: pageIndex + 1, total: pageCount || 1 })}
        </span>

        <button
          type='button'
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className='flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer'
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
