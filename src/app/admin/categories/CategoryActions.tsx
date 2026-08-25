'use client';

import { useState } from 'react';
import { deleteCategory, updateCategory } from '@/lib/actions/admin';
import { useToast } from '@/context/ToastContext';

export default function CategoryActions({ category }: { category: any }) {
  const { success, error: showError } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description || '');

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this category?')) {
      setIsDeleting(true);
      const res = await deleteCategory(category.id);
      setIsDeleting(false);
      if (res.success) {
        success('Category deleted successfully');
      } else {
        showError(res.error || 'Failed to delete category');
      }
    }
  };

  const handleUpdate = async () => {
    const res = await updateCategory(category.id, { name, description });
    if (res.success) {
      success('Category updated successfully');
      setIsEditing(false);
    } else {
      showError(res.error || 'Failed to update category');
    }
  };

  if (isEditing) {
    return (
      <>
        <td>
          <input 
            type="text" 
            value={description} 
            onChange={e => setDescription(e.target.value)} 
            className="input" 
            placeholder="Description" 
            style={{ padding: '0.25rem 0.5rem', width: '100%' }} 
          />
        </td>
        <td style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button onClick={handleUpdate} className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Save</button>
          <button onClick={() => setIsEditing(false)} className="btn btn-outline" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Cancel</button>
        </td>
      </>
    );
  }

  return (
    <>
      <td>{category.description || '-'}</td>
      <td style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button 
          onClick={() => setIsEditing(true)} 
          className="btn btn-outline" 
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
        >
          Edit
        </button>
        <button 
          onClick={handleDelete} 
          disabled={isDeleting}
          className="btn btn-outline" 
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}
        >
          {isDeleting ? 'Deleting...' : 'Delete'}
        </button>
      </td>
    </>
  );
}
