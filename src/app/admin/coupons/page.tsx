export const dynamic = 'force-dynamic';
import { getCoupons } from '@/lib/actions/coupons';
import styles from '../admin.module.css';
import CouponActions from './CouponActions';
import CreateCouponForm from './CreateCouponForm';

export default async function AdminCouponsPage() {
  const coupons = await getCoupons();

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem', alignItems: 'start' }}>
      {/* Coupons Table */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h1 className={styles.pageTitle} style={{ marginBottom: 0 }}>Coupons Management</h1>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{coupons.length} total</span>
        </div>
        <div className={styles.panelCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Min Order</th>
                <th>Used / Limit</th>
                <th>Expires</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.length > 0 ? coupons.map(coupon => (
                <tr key={coupon.id}>
                  <td style={{ fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.05em' }}>{coupon.code}</td>
                  <td style={{ textTransform: 'capitalize' }}>{coupon.type}</td>
                  <td style={{ fontWeight: 600 }}>
                    {coupon.type === 'percentage' ? `${coupon.value}%` : `₹${coupon.value.toLocaleString('en-IN')}`}
                    {coupon.maxDiscount && coupon.type === 'percentage' && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>
                        (max ₹{coupon.maxDiscount})
                      </span>
                    )}
                  </td>
                  <td>{coupon.minOrderAmount ? `₹${coupon.minOrderAmount.toLocaleString('en-IN')}` : '—'}</td>
                  <td>
                    {coupon.usedCount || 0} / {coupon.usageLimit != null ? coupon.usageLimit : '∞'}
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>
                    {coupon.expiresAt
                      ? new Date(coupon.expiresAt) < new Date()
                        ? <span style={{ color: 'var(--danger)' }}>Expired</span>
                        : new Date(coupon.expiresAt).toLocaleDateString('en-IN')
                      : '—'}
                  </td>
                  <td>
                    <span className={styles.badge} style={{
                      background: coupon.isActive ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      color: coupon.isActive ? 'var(--success)' : 'var(--danger)',
                    }}>
                      {coupon.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <CouponActions coupon={coupon} />
                </tr>
              )) : (
                <tr>
                  <td colSpan={8}>
                    <div className={styles.emptyState}>
                      <div className={styles.emptyIcon}>🏷️</div>
                      <h3>No coupons yet</h3>
                      <p>Create your first coupon using the form on the right.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Coupon Form */}
      <div>
        <CreateCouponForm />
      </div>
    </div>
  );
}
