import { useState } from 'react';
import { Barcode, Check, Layers, MapPin } from 'lucide-react';
import type { Product } from '@/services/product';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly product: Product;
}

const ProductHeroMeta = ({ product }: Props) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopyBarcode = () => {
    if (!product.barcode) return;
    navigator.clipboard.writeText(product.barcode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className='space-y-2 min-w-0 flex-1'>
      <h1 className='text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight'>
        {product.name}
      </h1>

      {product.description && (
        <p className='text-sm text-slate-500 line-clamp-2 max-w-xl'>
          {product.description}
        </p>
      )}

      <div className='flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-600 pt-1'>
        {product.barcode && (
          <button
            type='button'
            onClick={handleCopyBarcode}
            title={t('common.copy')}
            className='inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1 text-slate-700 hover:bg-slate-200 transition cursor-pointer'
          >
            {copied ? (
              <Check size={14} className='text-emerald-600' />
            ) : (
              <Barcode size={14} className='text-slate-500' />
            )}
            <span className='font-mono'>{product.barcode}</span>
          </button>
        )}

        <span className='inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1 text-indigo-700'>
          <Layers size={14} />
          {product.category || 'General'}
        </span>

        {product.shelf && (
          <span className='inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1 text-amber-800'>
            <MapPin size={14} />
            {t('products.shelf')}: {product.shelf}
          </span>
        )}
      </div>
    </div>
  );
};

export default ProductHeroMeta;
