"use client";
import { useState } from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({ type: 'success', msg: data.message || 'Subscribed!' });
        setEmail('');
      } else {
        setStatus({ type: 'error', msg: data.error || 'Could not subscribe.' });
      }
    } catch {
      setStatus({ type: 'error', msg: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brandInfo}>
            <Link href="/" className={styles.brand} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <img src="/logo-mark.png" alt="Bbetter logo" width={28} height={28} style={{ objectFit: 'contain' }} />
              <span style={{ fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-0.04em' }}>Bbetter.</span>
            </Link>
            <p className={styles.description}>
              Curated luxury fragrances crafted for lasting presence. Authentic scents delivered across India.
            </p>

            <form onSubmit={handleSubscribe} style={{ marginTop: '1.25rem' }}>
              <label htmlFor="newsletter-email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Join Our Newsletter
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '0.55rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--border)',
                    backgroundColor: '#ffffff',
                    fontSize: '0.85rem',
                  }}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                  style={{ padding: '0.55rem 1.1rem', fontSize: '0.78rem' }}
                >
                  {submitting ? '...' : 'Join'}
                </button>
              </div>
              {status && (
                <p style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: status.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                  {status.msg}
                </p>
              )}
            </form>
          </div>

          <div>
            <h3 className={styles.heading}>Shop</h3>
            <ul className={styles.list}>
              <li><Link href="/shop" className={styles.link}>Shop All</Link></li>
              <li><Link href="/category/men" className={styles.link}>Men</Link></li>
              <li><Link href="/category/women" className={styles.link}>Women</Link></li>
              <li><Link href="/shop?sort=most-selling" className={styles.link}>Best Sellers</Link></li>
              <li><Link href="/wishlist" className={styles.link}>Wishlist</Link></li>
            </ul>
          </div>

          <div>
            <h3 className={styles.heading}>Support</h3>
            <ul className={styles.list}>
              <li><Link href="/faq" className={styles.link}>FAQ</Link></li>
              <li><Link href="/track-order" className={styles.link}>Track Order</Link></li>
              <li><Link href="/shipping-returns" className={styles.link}>Shipping &amp; Returns</Link></li>
              <li><Link href="/contact" className={styles.link}>Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className={styles.heading}>Legal</h3>
            <ul className={styles.list}>
              <li><Link href="/terms" className={styles.link}>Terms of Service</Link></li>
              <li><Link href="/privacy" className={styles.link}>Privacy Policy</Link></li>
              <li><Link href="/refund" className={styles.link}>Refund Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className={styles.bottom}>
          <p>&copy; {new Date().getFullYear()} Bbetter. All rights reserved.</p>
          <p>Secure Payments via Razorpay · COD Available</p>
        </div>
      </div>
    </footer>
  );
}
