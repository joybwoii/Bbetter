"use client";
import Link from 'next/link';
import { Product } from '@/types';
import { useWishlist } from '@/context/WishlistContext';
import ProductCard from './ProductCard';

export default function WishlistClient({ products }: { products: Product[] }) {
  const { wishlistIds, isInitialized } = useWishlist();

  if (!isInitialized) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.35rem' }}>
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="skeleton" style={{ height: '360px' }} />
        ))}
      </div>
    );
  }

  const savedProducts = products.filter(p => wishlistIds.includes(p.id));

  if (savedProducts.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1.5rem', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>Your wishlist is empty</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          Tap the heart icon on any fragrance to save it here for later.
        </p>
        <Link href="/shop" className="btn btn-primary">
          Explore Fragrances
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.35rem' }}>
      {savedProducts.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
