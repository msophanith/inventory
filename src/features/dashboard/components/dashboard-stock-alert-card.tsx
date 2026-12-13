import { CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useProduct } from '@/features/product/hooks/use-product';
import { useLanguage } from '@/i18n/language-context';

export function DashboardStockAlertCard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { useGetOutOfStockProducts, useGetLowStockProducts } = useProduct(true);
  const { data: outOfStock = [], isLoading: loadOut } =
    useGetOutOfStockProducts(8);
  const { data: lowStock = [], isLoading: loadLow } =
    useGetLowStockProducts(8);

  const items = [...outOfStock, ...lowStock.filter((l) => !outOfStock.some((o) => o.id === l.id))].slice(0, 8);
  const isLoading = loadOut || loadLow;

  return (
    <div className='flex h-full flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.02)]'>
      <div>
        <div className='flex items-center justify-between mb-4'>
          <h2 className='text-base font-bold text-[#1B1E2B] tracking-tight'>
            {t('reports.restockNeeded')}
          </h2>
          <button
            type='button'
            onClick={() => navigate('/products')}
            className='text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer'
          >
            {t('common.viewDetails')}
          </button>
        </div>

        {/* Table Header */}
        <div className='flex items-center justify-between rounded-xl bg-[#F7F8FC] px-3 py-2 text-[11px] font-semibold text-slate-400'>
          <span>{t('products.productName')}</span>
          <span>{t('products.stock')}</span>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className='mt-2 space-y-2'>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className='h-8 animate-pulse rounded-lg bg-slate-50' />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-12 text-center gap-2'>
            <CheckCircle2 size={28} className='text-emerald-500' />
            <p className='text-xs font-semibold text-emerald-700'>
              {t('reports.allProductsWellStocked')}
            </p>
          </div>
        ) : (
          <div className='divide-y divide-slate-100 mt-1'>
            {items.map((p) => {
              const isOut = p.quantity <= 0;
              return (
                <div
                  key={p.id}
                  onClick={() => navigate(`/products/${p.id}`)}
                  className='flex items-center justify-between py-2.5 px-2 text-xs transition hover:bg-slate-50/70 rounded-lg cursor-pointer'
                >
                  <span className='font-medium text-slate-700 truncate pr-3'>
                    {p.name}
                  </span>
                  <span
                    className={`font-bold shrink-0 ${
                      isOut ? 'text-rose-500' : 'text-[#1B1E2B]'
                    }`}
                  >
                    {p.quantity}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
