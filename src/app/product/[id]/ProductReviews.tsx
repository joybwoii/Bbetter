"use client";
import { useState, useMemo } from 'react';
import { Review } from '@/types';
import { useToast } from '@/context/ToastContext';

interface ProductReviewsProps {
  productId: string;
  approvedReviews: Review[];
  averageRating: number;
}

export default function ProductReviews({ productId, approvedReviews, averageRating }: ProductReviewsProps) {
  const { success, error: showError } = useToast();
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'lowest'>('recent');
  const [showForm, setShowForm] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  const sortedReviews = useMemo(() => {
    const list = [...approvedReviews];
    if (sortBy === 'highest') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'lowest') {
      list.sort((a, b) => a.rating - b.rating);
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list;
  }, [approvedReviews, sortBy]);

  const distribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    approvedReviews.forEach(r => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[star] = (counts[star] || 0) + 1;
    });
    return counts;
  }, [approvedReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedMsg('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          customerName,
          rating,
          title,
          description,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || 'Could not submit review.');
      } else {
        success(data.message || 'Review submitted for moderation!');
        setSubmittedMsg(data.message);
        setCustomerName('');
        setTitle('');
        setDescription('');
        setRating(5);
        setShowForm(false);
      }
    } catch {
      showError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" style={{ marginTop: '4rem', borderTop: '1px solid var(--border)', paddingTop: '3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>Customer Reviews</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {approvedReviews.length > 0
              ? `${averageRating.toFixed(1)} out of 5 based on ${approvedReviews.length} approved review(s)`
              : 'No approved reviews yet. Share your experience with this fragrance.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowForm(prev => !prev)}
          style={{ padding: '0.6rem 1.4rem', fontSize: '0.8rem' }}
        >
          {showForm ? 'Cancel' : 'Write a Review'}
        </button>
      </div>

      {submittedMsg && (
        <div style={{ padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', background: 'rgba(21, 128, 61, 0.08)', border: '1px solid rgba(21, 128, 61, 0.25)', color: 'var(--success)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {submittedMsg}
        </div>
      )}

      {/* Review Submission Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            marginBottom: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Submit Your Review</h3>
          <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label htmlFor="rev-name" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Your Name *
              </label>
              <input
                id="rev-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="input"
                style={{ background: '#ffffff' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Rating *
              </label>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', height: '42px' }}>
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    onClick={() => setRating(star)}
                    style={{
                      fontSize: '1.5rem',
                      color: star <= rating ? '#d97706' : '#d4d4d4',
                      lineHeight: 1,
                    }}
                  >
                    ★
                  </button>
                ))}
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{rating} / 5</span>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="rev-title" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Review Title *
            </label>
            <input
              id="rev-title"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Summarize your experience"
              className="input"
              style={{ background: '#ffffff' }}
            />
          </div>

          <div>
            <label htmlFor="rev-desc" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Review Description *
            </label>
            <textarea
              id="rev-desc"
              required
              minLength={10}
              maxLength={1500}
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Share what you liked about the scent, longevity, or packaging..."
              className="input"
              style={{ background: '#ffffff', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Reviews are published after moderation approval.
            </span>
            <button type="submit" disabled={submitting} className="btn btn-primary" style={{ padding: '0.65rem 1.5rem' }}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      {/* Rating Breakdown + List */}
      {approvedReviews.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 280px) 1fr', gap: '2rem', alignItems: 'start' }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>{averageRating.toFixed(1)}</div>
            <div style={{ color: '#d97706', fontSize: '1.1rem', margin: '0.35rem 0' }}>
              {'★'.repeat(Math.round(averageRating))}{'☆'.repeat(5 - Math.round(averageRating))}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              {approvedReviews.length} approved review(s)
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {[5, 4, 3, 2, 1].map(star => {
                const count = distribution[star] || 0;
                const pct = Math.round((count / approvedReviews.length) * 100);
                return (
                  <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem' }}>
                    <span style={{ width: '26px' }}>{star}★</span>
                    <div style={{ flex: 1, height: '8px', background: '#e5e5e5', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#d97706' }} />
                    </div>
                    <span style={{ width: '24px', textAlign: 'right', color: 'var(--text-muted)' }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
              <select
                aria-label="Sort reviews"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as typeof sortBy)}
                className="input"
                style={{ width: 'auto', minWidth: '170px', background: '#ffffff' }}
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {sortedReviews.map(review => (
                <div key={review.id} style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: '#ffffff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ color: '#d97706' }}>
                        {'★'.repeat(Math.round(review.rating))}{'☆'.repeat(5 - Math.round(review.rating))}
                      </span>
                      <strong style={{ fontSize: '0.95rem' }}>{review.customerName || 'Customer'}</strong>
                      {review.verifiedPurchase && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--success)', background: 'rgba(21,128,61,0.1)', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(review.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  {review.title && <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{review.title}</div>}
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{review.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
