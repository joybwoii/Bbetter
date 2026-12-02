import Link from "next/link";
import Image from "next/image";
import styles from "./page.module.css";
import { getProducts, getCategories } from "@/lib/actions/firestore";
import ProductCard from "@/components/ProductCard";
import { getProductReviewStats } from "@/lib/reviews";

export const dynamic = 'force-dynamic';

const CATEGORY_IMAGES: Record<string, string> = {
  men: "https://images.unsplash.com/photo-1610461888750-10bfc601b874?w=800&q=80&auto=format&fit=crop",
  women: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80&auto=format&fit=crop",
};

export default async function Home() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);

  // Bestsellers: prioritize products with reviews or featured tags, then in-stock items
  const bestsellers = [...products]
    .sort((a, b) => {
      const statsA = getProductReviewStats(a);
      const statsB = getProductReviewStats(b);
      if (statsB.reviewCount !== statsA.reviewCount) {
        return statsB.reviewCount - statsA.reviewCount;
      }
      return (b.tag ? 1 : 0) - (a.tag ? 1 : 0);
    })
    .slice(0, 8);

  // New Arrivals: sorted by createdAt descending
  const newArrivals = [...products]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 4);

  return (
    <div className={styles.main}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroInner}>
            <div>
              <span className={styles.heroBadge}>Signature Fragrance Collection</span>
              <h1 className={styles.heroTitle}>
                Scents Crafted <br />
                For Presence.
              </h1>
              <p className={styles.heroSubtitle}>
                Discover curated Eau de Parfum, daily body sprays, and gift sets designed for lasting elegance — delivered across India.
              </p>
              <div className={styles.heroActions}>
                <Link href="/shop" className="btn btn-primary">
                  Shop All Fragrances
                </Link>
                <Link href="#bestsellers" className="btn btn-outline">
                  Explore Bestsellers
                </Link>
              </div>
            </div>

            <div className={styles.heroImageContainer}>
              <Image
                src="/hero_perfume_black.png"
                alt="Bbetter signature black perfume bottle"
                fill
                style={{ objectFit: 'contain', objectPosition: 'center', padding: '1rem' }}
                priority
                sizes="(max-width: 860px) 100vw, 45vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section id="categories" className={`${styles.section} container`}>
          <div className={styles.sectionHeaderRow}>
            <div>
              <h2 className={styles.sectionTitle}>Shop by Category</h2>
              <p className={styles.sectionSubtitle}>Find the right fragrance for every mood and occasion.</p>
            </div>
            <Link href="/shop" className="btn btn-outline" style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}>
              View Catalogue
            </Link>
          </div>

          <div className={styles.categoriesGrid}>
            {categories.map(category => {
              const bgImg = category.image || CATEGORY_IMAGES[category.id];
              return (
                <Link href={`/category/${category.id}`} key={category.id} className={styles.categoryCard}>
                  {bgImg && (
                    <Image
                      src={bgImg}
                      alt={category.name}
                      fill
                      className={styles.bgImage}
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  )}
                  <div className={styles.overlay} />
                  <div className={styles.categoryContent}>
                    <h3 className={styles.categoryTitle}>{category.name}</h3>
                    <p className={styles.categoryLink}>
                      Explore Collection
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Bestsellers */}
      <section id="bestsellers" className={`${styles.section} container`} style={{ paddingTop: '1rem' }}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <h2 className={styles.sectionTitle}>Bestselling Fragrances</h2>
            <p className={styles.sectionSubtitle}>Popular picks from our live catalogue ({products.length} products available).</p>
          </div>
          <Link href="/shop?sort=most-selling" className="btn btn-outline" style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}>
            Shop All ({products.length})
          </Link>
        </div>

        <div className={styles.productsGrid}>
          {bestsellers.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Editorial Promo Banner */}
      <section className="container" style={{ padding: '1rem 1.5rem 3rem' }}>
        <div className={styles.promoBanner}>
          <div style={{ maxWidth: '540px' }}>
            <p style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#fbbf24', fontWeight: 700, marginBottom: '0.5rem' }}>
              Curated Gift Sets &amp; Combos
            </p>
            <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 800, marginBottom: '0.65rem' }}>
              Discover Your Everyday Signature
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Explore pocket perfumes, travel combos, and full-size Eau de Parfum bottles — all backed by secure Razorpay checkout and Cash on Delivery.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link href="/category/men" className="btn" style={{ backgroundColor: '#ffffff', color: '#111111' }}>
              Shop Men
            </Link>
            <Link href="/category/women" className="btn" style={{ border: '1px solid rgba(255,255,255,0.4)', color: '#ffffff' }}>
              Shop Women
            </Link>
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section id="new-arrivals" className={`${styles.section} container`} style={{ paddingTop: '1rem' }}>
          <div className={styles.sectionHeaderRow}>
            <div>
              <h2 className={styles.sectionTitle}>New Arrivals</h2>
              <p className={styles.sectionSubtitle}>The latest additions to the Bbetter collection.</p>
            </div>
            <Link href="/shop?sort=newest" className="btn btn-outline" style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}>
              Explore New
            </Link>
          </div>

          <div className={styles.productsGrid}>
            {newArrivals.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Trust Strip */}
      <section className="container" style={{ paddingBottom: '4rem' }}>
        <div className={styles.trustGrid}>
          <div className={styles.trustCard}>
            <div className={styles.trustTitle}>Secure Payments</div>
            <p className={styles.trustDesc}>Encrypted UPI, cards, and netbanking powered by Razorpay, plus Cash on Delivery.</p>
          </div>
          <div className={styles.trustCard}>
            <div className={styles.trustTitle}>Free Shipping Across India</div>
            <p className={styles.trustDesc}>Complimentary standard shipping on orders with transparent tracking from dispatch.</p>
          </div>
          <div className={styles.trustCard}>
            <div className={styles.trustTitle}>Authentic Catalogue</div>
            <p className={styles.trustDesc}>Every product is listed directly from our verified inventory with live stock tracking.</p>
          </div>
          <div className={styles.trustCard}>
            <div className={styles.trustTitle}>Dedicated Support</div>
            <p className={styles.trustDesc}>Reach our team via WhatsApp or our Contact page for order help and return queries.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
