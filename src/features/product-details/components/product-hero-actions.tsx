import { Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly productId: string;
  readonly onDeleteClick: () => void;
}

const ProductHeroActions = ({ productId, onDeleteClick }: Props) => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className='flex items-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100'>
      <button
        type='button'
        onClick={() => navigate(`/products/edit/${productId}`)}
        className='flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50 shadow-2xs transition cursor-pointer'
      >
        <Pencil size={16} />
        <span>{t('common.edit')}</span>
      </button>

      <button
        type='button'
        onClick={onDeleteClick}
        className='flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-rose-600 shadow-md shadow-rose-500/20 transition cursor-pointer'
      >
        <Trash2 size={16} />
        <span>{t('common.delete')}</span>
      </button>
    </div>
  );
};

export default ProductHeroActions;
