"use client";
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/context/ToastContext';
import { getProductReviewStats } from '@/lib/reviews';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { success } = useToast();

  const wishlisted = isInWishlist(product.id);
  const isOutOfStock = product.stock === 0;
  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || 0;
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const { averageRating, reviewCount } = getProductReviewStats(product);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart({
      id: product.id,
      name: product.name,
      price,
      quantity: 1,
      image: product.image,
      category: product.category,
      stock: product.stock,
      isCODEnabled: product.isCODEnabled,
      isOnlinePaymentEnabled: product.isOnlinePaymentEnabled,
    });
    success(`Added "${product.name.slice(0, 32)}${product.name.length > 32 ? '…' : ''}" to cart`);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    success(wishlisted ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  return (
    <article className={styles.card}>
      <div className={styles.badges}>
        {product.tag && <span className={styles.tagBadge}>{product.tag}</span>}
        {discountPct > 0 && <span className={styles.discountBadge}>{discountPct}% OFF</span>}
      </div>

      <button
        type="button"
        onClick={handleToggleWishlist}
        aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        className={`${styles.wishlistBtn} ${wishlisted ? styles.wishlistBtnActive : ''}`}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill={wishlisted ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      <Link href={`/product/${product.id}`} className={styles.imageWrap}>
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className={styles.image}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            No Image
          </div>
        )}
      </Link>

      <div className={styles.body}>
        <Link href={`/product/${product.id}`} className={styles.titleLink}>
          <h3 className={styles.title}>{product.name}</h3>
        </Link>

        <div className={styles.ratingRow}>
          {reviewCount > 0 ? (
            <>
              <span className={styles.star}>★</span>
              <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{averageRating.toFixed(1)}</span>
              <span>({reviewCount})</span>
            </>
          ) : (
            <span>No reviews yet</span>
          )}
        </div>

        <div className={styles.priceRow}>
          <span className={styles.price}>₹{price.toLocaleString('en-IN')}</span>
          {mrp > price && <span className={styles.mrp}>₹{mrp.toLocaleString('en-IN')}</span>}
        </div>

        <button
          type="button"
          className={styles.quickAddBtn}
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
        >
          {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}
