import { getProducts } from '@/lib/actions/firestore';
import Link from 'next/link';
import Image from 'next/image';

export const dynamic = 'force-dynamic';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q : '';
  
  const allProducts = await getProducts();
  
  const filteredProducts = allProducts.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) || 
    (p.description && p.description.toLowerCase().includes(query.toLowerCase())) ||
    (p.category && p.category.toLowerCase().includes(query.toLowerCase())) ||
    (p.tag && p.tag.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="container" style={{ padding: '4rem 1rem', minHeight: '60vh' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Search Results</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>
        {filteredProducts.length} result(s) found for "{query}"
      </p>

      {filteredProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>No products found</h2>
          <p style={{ color: 'var(--text-muted)' }}>Try checking your spelling or using more general terms.</p>
          <Link href="/" className="btn btn-primary" style={{ marginTop: '1.5rem' }}>
            Back to Home
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '2rem' }}>
          {filteredProducts.map(product => (
            <Link href={`/product/${product.id}`} key={product.id} style={{ display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'inherit', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)', transition: 'all 200ms', backgroundColor: 'var(--surface)' }} className="hover-lift">
              <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', backgroundColor: 'var(--surface-hover)' }}>
                {product.image && (
                  <Image 
                    src={product.image} 
                    alt={product.name} 
                    fill 
                    style={{ objectFit: 'contain', padding: '1rem' }}
                    sizes="(max-width: 768px) 100vw, 250px"
                  />
                )}
                {product.tag && (
                  <span style={{ position: 'absolute', top: '1rem', left: '1rem', background: 'var(--foreground)', color: 'var(--background)', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600, zIndex: 10 }}>
                    {product.tag}
                  </span>
                )}
              </div>
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--primary)' }}>★</span>
                  <span>{product.rating || '5.0'}</span>
                  <span style={{ color: 'var(--text-muted)' }}>({product.reviews || (product.reviewsList?.length || 0)})</span>
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '1.125rem' }}>₹{product.price.toLocaleString('en-IN')}</span>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--foreground)', color: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
