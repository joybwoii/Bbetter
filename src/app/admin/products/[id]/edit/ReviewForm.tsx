'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addReviewToProduct, addBulkDummyReviews, clearSampleReviews } from '@/lib/actions/admin';
import { useToast } from '@/context/ToastContext';
import styles from '../../../admin.module.css';

interface ReviewFormProps {
  productId: string;
}

export default function ReviewForm({ productId }: ReviewFormProps) {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkCount, setBulkCount] = useState(5);
  const [ratingPreset, setRatingPreset] = useState<'4-5' | '3-5' | '5-5'>('4-5');

  const [formData, setFormData] = useState({
    rating: '5',
    description: '',
    image: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkLoading(true);
    const [minR, maxR] = ratingPreset.split('-').map(Number);
    const result = await addBulkDummyReviews(productId, bulkCount, minR, maxR);
    setBulkLoading(false);
    if (result.success) {
      success(`Generated ${result.added} sample reviews!`);
      router.refresh();
    } else {
      showError(result.error || 'Failed to generate reviews');
    }
  };

  const handleClearSample = async () => {
    setBulkLoading(true);
    const result = await clearSampleReviews(productId);
    setBulkLoading(false);
    if (result.success) {
      success('Cleared all sample reviews');
      router.refresh();
    } else {
      showError(result.error || 'Failed to clear sample reviews');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const result = await addReviewToProduct(productId, formData);
    setLoading(false);

    if (result.success) {
      success('Review added successfully!');
      setFormData({ rating: '5', description: '', image: '' });
      router.refresh();
    } else {
      showError(result.error || 'Failed to add review');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '800px', marginTop: '2rem' }}>
      {/* Bulk Dummy Review Generator */}
      <div className={styles.panelCard}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>Bulk Generate Sample / Dummy Reviews</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          Quickly populate sample reviews (1–25 at a time) for testing or storefront demonstration. Sample reviews are marked with &ldquo;(Sample)&rdquo;.
        </p>
        <form onSubmit={handleBulkGenerate} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label htmlFor="bulk-count" className={styles.statLabel} style={{ display: 'block', marginBottom: '0.35rem' }}>
              Number of Reviews (1–25)
            </label>
            <input
              id="bulk-count"
              type="number"
              min={1}
              max={25}
              value={bulkCount}
              onChange={e => setBulkCount(Math.min(25, Math.max(1, parseInt(e.target.value) || 1)))}
              className="input"
              style={{ width: '160px' }}
              required
            />
          </div>

          <div>
            <label htmlFor="rating-preset" className={styles.statLabel} style={{ display: 'block', marginBottom: '0.35rem' }}>
              Rating Range
            </label>
            <select
              id="rating-preset"
              value={ratingPreset}
              onChange={e => setRatingPreset(e.target.value as typeof ratingPreset)}
              className="input"
              style={{ width: '180px' }}
            >
              <option value="4-5">4 – 5 Stars</option>
              <option value="3-5">3 – 5 Stars</option>
              <option value="5-5">5 Stars Only</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={bulkLoading}>
            {bulkLoading ? 'Generating...' : `Generate ${bulkCount} Reviews`}
          </button>

          <button type="button" onClick={handleClearSample} className="btn btn-outline" disabled={bulkLoading} style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
            Clear Sample Reviews
          </button>
        </form>
      </div>

      {/* Single Custom Review */}
      <div className={styles.panelCard}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Add Single Custom Review</h2>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
          <div>
            <label className={styles.statLabel}>Rating</label>
            <select
              name="rating"
              className="input"
              value={formData.rating}
              onChange={handleChange}
              required
            >
              <option value="5">5 Stars</option>
              <option value="4.5">4.5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3.5">3.5 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          <div>
            <label className={styles.statLabel}>Review Description</label>
            <textarea
              name="description"
              className="input"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="Great product! Highly recommend..."
            />
          </div>

          <div>
            <label className={styles.statLabel}>Review Image (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'block', marginTop: '0.5rem' }}
            />
            {formData.image && (
              <div style={{ marginTop: '1rem' }}>
                <img src={formData.image} alt="Preview" style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />
              </div>
            )}
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <span className="spinner"></span>}
              {loading ? 'Adding...' : 'Add Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
