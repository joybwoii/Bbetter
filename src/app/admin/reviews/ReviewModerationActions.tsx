"use client";
import { useState } from 'react';
import { moderateReview } from '@/lib/actions/admin';
import { useToast } from '@/context/ToastContext';

export default function ReviewModerationActions({
  productId,
  reviewId,
  currentStatus,
}: {
  productId: string;
  reviewId: string;
  currentStatus: string;
}) {
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(false);

  const handleModerate = async (status: 'approved' | 'rejected') => {
    setLoading(true);
    const res = await moderateReview(productId, reviewId, status);
    setLoading(false);
    if (res.success) {
      success(`Review ${status}`);
    } else {
      showError(res.error || 'Action failed');
    }
  };

  return (
    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
      {currentStatus !== 'approved' && (
        <button
          type="button"
          disabled={loading}
          onClick={() => handleModerate('approved')}
          className="btn btn-primary"
          style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }}
        >
          Approve
        </button>
      )}
      {currentStatus !== 'rejected' && (
        <button
          type="button"
          disabled={loading}
          onClick={() => handleModerate('rejected')}
          className="btn btn-outline"
          style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}
        >
          Reject
        </button>
      )}
    </div>
  );
}
