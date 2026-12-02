import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Shipping & Returns',
  description: 'Shipping and return guidelines for Bbetter orders.',
};

export default function ShippingReturnsPage() {
  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '820px', lineHeight: 1.7 }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '1.5rem' }}>Shipping &amp; Returns</h1>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.6rem' }}>Shipping</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Standard shipping is complimentary across India on orders placed through Bbetter. Once dispatched, you can track your order status anytime using your Order ID and email on our <Link href="/track-order" style={{ textDecoration: 'underline' }}>Track Order</Link> page.
        </p>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.6rem' }}>Returns &amp; Damaged Items</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Due to the personal-care nature of fragrances, opened or used perfumes cannot be returned unless the item arrived damaged, leaking, or incorrect. If you received a damaged or wrong product, please reach out via our <Link href="/contact" style={{ textDecoration: 'underline' }}>Contact Us</Link> page with your Order ID within 48 hours of delivery.
        </p>
      </section>

      <Link href="/shop" className="btn btn-primary">
        Continue Shopping
      </Link>
    </div>
  );
}
