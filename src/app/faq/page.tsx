import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers to common questions about ordering, shipping, payments, and returns at Bbetter.',
};

const FAQS = [
  {
    q: 'How can I track my order?',
    a: 'Visit the Track Order page and enter your Order ID and the email address used at checkout to view real-time status updates.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept online payments via Razorpay (UPI, credit/debit cards, netbanking) as well as Cash on Delivery (COD) on eligible products.',
  },
  {
    q: 'How do I apply a coupon code?',
    a: 'Enter your coupon code in the Order Summary box during Checkout and click Apply. Eligible discounts are validated and calculated automatically.',
  },
  {
    q: 'What if I receive a damaged or wrong product?',
    a: 'Please contact us within 48 hours of delivery via the Contact Us page or WhatsApp with your Order ID so our support team can assist you.',
  },
];

export default function FaqPage() {
  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '820px' }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.75rem' }}>Frequently Asked Questions</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>
        Find quick answers about shopping, payments, and orders at Bbetter.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {FAQS.map((item, idx) => (
          <details
            key={idx}
            open={idx === 0}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
            }}
          >
            <summary style={{ fontWeight: 700, fontSize: '1.02rem', cursor: 'pointer' }}>{item.q}</summary>
            <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>{item.a}</p>
          </details>
        ))}
      </div>

      <div style={{ marginTop: '2.5rem' }}>
        <Link href="/contact" className="btn btn-primary">
          Still have questions? Contact Us
        </Link>
      </div>
    </div>
  );
}
