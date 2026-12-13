import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly open: boolean;
  readonly src: string;
  readonly alt: string;
  readonly onClose: () => void;
}

const ProductImageLightbox = ({ open, src, alt, onClose }: Props) => {
  const { t } = useLanguage();
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label={alt}
      onClick={onClose}
      className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-150'
    >
      <button
        type='button'
        onClick={onClose}
        aria-label={t('products.closeImagePreview')}
        className='absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer'
      >
        <X size={20} />
      </button>

      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className='max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl'
      />
    </div>
  );
};

export default ProductImageLightbox;
