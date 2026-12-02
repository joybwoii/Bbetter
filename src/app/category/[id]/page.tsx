import type { Metadata } from 'next';
import { getProducts, getCategories } from '@/lib/actions/firestore';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import ProductFilter from '@/components/ProductFilter';
import ProductCard from '@/components/ProductCard';
import { getProductReviewStats } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const categories = await getCategories();
  const categoryInfo = categories.find(c => c.id === id);
  if (!categoryInfo) return { title: 'Category Not Found' };
  return {
    title: `${categoryInfo.name} Fragrances`,
    description: categoryInfo.description || `Explore ${categoryInfo.name} perfumes and fragrances at Bbetter.`,
    alternates: { canonical: `https://bbetter.shop/category/${id}` },
  };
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

  const sortedProducts = [...products];
  if (sort === 'price-asc') {
    sortedProducts.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    sortedProducts.sort((a, b) => b.price - a.price);
  } else if (sort === 'most-selling') {
    sortedProducts.sort((a, b) => getProductReviewStats(b).reviewCount - getProductReviewStats(a).reviewCount);
  } else if (sort === 'rating') {
    sortedProducts.sort((a, b) => getProductReviewStats(b).averageRating - getProductReviewStats(a).averageRating);
  } else if (sort === 'newest') {
    sortedProducts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }

  return (
    <div className={styles.categoryPage}>
      <nav aria-label="Breadcrumb" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
        <Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>{categoryInfo.name}</span>
      </nav>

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
            {sortedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : (
        <div className={styles.noProducts}>
          <p>No products currently available in {categoryInfo.name}. Check back soon!</p>
          <Link href="/shop" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Browse All Fragrances
          </Link>
        </div>
      )}
    </div>
  );
}
