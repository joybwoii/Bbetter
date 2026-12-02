import type { Metadata } from 'next';
import { getProducts } from '@/lib/actions/firestore';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search Fragrances',
  description: 'Search Bbetter fragrances by product name, category, or tag.',
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim() : '';

  const allProducts = await getProducts();

  const filteredProducts = query
    ? allProducts.filter(p =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(query.toLowerCase())) ||
        (p.category && p.category.toLowerCase().includes(query.toLowerCase())) ||
        (p.tag && p.tag.toLowerCase().includes(query.toLowerCase()))
      )
    : allProducts;

  return (
    <div className="container" style={{ padding: '3rem 1.5rem 5rem', minHeight: '60vh' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
        {query ? `Search Results for "${query}"` : 'Search Fragrances'}
      </h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        {filteredProducts.length} result(s) found
      </p>

      {filteredProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 1.5rem', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>No products found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Try checking your spelling or browsing our full catalogue.</p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/shop" className="btn btn-primary">
              Browse All Products
            </Link>
            <Link href="/" className="btn btn-outline">
              Back to Home
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.35rem' }}>
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
