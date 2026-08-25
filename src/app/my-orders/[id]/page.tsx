"use client";
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Order } from '@/types';

const STATUS_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function OrderTimeline({ status }: { status: string }) {
  const currentIndex = STATUS_STEPS.findIndex(
    s => s.toLowerCase() === (status || '').toLowerCase()
  );
  const isCancelled = status?.toLowerCase() === 'cancelled';

  if (isCancelled) {
    return (
      <div style={{
        padding: '1rem 1.5rem',
        background: 'rgba(239,68,68,0.08)',
        border: '1px solid rgba(239,68,68,0.2)',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        color: '#dc2626',
        fontWeight: 600
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        This order has been cancelled
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem 0' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
        {STATUS_STEPS.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          const future = index > currentIndex;

          return (
            <React.Fragment key={step}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                {/* Circle */}
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: done ? 'var(--foreground)' : active ? 'var(--foreground)' : 'var(--surface-hover)',
                  border: `2px solid ${done || active ? 'var(--foreground)' : 'var(--border)'}`,
                  transition: 'all 0.3s',
                  flexShrink: 0,
                  zIndex: 1,
                }}>
                  {done ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  ) : active ? (
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'white' }} />
                  ) : (
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--border)' }} />
                  )}
                </div>
                {/* Label */}
                <div style={{
                  marginTop: '0.5rem',
                  fontSize: '0.7rem',
                  fontWeight: active ? 700 : done ? 600 : 400,
                  color: active || done ? 'var(--foreground)' : 'var(--text-muted)',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}>
                  {step}
                </div>
              </div>
              {/* Connector line */}
              {index < STATUS_STEPS.length - 1 && (
                <div style={{
                  flex: 1,
                  height: '2px',
                  backgroundColor: done ? 'var(--foreground)' : 'var(--border)',
                  marginTop: '15px',
                  transition: 'background-color 0.3s',
                }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/auth/login?redirect=/my-orders/${orderId}`);
      return;
    }
    if (!orderId) return;

    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/user-orders/${orderId}`, { credentials: 'include' });
        if (!res.ok) {
          if (res.status === 404) {
            setError('Order not found.');
          } else if (res.status === 403) {
            setError('You do not have permission to view this order.');
          } else {
            const data = await res.json();
            setError(data.error || 'Failed to load order');
          }
          return;
        }
        const data = await res.json();
        setOrder(data.order);
      } catch {
        setError('Failed to load order details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [user, authLoading, orderId, router]);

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

  if (authLoading || loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--foreground)', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: '400px', padding: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
          <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Order not found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{error || 'This order could not be found.'}</p>
          <Link href="/my-orders" className="btn btn-primary">Back to My Orders</Link>
        </div>
      </div>
    );
  }

  const subtotal = order.items?.reduce((sum, item) => sum + item.price * item.quantity, 0) || order.total;

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem', maxWidth: '900px', margin: '0 auto' }}>
      {/* Back nav */}
      <Link href="/my-orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.875rem', textDecoration: 'none', marginBottom: '1.5rem' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        Back to My Orders
      </Link>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em' }}>
            Order #{order.orderNumber || order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontSize: '0.875rem' }}>
            Placed on {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
          </p>
        </div>
        <span style={{
          padding: '0.4rem 1.25rem',
          borderRadius: 'var(--radius-full)',
          fontSize: '0.8rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: getStatusColor(order.status),
          backgroundColor: `${getStatusColor(order.status)}18`,
          border: `1px solid ${getStatusColor(order.status)}40`,
        }}>
          {order.status || 'Pending'}
        </span>
      </div>

      {/* Order Timeline */}
      <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', padding: '1.5rem 2rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '0.5rem' }}>Order Status</h2>
        <OrderTimeline status={order.status} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Items */}
          <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <h2 style={{ fontWeight: 600, fontSize: '1rem' }}>Items Ordered ({order.items?.length || 0})</h2>
            </div>
            <div style={{ padding: '1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {order.items?.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  {item.image ? (
                    <div style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', overflow: 'hidden', position: 'relative', flexShrink: 0, backgroundColor: 'var(--surface-hover)' }}>
                      <Image src={item.image} alt={item.name} fill style={{ objectFit: 'contain' }} sizes="64px" />
                    </div>
                  ) : (
                    <div style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', flexShrink: 0, backgroundColor: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>📦</div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Qty: {item.quantity}</p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <p style={{ fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>₹{item.price.toLocaleString('en-IN')} each</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Price breakdown */}
            <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <span>Shipping</span>
                <span style={{ color: '#10b981', fontWeight: 500 }}>Free</span>
              </div>
              <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.125rem' }}>
                <span>Total</span>
                <span>₹{(order.total || subtotal).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Payment */}
          <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', padding: '1.25rem 1.5rem' }}>
            <h2 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem' }}>Payment</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
                </div>
                <div>
                  <p style={{ fontWeight: 500, fontSize: '0.9rem' }}>{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment'}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                    {order.razorpayPaymentId ? `ID: ${order.razorpayPaymentId}` : ''}
                  </p>
                </div>
              </div>
              <span style={{
                padding: '0.25rem 0.75rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: order.paymentStatus === 'Paid' ? '#10b981' : '#f59e0b',
                backgroundColor: order.paymentStatus === 'Paid' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
              }}>
                {order.paymentStatus || 'Pending'}
              </span>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Shipping Address */}
          <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', padding: '1.25rem 1.5rem' }}>
            <h2 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem' }}>Shipping Address</h2>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--text-muted)' }}>
              <p style={{ fontWeight: 600, color: 'var(--foreground)' }}>{order.shipping?.firstName} {order.shipping?.lastName}</p>
              <p>{order.shipping?.address}</p>
              {order.shipping?.apartment && <p>{order.shipping.apartment}</p>}
              <p>{order.shipping?.city}, {order.shipping?.state}</p>
              <p>{order.shipping?.pinCode}</p>
              <p style={{ marginTop: '0.5rem', color: 'var(--foreground)', fontWeight: 500 }}>{order.shipping?.phone}</p>
              <p style={{ fontSize: '0.75rem' }}>{order.shipping?.email}</p>
            </div>
          </div>

          {/* Actions */}
          <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', padding: '1.25rem 1.5rem' }}>
            <h2 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem' }}>Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link
                href={`/track-order?id=${order.id}&email=${encodeURIComponent(order.shipping?.email || '')}`}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none', color: 'var(--foreground)', backgroundColor: 'var(--surface-hover)' }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                Track Order
              </Link>
              <Link
                href="/"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none', color: 'var(--foreground)', backgroundColor: 'var(--surface-hover)' }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
