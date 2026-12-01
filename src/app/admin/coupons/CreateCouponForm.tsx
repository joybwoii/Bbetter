'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/context/ToastContext';
import { createCoupon } from '@/lib/actions/coupons';
import styles from '../admin.module.css';

export default function CreateCouponForm() {
  const { success, error: showError } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '',
    minOrderAmount: '',
    maxDiscount: '',
    usageLimit: '',
    expiresAt: '',
    description: '',
    isActive: true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setForm(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.value) {
      showError('Code and value are required');
      return;
    }
    setLoading(true);
    const result = await createCoupon({
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: parseFloat(form.value),
      minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : undefined,
      maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : undefined,
      usageLimit: form.usageLimit ? parseInt(form.usageLimit) : undefined,
      expiresAt: form.expiresAt || undefined,
      description: form.description || undefined,
      isActive: form.isActive,
    });
    setLoading(false);
    if (result.success) {
      success('Coupon created successfully!');
      setForm({ code: '', type: 'percentage', value: '', minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '', description: '', isActive: true });
      router.refresh();
    } else {
      showError(result.error || 'Failed to create coupon');
    }
  };

  return (
    <div className={styles.panelCard}>
      <h2 className={styles.panelTitle}>Create New Coupon</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className={styles.statLabel}>Coupon Code *</label>
          <input
            type="text"
            name="code"
            className="input"
            placeholder="e.g. SAVE20"
            value={form.code}
            onChange={handleChange}
            required
            style={{ textTransform: 'uppercase' }}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label className={styles.statLabel}>Type *</label>
            <select name="type" className="input" value={form.type} onChange={handleChange}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (₹)</option>
            </select>
          </div>
          <div>
            <label className={styles.statLabel}>Value *</label>
            <input
              type="number"
              name="value"
              className="input"
              placeholder={form.type === 'percentage' ? 'e.g. 20 (%)' : 'e.g. 100 (₹)'}
              value={form.value}
              onChange={handleChange}
              min="0"
              max={form.type === 'percentage' ? '100' : undefined}
              required
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label className={styles.statLabel}>Min Order Amount (₹)</label>
            <input type="number" name="minOrderAmount" className="input" placeholder="Optional" value={form.minOrderAmount} onChange={handleChange} min="0" />
          </div>
          {form.type === 'percentage' && (
            <div>
              <label className={styles.statLabel}>Max Discount (₹)</label>
              <input type="number" name="maxDiscount" className="input" placeholder="Optional cap" value={form.maxDiscount} onChange={handleChange} min="0" />
            </div>
          )}
          <div>
            <label className={styles.statLabel}>Usage Limit</label>
            <input type="number" name="usageLimit" className="input" placeholder="Leave blank = unlimited" value={form.usageLimit} onChange={handleChange} min="1" />
          </div>
          <div>
            <label className={styles.statLabel}>Expiry Date</label>
            <input type="date" name="expiresAt" className="input" value={form.expiresAt} onChange={handleChange} />
          </div>
        </div>
        <div>
          <label className={styles.statLabel}>Description</label>
          <input type="text" name="description" className="input" placeholder="e.g. 20% off for new users" value={form.description} onChange={handleChange} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
          <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} style={{ width: '1.1rem', height: '1.1rem' }} />
          <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Active immediately</span>
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating...' : 'Create Coupon'}
        </button>
      </form>
    </div>
  );
}
