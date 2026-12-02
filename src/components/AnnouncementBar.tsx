"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';

const ANNOUNCEMENTS = [
  { text: 'Free Shipping across India on all orders', href: '/shop' },
  { text: '100% Authentic Fragrances · Cash on Delivery Available', href: '/shop' },
  { text: 'Track your order status anytime in real time', href: '/track-order' },
];

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  if (dismissed) return null;

  const current = ANNOUNCEMENTS[index];

  return (
    <div
      role="region"
      aria-label="Store Announcements"
      style={{
        backgroundColor: '#111111',
        color: '#ffffff',
        fontSize: '0.78rem',
        fontWeight: 500,
        letterSpacing: '0.03em',
        padding: '0.5rem 2.5rem',
        textAlign: 'center',
        position: 'relative',
      }}
    >
      <Link
        href={current.href}
        style={{
          color: '#ffffff',
          textDecoration: 'none',
          display: 'inline-block',
          transition: 'opacity 250ms ease',
        }}
      >
        {current.text}
      </Link>
      <button
        type="button"
        aria-label="Dismiss announcement"
        onClick={() => setDismissed(true)}
        style={{
          position: 'absolute',
          right: '0.75rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'rgba(255,255,255,0.7)',
          padding: '0.25rem',
          lineHeight: 1,
          fontSize: '1rem',
        }}
      >
        ×
      </button>
    </div>
  );
}
