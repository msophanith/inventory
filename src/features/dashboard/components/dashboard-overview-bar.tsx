import { useNavigate } from 'react-router-dom';
import { Camera, Plus, ShoppingCart } from 'lucide-react';
import { useLanguage } from '@/i18n/language-context';

export function DashboardOverviewBar() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
      <div>
        <h1 className='text-lg sm:text-xl font-bold text-[#1B1E2B] tracking-tight'>
          {t('reports.dashboard')}
        </h1>
        <p className='text-xs text-slate-400 font-medium'>
          {t('reports.analyticsDesc')}
        </p>
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        <button
          type='button'
          onClick={() => navigate('/sell')}
          className='flex items-center gap-1.5 rounded-xl bg-[#0F111A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#212536] active:scale-98 cursor-pointer'
        >
          <ShoppingCart size={14} className='text-[#A6D84F]' />
          <span>{t('reports.posTerminal')}</span>
        </button>

        <button
          type='button'
          onClick={() => navigate('/scan')}
          className='flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-98 cursor-pointer'
        >
          <Camera size={14} className='text-slate-500' />
          <span>{t('pos.scanBarcode')}</span>
        </button>

        <button
          type='button'
          onClick={() => navigate('/products/create')}
          className='flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-98 cursor-pointer'
        >
          <Plus size={14} className='text-slate-500' />
          <span>{t('products.addProduct')}</span>
        </button>
      </div>
    </div>
  );
}
