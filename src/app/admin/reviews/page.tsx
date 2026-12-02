import { getProducts } from '@/lib/actions/admin';
import Link from 'next/link';
import styles from '../admin.module.css';
import ReviewModerationActions from './ReviewModerationActions';
import { Review } from '@/types';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const products = await getProducts();

  const allReviews: Array<Review & { productName: string; productId: string }> = [];
  products.forEach(p => {
    if (Array.isArray(p.reviewsList)) {
      p.reviewsList.forEach(r => {
        allReviews.push({
          ...r,
          productId: p.id,
          productName: p.name,
          status: r.status || 'approved',
        });
      });
    }
  });

  allReviews.sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (b.status === 'pending' && a.status !== 'pending') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div>
      <h1 className={styles.pageTitle}>Reviews Moderation</h1>
      <div className={styles.panelCard}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Product</th>
              <th>Reviewer</th>
              <th>Rating</th>
              <th>Review</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {allReviews.length > 0 ? (
              allReviews.map(rev => (
                <tr key={`${rev.productId}_${rev.id}`}>
                  <td>
                    <Link href={`/product/${rev.productId}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {rev.productName.slice(0, 36)}
                    </Link>
                  </td>
                  <td>
                    <div>{rev.customerName || 'Customer'}</div>
                    {rev.verifiedPurchase && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--success)', fontWeight: 600 }}>Verified Purchase</span>
                    )}
                  </td>
                  <td>{'★'.repeat(Math.round(rev.rating))} ({rev.rating})</td>
                  <td style={{ maxWidth: '320px' }}>
                    {rev.title && <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{rev.title}</div>}
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{rev.description}</div>
                  </td>
                  <td>
                    <span
                      className={styles.badge}
                      style={{
                        background:
                          rev.status === 'approved'
                            ? 'rgba(21,128,61,0.15)'
                            : rev.status === 'rejected'
                            ? 'rgba(220,38,38,0.15)'
                            : 'rgba(217,119,6,0.15)',
                        color:
                          rev.status === 'approved'
                            ? 'var(--success)'
                            : rev.status === 'rejected'
                            ? 'var(--danger)'
                            : '#b45309',
                      }}
                    >
                      {rev.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <ReviewModerationActions
                      productId={rev.productId}
                      reviewId={rev.id}
                      currentStatus={rev.status || 'approved'}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No customer reviews submitted yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
