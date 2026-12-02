import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for using Bbetter.',
};

export default function TermsPage() {
  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '820px', lineHeight: 1.75 }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '1.5rem' }}>Terms of Service</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        By accessing or purchasing from Bbetter (bbetter.shop), you agree to provide accurate billing, shipping, and contact information for all orders.
      </p>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        All prices are listed in Indian Rupees (INR). Product availability and promotional discounts are subject to real-time stock and coupon validity verified by our servers at checkout.
      </p>
      <p style={{ color: 'var(--text-muted)' }}>
        We reserve the right to cancel orders in case of suspected fraud, pricing errors, or unavailable inventory, with any prepaid amount refunded to the original payment method.
      </p>
    </div>
  );
}
