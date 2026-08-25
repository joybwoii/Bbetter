'use client';

import { toggleProductStatus } from '@/lib/actions/admin';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/context/ToastContext';

export default function ToggleProductStatusButton({ id, isActive }: { id: string, isActive: boolean }) {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isPending, setIsPending] = useState(false);

  const handleToggle = async () => {
    setIsPending(true);
    try {
      const result = await toggleProductStatus(id, isActive);
      if (result.success) {
        success(isActive ? 'Product deactivated' : 'Product activated');
        router.refresh();
      } else {
        showError(result.error || 'Failed to update status');
      }
    } catch {
      showError('An error occurred while updating the product status');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      className="btn btn-outline"
      style={{
        padding: '0.25rem 0.75rem',
        fontSize: '0.75rem',
        opacity: isPending ? 0.5 : 1
      }}
    >
      {isPending ? 'Updating...' : (isActive ? 'Deactivate' : 'Activate')}
    </button>
  );
}
