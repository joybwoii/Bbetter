'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/context/ToastContext';
import { toggleCouponStatus, deleteCoupon } from '@/lib/actions/coupons';
import type { Coupon } from '@/lib/actions/coupons';
import styles from '../admin.module.css';

export default function CouponActions({ coupon }: { coupon: Coupon }) {
  const [loading, setLoading] = useState(false);
  const { success, error: showError } = useToast();
  const router = useRouter();

  const handleToggle = async () => {
    setLoading(true);
    const res = await toggleCouponStatus(coupon.code, coupon.isActive);
    setLoading(false);
    if (res.success) {
      success(`Coupon ${coupon.isActive ? 'deactivated' : 'activated'}`);
      router.refresh();
    } else {
      showError(res.error || 'Failed to update coupon');
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete coupon "${coupon.code}"? This cannot be undone.`)) return;
    setLoading(true);
    const res = await deleteCoupon(coupon.code);
    setLoading(false);
    if (res.success) {
      success('Coupon deleted');
      router.refresh();
    } else {
      showError(res.error || 'Failed to delete coupon');
    }
  };

  return (
    <td style={{ textAlign: 'right' }}>
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button
          onClick={handleToggle}
          disabled={loading}
          className="btn btn-outline"
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
        >
          {coupon.isActive ? 'Deactivate' : 'Activate'}
        </button>
        <button
          onClick={handleDelete}
          disabled={loading}
          className="btn btn-outline"
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}
        >
          Delete
        </button>
      </div>
    </td>
  );
}
