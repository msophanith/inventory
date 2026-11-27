import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Image as ImageIcon, Loader2, Trash2, UploadCloud } from 'lucide-react';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { gooeyToast } from 'goey-toast';
import type { ProductFormValues } from '@/features/product/schema/product.schema';
import { ImageValidationError, uploadProductImage } from '@/services/storage';
import { useLanguage } from '@/i18n/language-context';

interface Props {
  readonly register: UseFormRegister<ProductFormValues>;
  readonly setValue: UseFormSetValue<ProductFormValues>;
  readonly watch: UseFormWatch<ProductFormValues>;
  readonly onUploadingChange?: (uploading: boolean) => void;
}

const ProductImage = ({ register, setValue, watch, onUploadingChange }: Props) => {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const imageUrl = watch('imageUrl');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      const url = await uploadProductImage(file);
      setValue('imageUrl', url, { shouldDirty: true, shouldValidate: true });
      gooeyToast.success(t('products.imageUploadSuccess'));
    } catch (err) {
      let message = t('products.imageUploadError');
      if (err instanceof ImageValidationError) {
        message = err.code === 'FILE_TOO_LARGE'
          ? t('products.imageTooLargeError')
          : t('products.invalidImageTypeError');
      } else if (err instanceof Error && err.message) {
        message = err.message;
      }
      setUploadError(message);
      gooeyToast.error(message);
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!isUploading) void handleFile(e.dataTransfer.files?.[0]);
  };

  const handleRemove = () => {
    setValue('imageUrl', '', { shouldDirty: true, shouldValidate: true });
    setUploadError(null);
  };

  return (
    <div className='rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 space-y-5 shadow-2xs'>
      <div className='flex items-center gap-2 border-b border-slate-100 pb-3'>
        <div className='flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600'>
          <ImageIcon size={18} />
        </div>
        <h2 className='font-bold text-slate-900 text-base'>{t('products.productImage')}</h2>
      </div>

      <input type='hidden' {...register('imageUrl')} />
      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        onChange={(e: ChangeEvent<HTMLInputElement>) => void handleFile(e.target.files?.[0])}
        disabled={isUploading}
        className='hidden'
      />

      {imageUrl ? (
        <div className='flex flex-col sm:flex-row items-start sm:items-center gap-4'>
          <img
            src={imageUrl}
            alt='Product preview'
            className='h-32 w-32 rounded-2xl border border-slate-200 object-cover bg-slate-50'
          />
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer active:scale-98'
            >
              {isUploading ? <Loader2 size={14} className='animate-spin' /> : <UploadCloud size={14} />}
              {isUploading ? t('products.uploadingImage') : t('products.changeImage')}
            </button>
            <button
              type='button'
              disabled={isUploading}
              onClick={handleRemove}
              className='inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50 cursor-pointer active:scale-98'
            >
              <Trash2 size={14} />
              {t('products.removeImage')}
            </button>
          </div>
        </div>
      ) : (
        <div
          role='button'
          tabIndex={0}
          onClick={() => !isUploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition cursor-pointer ${
            isDragging ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-slate-50'
          } ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
        >
          {isUploading ? <Loader2 size={28} className='mb-2 animate-spin text-indigo-600' /> : <UploadCloud size={28} className='mb-2 text-slate-400' />}
          <p className='text-sm font-semibold text-slate-700'>
            {isUploading ? t('products.uploadingImage') : t('products.uploadImagePrompt')}
          </p>
          <p className='mt-1 text-xs font-medium text-slate-400'>{t('products.imageSizeLimitHint')}</p>
        </div>
      )}

      {uploadError && <p className='text-xs font-semibold text-rose-500'>{uploadError}</p>}
    </div>
  );
};

export default ProductImage;
