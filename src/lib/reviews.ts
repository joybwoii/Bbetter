import { Product, Review } from '@/types';

/**
 * Returns only reviews that are approved (or legacy admin-added reviews without a status field).
 */
export function getApprovedReviews(product: Pick<Product, 'reviewsList'>): Review[] {
  if (!Array.isArray(product.reviewsList)) return [];
  return product.reviewsList.filter(r => !r.status || r.status === 'approved');
}

/**
 * Computes genuine average rating and review count from approved reviews only.
 * Never fabricates a default rating when there are zero reviews.
 */
export function getProductReviewStats(product: Pick<Product, 'reviewsList' | 'rating' | 'reviews'>) {
  const approved = getApprovedReviews(product);
  if (approved.length > 0) {
    const sum = approved.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return {
      averageRating: Math.round((sum / approved.length) * 10) / 10,
      reviewCount: approved.length,
      approvedReviews: approved,
    };
  }
  // If product has legacy numeric fields without reviewsList, respect them only if > 0
  const count = typeof product.reviews === 'number' && product.reviews > 0 ? product.reviews : 0;
  const rating = count > 0 && typeof product.rating === 'number' && product.rating > 0 ? product.rating : 0;
  return {
    averageRating: rating,
    reviewCount: count,
    approvedReviews: [] as Review[],
  };
}
