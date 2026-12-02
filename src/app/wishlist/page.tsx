import type { Metadata } from 'next';
import { getProducts } from '@/lib/actions/firestore';
import WishlistClient from '@/components/WishlistClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Wishlist',
  description: 'View your saved Bbetter fragrances.',
};

export default async function WishlistPage() {
  const products = await getProducts();

  return (
    <div className="container" style={{ padding: '3rem 1.5rem 5rem', minHeight: '60vh' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>My Wishlist</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Your saved fragrances ready to add to cart whenever you are.
      </p>
      <WishlistClient products={products} />
    </div>
  );
}
