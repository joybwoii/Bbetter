'use client';

import { deleteProduct } from '@/lib/actions/admin';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/context/ToastContext';

export default function DeleteProductButton({ id }: { id: string }) {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    setShowConfirm(false);
    try {
      const result = await deleteProduct(id);
      if (result.success) {
        success('Product deleted successfully');
        router.refresh();
      } else {
        showError(result.error || 'Failed to delete product');
      }
    } catch {
      showError('An error occurred while deleting the product');
    } finally {
      setIsDeleting(false);
    }
  };

  if (showConfirm) {
    return (
      <div style={{ display: 'flex', gap: '0.25rem' }}>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="btn btn-outline"
          style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', color: 'var(--danger)', borderColor: 'var(--danger)', opacity: isDeleting ? 0.5 : 1 }}
        >
          {isDeleting ? '...' : 'Confirm'}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className="btn btn-outline"
          style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="btn btn-outline"
      style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}
    >
      Delete
    </button>
  );
}
