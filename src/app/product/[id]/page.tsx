import styles from './page.module.css';
import { getProductById, getProducts } from '@/lib/actions/firestore';
import { notFound } from 'next/navigation';
import ProductActions from './ProductActions';
import ProductGallery from './ProductGallery';
import Image from 'next/image';

export const dynamic = 'force-dynamic';

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ id: p.id }));
}


export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product || product.isActive === false) {
    notFound();
  }

  // Fallback values if some fields are missing in DB
  const price = product.price || 0;
  const mrp = product.mrp || Math.round(price * 1.5);
  const discount = Math.round(((mrp - price) / mrp) * 100);
  
  // Use images plural if available, fallback to single image
  const images = (product as typeof product & { images?: string[] }).images || (product.image ? [product.image] : []);

  const benefits = product.features && product.features.length > 0 
    ? product.features 
    : [
        "Premium quality materials used",
        "Airtight and durable design",
        "100% Satisfaction Guaranteed"
      ];

  return (
    <div className="container">
      <div className={styles.productPage}>
        <div className={styles.grid}>
          {/* Media Section */}
          <ProductGallery images={images} name={product.name} />

          {/* Info Section */}
          <div className={styles.infoSection}>
            {product.tag && <span className={styles.badge}>{product.tag}</span>}
            <h1 className={styles.title}>{product.name}</h1>
            
            <div className={styles.rating}>
              <span>★★★★★</span>
              <span style={{ color: 'var(--foreground)' }}>{product.rating || '5.0'}</span>
              <span className={styles.reviewsLink}>({product.reviews || (product.reviewsList?.length || 0)} reviews)</span>
            </div>

            <div className={styles.priceBlock}>
              <span className={styles.price}>₹{price.toLocaleString('en-IN')}</span>
              {mrp > price && (
                <>
                  <span className={styles.mrp}>₹{mrp.toLocaleString('en-IN')}</span>
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>{discount}% OFF</span>
                </>
              )}
            </div>

            {product.stock === 0 ? (
              <div className={styles.urgencyBox} style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                <span>Currently Out of Stock</span>
              </div>
            ) : typeof product.stock === 'number' && product.stock < 10 && (
              <div className={styles.urgencyBox}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span>Limited Stock! Only {product.stock} left.</span>
              </div>
            )}

            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
              {product.description || 'No description available for this product.'}
            </p>

            <ul className={styles.benefitsList}>
              {benefits.map((benefit, idx) => (
                <li key={idx} className={styles.benefitItem}>
                  <svg className={styles.benefitIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <ProductActions product={{
              id: product.id,
              name: product.name,
              price: price,
              image: product.image,
              category: product.category,
              stock: product.stock,
              isCODEnabled: product.isCODEnabled,
              isOnlinePaymentEnabled: product.isOnlinePaymentEnabled
            }} />

            <div className={styles.trustBadges}>
              <div className={styles.trustBadge}>
                <svg className={styles.trustIcon} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
                <span>Free Express Delivery</span>
              </div>
              <div className={styles.trustBadge}>
                <svg className={styles.trustIcon} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                <span>1 Year Warranty</span>
              </div>
              <div className={styles.trustBadge}>
                <svg className={styles.trustIcon} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
                <span>COD Available</span>
              </div>
            </div>

            {/* Reviews Section */}
            {product.reviewsList && product.reviewsList.length > 0 && (
              <div style={{ marginTop: '3rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem' }}>Customer Reviews</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {product.reviewsList.map(review => (
                    <div key={review.id} style={{ padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', color: 'var(--primary)', marginRight: '0.5rem' }}>
                          {'★'.repeat(Math.floor(review.rating))}
                          {'☆'.repeat(5 - Math.floor(review.rating))}
                        </div>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{review.description}</p>
                      {review.image && (
                        <div style={{ marginTop: '1rem', position: 'relative', width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden' }}>
                          <Image src={review.image} alt="Review attachment" fill style={{ objectFit: 'cover' }} sizes="80px" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
