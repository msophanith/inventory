import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { useLanguage } from '@/i18n/language-context';

import ProductBasicInfo from './product-basic-info';
import ProductPricing from './product-pricing';
import ProductInventory from './product-inventory';
import ProductImage from './product-image';

import {
  createProductSchema,
  type ProductFormValues,
} from '@/features/product/schema/product.schema';

interface Props {
  readonly defaultValues?: ProductFormValues;
  readonly onSubmit: (data: ProductFormValues) => void;
  readonly loading?: boolean;
}

const ProductForm = ({ defaultValues, onSubmit, loading }: Props) => {
  const { t } = useLanguage();
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const schema = useMemo(() => createProductSchema(t), [t]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<ProductFormValues>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    defaultValues: {
      id: '',
      unit: 'pcs',
      quantity: 0,
      minStock: 1,
      ...defaultValues,
    },
  });

  const watchName = watch('name');

  useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
    }
  }, [defaultValues, reset]);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className='space-y-6 min-w-0 w-full'
    >
      <ProductBasicInfo
        register={register}
        setValue={setValue}
        watchName={watchName}
        errors={errors}
      />

      <ProductPricing register={register} errors={errors} />

      <ProductInventory register={register} errors={errors} />

      <ProductImage
        register={register}
        setValue={setValue}
        watch={watch}
        onUploadingChange={setIsUploadingImage}
      />

      {/* Save Actions Bar */}
      <div className='flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2'>
        <button
          type='submit'
          disabled={loading || isUploadingImage}
          className='flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer active:scale-98'
        >
          <Save size={18} />
          <span>{loading ? t('products.savingProduct') : t('products.saveProduct')}</span>
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
