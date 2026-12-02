import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'Refund Policy for Bbetter.',
};

export default function RefundPage() {
  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '820px', lineHeight: 1.75 }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '1.5rem' }}>Refund Policy</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        If your order is cancelled before dispatch or arrives damaged/incorrect, you may request a refund or replacement by contacting us with your Order ID.
      </p>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Approved refunds for prepaid Razorpay orders are initiated back to your original payment method. Processing times depend on your bank or payment provider.
      </p>
      <Link href="/contact" className="btn btn-primary">
        Request Support
      </Link>
    </div>
  );
}
