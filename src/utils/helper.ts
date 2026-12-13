/**
 * Calculate profit margin percentage
 *
 * Formula:
 * ((sellPrice - buyPrice) / sellPrice) * 100
 */
export const calculateMargin = (
  buyPrice: number,
  sellPrice: number,
): number => {
  if (sellPrice <= 0) {
    return 0;
  }

  return ((sellPrice - buyPrice) / sellPrice) * 100;
};
