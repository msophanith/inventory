import { useState } from 'react';
import type { Product } from '@/services/product';
import ProductHeroThumbnail from './product-hero-thumbnail';
import ProductHeroMeta from './product-hero-meta';
import ProductHeroActions from './product-hero-actions';
import ProductImageLightbox from './product-image-lightbox';

interface Props {
  readonly product: Product;
  readonly onDeleteClick: () => void;
}

const ProductHero = ({ product, onDeleteClick }: Props) => {
  const [isImageOpen, setIsImageOpen] = useState(false);

  return (
    <div className='rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm min-w-0 w-full'>
      <div className='flex flex-col gap-6 md:flex-row md:items-center md:justify-between'>
        <div className='flex flex-col sm:flex-row gap-5 items-start sm:items-center min-w-0 flex-1'>
          <ProductHeroThumbnail
            imageUrl={product.imageUrl}
            name={product.name}
            onOpen={() => setIsImageOpen(true)}
          />
          <ProductHeroMeta product={product} />
        </div>

        <ProductHeroActions
          productId={product.id}
          onDeleteClick={onDeleteClick}
        />
      </div>

      {product.imageUrl && (
        <ProductImageLightbox
          open={isImageOpen}
          src={product.imageUrl}
          alt={product.name}
          onClose={() => setIsImageOpen(false)}
        />
      )}
    </div>
  );
};

export default ProductHero;
