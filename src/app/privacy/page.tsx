import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Bbetter.',
};

export default function PrivacyPage() {
  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '820px', lineHeight: 1.75 }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '1.5rem' }}>Privacy Policy</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        Bbetter collects only the information necessary to process your orders, maintain your account, and provide customer support (such as your name, email address, phone number, and shipping address).
      </p>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        Online payments are processed securely by Razorpay; Bbetter does not store your full card details or banking credentials on our servers.
      </p>
      <p style={{ color: 'var(--text-muted)' }}>
        Authentication sessions are protected using HttpOnly cookies. To request updates or deletion of your account data, please contact us through our Contact Us page.
      </p>
    </div>
  );
}
