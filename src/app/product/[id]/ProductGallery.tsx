'use client';
import { useState, useRef } from 'react';
import Image from 'next/image';
import styles from './page.module.css';

interface ProductGalleryProps {
  images: string[];
  name: string;
}

export default function ProductGallery({ images, name }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const galleryImages = images && images.length > 0 ? images : ['https://placehold.co/600x600?text=No+Image'];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || galleryImages.length <= 1) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        setActiveIndex(prev => (prev + 1) % galleryImages.length);
      } else {
        setActiveIndex(prev => (prev - 1 + galleryImages.length) % galleryImages.length);
      }
    }
    touchStartX.current = null;
  };

  return (
    <div className={styles.mediaSection}>
      <div
        className={styles.mainMedia}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => setIsZoomed(true)}
        role="button"
        tabIndex={0}
        aria-label={`Zoom image of ${name}`}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') setIsZoomed(true);
        }}
        style={{ cursor: 'zoom-in', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}
      >
        <Image
          src={galleryImages[activeIndex]}
          alt={name}
          fill
          style={{ objectFit: 'contain', padding: '1rem', transition: 'transform 250ms ease' }}
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <span
          style={{
            position: 'absolute',
            bottom: '0.75rem',
            right: '0.75rem',
            background: 'rgba(255,255,255,0.9)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)',
            padding: '0.25rem 0.65rem',
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
          }}
        >
          Click to zoom
        </span>
      </div>

      {galleryImages.length > 1 && (
        <div className={styles.thumbnails}>
          {galleryImages.map((img, idx) => (
            <button
              type="button"
              key={idx}
              className={`${styles.thumbnail} ${idx === activeIndex ? styles.active : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}`}
              style={{ borderRadius: 'var(--radius-sm)' }}
            >
              <Image
                src={img}
                alt={`${name} thumbnail ${idx + 1}`}
                fill
                style={{ objectFit: 'cover' }}
                sizes="150px"
              />
            </button>
          ))}
        </div>
      )}

      {isZoomed && (
        <div
          onClick={() => setIsZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product image"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.82)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setIsZoomed(false)}
            style={{
              position: 'absolute',
              top: '1.25rem',
              right: '1.25rem',
              color: '#ffffff',
              fontSize: '1.75rem',
              padding: '0.5rem',
            }}
          >
            ×
          </button>
          <div style={{ position: 'relative', width: 'min(90vw, 720px)', height: 'min(80vh, 720px)', background: '#ffffff', borderRadius: 'var(--radius-lg)' }}>
            <Image
              src={galleryImages[activeIndex]}
              alt={name}
              fill
              style={{ objectFit: 'contain', padding: '1.5rem' }}
              sizes="90vw"
            />
          </div>
        </div>
      )}
    </div>
  );
}
