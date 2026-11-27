import { Box, ZoomIn } from 'lucide-react';

interface Props {
  readonly imageUrl?: string;
  readonly name: string;
  readonly onOpen: () => void;
}

const ProductHeroThumbnail = ({ imageUrl, name, onOpen }: Props) => (
  <div className='h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center shadow-2xs'>
    {imageUrl ? (
      <button
        type='button'
        onClick={onOpen}
        aria-label={`View ${name} image`}
        className='group relative h-full w-full cursor-pointer'
      >
        <img
          src={imageUrl}
          alt={name}
          className='h-full w-full object-cover transition duration-200 group-hover:scale-105'
        />
        <span className='absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/30 group-hover:opacity-100'>
          <ZoomIn size={20} />
        </span>
      </button>
    ) : (
      <Box size={40} className='text-slate-400' />
    )}
  </div>
);

export default ProductHeroThumbnail;
