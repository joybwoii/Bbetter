"use client";
import React, { useState } from 'react';
import { useCart, CartItem } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/context/ToastContext';
import styles from './page.module.css';
import { useRouter } from 'next/navigation';

interface ProductActionsProps {
  product: {
    id: string;
    name: string;
    price: number;
    image?: string;
    category?: string;
    stock?: number;
    isCODEnabled?: boolean;
    isOnlinePaymentEnabled?: boolean;
  };
}

export default function ProductActions({ product }: ProductActionsProps) {
  const { addToCart, setIsCartOpen } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { success } = useToast();
  const router = useRouter();

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isBuying, setIsBuying] = useState(false);

  const isOutOfStock = product.stock === 0;
  const maxQty = typeof product.stock === 'number' && product.stock > 0 ? product.stock : 99;
  const wishlisted = isInWishlist(product.id);

  const buildCartItem = (): CartItem => ({
    id: product.id,
    name: product.name,
    price: product.price,
    quantity,
    image: product.image,
    category: product.category,
    stock: product.stock,
    isCODEnabled: product.isCODEnabled,
    isOnlinePaymentEnabled: product.isOnlinePaymentEnabled,
  });

  const handleAddToCart = async () => {
    if (isAdding || isBuying || isOutOfStock) return;
    setIsAdding(true);
    addToCart(buildCartItem());
    success(`Added ${quantity} × "${product.name.slice(0, 28)}" to cart`);
    setIsAdding(false);
  };

  const handleBuyNow = async () => {
    if (isAdding || isBuying || isOutOfStock) return;
    setIsBuying(true);
    addToCart(buildCartItem());
    setIsCartOpen(false);
    setIsBuying(false);
    router.push('/checkout');
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        success('Product link copied to clipboard');
      }
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
      {/* Quantity Selector */}
      {!isOutOfStock && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Quantity</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', overflow: 'hidden', background: 'var(--surface)' }}>
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              style={{ padding: '0.45rem 0.9rem', fontWeight: 700, fontSize: '1rem' }}
            >
              −
            </button>
            <span style={{ minWidth: '2rem', textAlign: 'center', fontWeight: 600, fontSize: '0.9rem' }}>
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
              style={{ padding: '0.45rem 0.9rem', fontWeight: 700, fontSize: '1rem' }}
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Primary CTAs */}
      <div className={styles.actions}>
        <button
          type="button"
          className={`btn btn-primary ${styles.buyNowBtn}`}
          onClick={handleBuyNow}
          disabled={isAdding || isBuying || isOutOfStock}
        >
          {isBuying && <span className="spinner"></span>}
          {isOutOfStock ? 'Out of Stock' : isBuying ? 'Processing...' : 'Buy Now'}
        </button>
        <button
          type="button"
          className={`btn btn-outline ${styles.buyNowBtn}`}
          onClick={handleAddToCart}
          disabled={isAdding || isBuying || isOutOfStock}
        >
          {isAdding && <span className="spinner spinner-primary"></span>}
          {isOutOfStock ? 'Unavailable' : isAdding ? 'Adding...' : 'Add to Cart'}
        </button>
      </div>

      {/* Wishlist & Share */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => {
            toggleWishlist(product.id);
            success(wishlisted ? 'Removed from wishlist' : 'Saved to wishlist');
          }}
          className="btn btn-outline"
          style={{ padding: '0.5rem 1.1rem', fontSize: '0.78rem' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill={wishlisted ? '#dc2626' : 'none'} stroke={wishlisted ? '#dc2626' : 'currentColor'} strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          {wishlisted ? 'Wishlisted' : 'Add to Wishlist'}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="btn btn-outline"
          style={{ padding: '0.5rem 1.1rem', fontSize: '0.78rem' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          Share
        </button>
      </div>

      {/* Mobile Sticky Quick-Buy Bar */}
      <div className={styles.mobileStickyBar}>
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>₹{(product.price * quantity).toLocaleString('en-IN')}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flex: 1, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleAddToCart}
            disabled={isAdding || isBuying || isOutOfStock}
            style={{ padding: '0.65rem 1rem', fontSize: '0.78rem' }}
          >
            {isOutOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleBuyNow}
            disabled={isAdding || isBuying || isOutOfStock}
            style={{ padding: '0.65rem 1.15rem', fontSize: '0.78rem' }}
          >
            {isOutOfStock ? 'Out of Stock' : 'Buy Now'}
          </button>
        </div>
      </div>
    </div>
  );
}
