"use client";
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPublicOrderById } from '@/lib/actions/firestore';
import { Order } from '@/types';
import Link from 'next/link';

const STATUS_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function OrderTimeline({ status }: { status: string }) {
  const currentIndex = STATUS_STEPS.findIndex(
    s => s.toLowerCase() === (status || '').toLowerCase()
  );
  const isCancelled = status?.toLowerCase() === 'cancelled';

  if (isCancelled) {
    return (
      <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        Order Cancelled
      </div>
    );
  }

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {STATUS_STEPS.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;

          return (
            <React.Fragment key={step}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: done || active ? 'var(--foreground)' : 'var(--surface-hover)',
                  border: `2px solid ${done || active ? 'var(--foreground)' : 'var(--border)'}`,
                  flexShrink: 0, zIndex: 1,
                }}>
                  {done ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                  ) : active ? (
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'white' }} />
                  ) : null}
                </div>
                <div style={{ marginTop: '0.4rem', fontSize: '0.65rem', fontWeight: active ? 700 : done ? 600 : 400, color: active || done ? 'var(--foreground)' : 'var(--text-muted)', textAlign: 'center' }}>
                  {step}
                </div>
              </div>
              {index < STATUS_STEPS.length - 1 && (
                <div style={{ flex: 1, height: '2px', backgroundColor: done ? 'var(--foreground)' : 'var(--border)', marginTop: '13px' }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('id') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');

  // Auto-track if both id and email are in the URL
  useEffect(() => {
    const urlId = searchParams.get('id');
    const urlEmail = searchParams.get('email');
    if (urlId && urlEmail) {
      handleTrack(urlId.trim(), urlEmail.trim());
    }
  }, []);

  const handleTrack = async (id?: string, em?: string) => {
    const finalId = (id || orderId).trim();
    const finalEmail = (em || email).trim();
    if (!finalId || !finalEmail) return;

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const fetchedOrder = await getPublicOrderById(finalId, finalEmail);
      if (fetchedOrder) {
        setOrder(fetchedOrder);
      } else {
        setError('Order not found. Please check your Order ID and email address.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    }

    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered': return '#10b981';
      case 'shipped': return '#3b82f6';
      case 'processing': return '#f59e0b';
      case 'confirmed': return '#8b5cf6';
      case 'cancelled': return '#ef4444';
      default: return '#737373';
    }
  };

  return (
    <div className="container" style={{ padding: '4rem 1rem', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem', letterSpacing: '-0.025em' }}>Track Your Order</h1>
        <p style={{ color: 'var(--text-muted)' }}>Enter your Order ID and email address to get real-time updates.</p>
      </div>

      <div style={{ backgroundColor: 'var(--surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
        <form onSubmit={e => { e.preventDefault(); handleTrack(); }} style={{ display: 'grid', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>
              Order ID
            </label>
            <input
              type="text"
              className="input"
              placeholder="e.g. abc123xyz"
              value={orderId}
              onChange={e => setOrderId(e.target.value)}
              required
              style={{ fontFamily: 'monospace' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>
              Email Address
            </label>
            <input
              type="email"
              className="input"
              placeholder="Email used during checkout"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? <><span className="spinner" /> Tracking...</> : 'Track Order'}
          </button>
        </form>

        {error && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.08)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {error}
          </div>
        )}

        {order && (
          <div style={{ marginTop: '2rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Order Number</p>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>#{order.orderNumber || order.id.slice(0, 8).toUpperCase()}</h2>
              </div>
              <span style={{
                padding: '0.35rem 1rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: getStatusColor(order.status),
                backgroundColor: `${getStatusColor(order.status)}18`,
                border: `1px solid ${getStatusColor(order.status)}40`,
              }}>
                {order.status || 'Pending'}
              </span>
            </div>

            <OrderTimeline status={order.status} />

            <div style={{ marginTop: '1.5rem', display: 'grid', gap: '0.75rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--surface-hover)', borderRadius: 'var(--radius-md)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Placed On</span>
                <span style={{ fontWeight: 500 }}>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--surface-hover)', borderRadius: 'var(--radius-md)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Payment</span>
                <span style={{ fontWeight: 500 }}>{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--surface-hover)', borderRadius: 'var(--radius-md)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total</span>
                <span style={{ fontWeight: 700 }}>₹{(order.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.875rem' }}>Items</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {order.items?.map((item, index) => (
                  <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: 'var(--surface-hover)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                    <div>
                      <p style={{ fontWeight: 500 }}>{item.name}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.1rem' }}>Qty: {item.quantity}</p>
                    </div>
                    <span style={{ fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
              <Link href="/my-orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)', textDecoration: 'none' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                View all orders
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" />
      </div>
    }>
      <TrackOrderContent />
    </Suspense>
  );
}
