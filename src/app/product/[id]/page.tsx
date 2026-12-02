import type { Metadata } from 'next';
import styles from './page.module.css';
import { getProductById, getProducts } from '@/lib/actions/firestore';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ProductActions from './ProductActions';
import ProductGallery from './ProductGallery';
import ProductReviews from './ProductReviews';
import ProductCard from '@/components/ProductCard';
import { getProductReviewStats } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product || product.isActive === false) {
    return { title: 'Product Not Found' };
  }
  return {
    title: product.name,
    description: product.description?.slice(0, 155) || `Buy ${product.name} online at Bbetter.`,
    alternates: {
      canonical: `https://bbetter.shop/product/${id}`,
    },
    openGraph: {
      title: product.name,
      description: product.description?.slice(0, 155) || `Buy ${product.name} online at Bbetter.`,
      images: product.image ? [{ url: product.image }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, allProducts] = await Promise.all([getProductById(id), getProducts()]);

  if (!product || product.isActive === false) {
    notFound();
  }

  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || 0;
  const hasDiscount = mrp > price;
  const discount = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const images = (product as typeof product & { images?: string[] }).images || (product.image ? [product.image] : []);
  const { averageRating, reviewCount, approvedReviews } = getProductReviewStats(product);

  const relatedProducts = allProducts
    .filter(p => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.name,
    image: images.length > 0 ? images : undefined,
    offers: {
      '@type': 'Offer',
      url: `https://bbetter.shop/product/${product.id}`,
      priceCurrency: 'INR',
      price,
      availability: product.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  };

  if (reviewCount > 0) {
    productJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: averageRating,
      reviewCount,
    };
  }

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <nav aria-label="Breadcrumb" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', paddingTop: '1.5rem' }}>
        <Link href="/">Home</Link> / <Link href="/shop">Shop</Link>
        {product.category && (
          <>
            {' / '}
            <Link href={`/category/${product.category}`} style={{ textTransform: 'capitalize' }}>
              {product.category}
            </Link>
          </>
        )}
        {' / '}
        <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>{product.name}</span>
      </nav>

      <div className={styles.productPage}>
        <div className={styles.grid}>
          {/* Media Section */}
          <ProductGallery images={images} name={product.name} />

          {/* Info Section */}
          <div className={styles.infoSection}>
            {product.tag && <span className={styles.badge}>{product.tag}</span>}
            <h1 className={styles.title}>{product.name}</h1>

            <a href="#reviews" className={styles.rating} style={{ textDecoration: 'none' }}>
              {reviewCount > 0 ? (
                <>
                  <span style={{ color: '#d97706' }}>★</span>
                  <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>{averageRating.toFixed(1)}</span>
                  <span className={styles.reviewsLink}>({reviewCount} review{reviewCount === 1 ? '' : 's'})</span>
                </>
              ) : (
                <span className={styles.reviewsLink}>No reviews yet · Be the first to review</span>
              )}
            </a>

            <div className={styles.priceBlock}>
              <span className={styles.price}>₹{price.toLocaleString('en-IN')}</span>
              {hasDiscount && (
                <>
                  <span className={styles.mrp}>₹{mrp.toLocaleString('en-IN')}</span>
                  <span style={{ color: 'var(--success)', fontWeight: 700 }}>{discount}% OFF</span>
                </>
              )}
            </div>

            {product.stock === 0 ? (
              <div className={styles.urgencyBox} style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
                <span>Currently Out of Stock</span>
              </div>
            ) : typeof product.stock === 'number' && product.stock < 10 ? (
              <div className={styles.urgencyBox}>
                <span>Limited Stock! Only {product.stock} left.</span>
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 600 }}>
                In Stock · Ready to Ship
              </div>
            )}

            <p style={{ color: 'var(--text-muted)', lineHeight: 1.65 }}>
              {product.description || 'No description available for this product.'}
            </p>

            {product.features && product.features.length > 0 && (
              <ul className={styles.benefitsList}>
                {product.features.map((benefit, idx) => (
                  <li key={idx} className={styles.benefitItem}>
                    <svg className={styles.benefitIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            )}

            <ProductActions
              product={{
                id: product.id,
                name: product.name,
                price,
                image: product.image,
                category: product.category,
                stock: product.stock,
                isCODEnabled: product.isCODEnabled,
                isOnlinePaymentEnabled: product.isOnlinePaymentEnabled,
              }}
            />

            <div className={styles.trustBadges}>
              <div className={styles.trustBadge}>
                <span>Free Standard Shipping</span>
              </div>
              <div className={styles.trustBadge}>
                <span>{product.isCODEnabled !== false ? 'COD Available' : 'Online Payment'}</span>
              </div>
              <div className={styles.trustBadge}>
                <span>Secure Razorpay Checkout</span>
              </div>
            </div>

            {/* Shipping & Return Details */}
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <details style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0.85rem 1rem', background: 'var(--surface)' }}>
                <summary style={{ fontWeight: 600, cursor: 'pointer', fontSize: '0.92rem' }}>Shipping &amp; Delivery</summary>
                <p style={{ marginTop: '0.5rem', fontSize: '0.87rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Orders are processed promptly and can be tracked anytime via our <Link href="/track-order" style={{ textDecoration: 'underline' }}>Track Order</Link> page.
                </p>
              </details>
              <details style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0.85rem 1rem', background: 'var(--surface)' }}>
                <summary style={{ fontWeight: 600, cursor: 'pointer', fontSize: '0.92rem' }}>Returns &amp; Support</summary>
                <p style={{ marginTop: '0.5rem', fontSize: '0.87rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  For damaged or incorrect items, please review our <Link href="/shipping-returns" style={{ textDecoration: 'underline' }}>Shipping &amp; Returns</Link> policy or reach us via <Link href="/contact" style={{ textDecoration: 'underline' }}>Contact Us</Link>.
                </p>
              </details>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <ProductReviews
          productId={product.id}
          approvedReviews={approvedReviews}
          averageRating={averageRating}
        />

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section style={{ marginTop: '4rem', borderTop: '1px solid var(--border)', paddingTop: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>You May Also Like</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.35rem' }}>
              {relatedProducts.map(rel => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
