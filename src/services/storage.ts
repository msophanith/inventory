import { v4 as uuidv4 } from 'uuid';
import { supabase } from '@/utils/supabase';

export const PRODUCT_IMAGE_BUCKET = 'product_catelog';
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export class ImageValidationError extends Error {
  readonly code: 'INVALID_TYPE' | 'FILE_TOO_LARGE';

  constructor(code: 'INVALID_TYPE' | 'FILE_TOO_LARGE', message: string) {
    super(message);
    this.code = code;
  }
}

export const validateProductImage = (file: File): void => {
  if (!file.type.startsWith('image/')) {
    throw new ImageValidationError(
      'INVALID_TYPE',
      'Please select a valid image file (PNG, JPG, WEBP, GIF).',
    );
  }

  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ImageValidationError(
      'FILE_TOO_LARGE',
      'Image file size must not exceed 5MB.',
    );
  }
};

const getFileExtension = (file: File): string => {
  const nameExt = file.name.split('.').pop()?.toLowerCase();
  if (nameExt && /^[a-z0-9]{2,5}$/.test(nameExt)) {
    return nameExt;
  }
  const mimeExt = file.type.split('/').pop()?.toLowerCase();
  return mimeExt === 'jpeg' ? 'jpg' : mimeExt || 'png';
};

export const uploadProductImage = async (file: File): Promise<string> => {
  validateProductImage(file);

  const ext = getFileExtension(file);
  const filePath = `products/${uuidv4()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data: publicUrlData } = supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(data.path);

  return publicUrlData.publicUrl;
};
