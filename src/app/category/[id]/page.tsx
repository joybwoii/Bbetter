import { getProducts, getCategories } from '@/lib/actions/firestore';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import styles from './page.module.css';
import ProductFilter from '@/components/ProductFilter';

export const dynamic = 'force-dynamic';

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ id: c.id }));
}

export default async function CategoryPage({ 
  params,
  searchParams,
}: { 
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const sort = typeof resolvedSearchParams?.sort === 'string' ? resolvedSearchParams.sort : 'default';
  
  const categories = await getCategories();
  const categoryInfo = categories.find(c => c.id === id);

  if (!categoryInfo) {
    notFound();
  }

  const products = await getProducts(id);

  let sortedProducts = [...products];
  if (sort === 'price-asc') {
    sortedProducts.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    sortedProducts.sort((a, b) => b.price - a.price);
  } else if (sort === 'most-selling') {
    sortedProducts.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
  }

  return (
    <div className={styles.categoryPage}>
      <div className={styles.header}>
        <h1 className={styles.title}>{categoryInfo.name}</h1>
        {categoryInfo.description && (
          <p className={styles.description}>{categoryInfo.description}</p>
        )}
      </div>

      {sortedProducts.length > 0 ? (
        <>
          <ProductFilter />
          <div className={styles.productsGrid}>
            {sortedProducts.map((product) => (
            <Link href={`/product/${product.id}`} key={product.id} className={styles.productCard}>
              <div className={styles.productImageContainer}>
                {product.image ? (
                  <Image 
                    src={product.image} 
                    alt={product.name} 
                    fill 
                    className={styles.productImage}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                  />
                ) : (
                  <div style={{ color: 'var(--text-muted)' }}>No Image</div>
                )}
                {product.tag && (
                  <span style={{ position: 'absolute', top: '1rem', left: '1rem', background: 'var(--foreground)', color: 'var(--background)', padding: '0.25rem 0.5rem', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', zIndex: 10 }}>
                    {product.tag}
                  </span>
                )}
              </div>
              <div className={styles.productInfo}>
                <h3 className={styles.productTitle}>{product.name}</h3>
                <div className={styles.productRating}>
                  <span>★</span>
                  <span>{product.rating || '5.0'}</span>
                  <span className={styles.productReviews}>({product.reviews ?? (product.reviewsList?.length || 0)})</span>
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={styles.productPrice}>₹{product.price.toLocaleString('en-IN')}</span>
                  <button aria-label="View product" style={{ background: 'transparent', border: '1px solid var(--foreground)', padding: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--foreground)" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                  </button>
                </div>
              </div>
            </Link>
          ))}
          </div>
        </>
      ) : (
        <div className={styles.noProducts}>
          <p>We are currently restocking our amazing {categoryInfo.name.toLowerCase()} items. Check back soon!</p>
        </div>
      )}
    </div>
  );
}
