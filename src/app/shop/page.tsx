import type { Metadata } from 'next';
import { getProducts, getCategories } from '@/lib/actions/firestore';
import ShopCatalog from '@/components/ShopCatalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop All Fragrances',
  description: 'Browse all Bbetter Eau de Parfum, body sprays, and luxury fragrance gift sets with category, price, and rating filters.',
  alternates: {
    canonical: 'https://bbetter.shop/shop',
  },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const initialSort = typeof params?.sort === 'string' ? params.sort : 'default';
  const initialCategory = typeof params?.category === 'string' ? params.category : 'all';
  const initialQuery = typeof params?.q === 'string' ? params.q : '';

  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  return (
    <div className="container" style={{ padding: '3rem 1.5rem 5rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: 'clamp(1.85rem, 4vw, 2.5rem)', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Shop All Fragrances
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
          Explore our complete collection with live stock, genuine customer ratings, and instant filtering.
        </p>
      </div>

      <ShopCatalog
        products={products}
        categories={categories}
        initialSort={initialSort}
        initialCategory={initialCategory}
        initialQuery={initialQuery}
      />
    </div>
  );
}
