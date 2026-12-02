"use client";
import { useState, useMemo } from 'react';
import { Product, Category } from '@/types';
import ProductCard from './ProductCard';
import { getProductReviewStats } from '@/lib/reviews';

interface ShopCatalogProps {
  products: Product[];
  categories: Category[];
  initialSort?: string;
  initialCategory?: string;
  initialQuery?: string;
}

const PAGE_SIZE = 12;

export default function ShopCatalog({
  products,
  categories,
  initialSort = 'default',
  initialCategory = 'all',
  initialQuery = '',
}: ShopCatalogProps) {
  const [search, setSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [priceRange, setPriceRange] = useState<'all' | 'under-399' | '400-599' | '600-plus'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState(initialSort);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = products.filter(p => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (inStockOnly && p.stock === 0) return false;

      if (priceRange === 'under-399' && p.price >= 400) return false;
      if (priceRange === '400-599' && (p.price < 400 || p.price > 599)) return false;
      if (priceRange === '600-plus' && p.price < 600) return false;

      if (minRating > 0) {
        const { averageRating, reviewCount } = getProductReviewStats(p);
        if (reviewCount === 0 || averageRating < minRating) return false;
      }

      if (q) {
        const hay = `${p.name} ${p.description || ''} ${p.category || ''} ${p.tag || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'most-selling') {
      sorted.sort((a, b) => getProductReviewStats(b).reviewCount - getProductReviewStats(a).reviewCount);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => getProductReviewStats(b).averageRating - getProductReviewStats(a).averageRating);
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }
    return sorted;
  }, [products, selectedCategory, priceRange, minRating, inStockOnly, search, sortBy]);

  const visibleProducts = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAndSorted.length;

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setPriceRange('all');
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('default');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div>
      {/* Filter Controls */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            placeholder="Search by perfume name, category, or tag..."
            aria-label="Filter products by keyword"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            className="input"
            style={{ flex: '1 1 240px', backgroundColor: '#ffffff' }}
          />

          <select
            aria-label="Filter by price"
            value={priceRange}
            onChange={e => {
              setPriceRange(e.target.value as typeof priceRange);
              setVisibleCount(PAGE_SIZE);
            }}
            className="input"
            style={{ width: 'auto', minWidth: '160px', backgroundColor: '#ffffff' }}
          >
            <option value="all">All Prices</option>
            <option value="under-399">Under ₹400</option>
            <option value="400-599">₹400 – ₹599</option>
            <option value="600-plus">₹600 &amp; above</option>
          </select>

          <select
            aria-label="Filter by customer rating"
            value={minRating}
            onChange={e => {
              setMinRating(Number(e.target.value));
              setVisibleCount(PAGE_SIZE);
            }}
            className="input"
            style={{ width: 'auto', minWidth: '160px', backgroundColor: '#ffffff' }}
          >
            <option value={0}>All Ratings</option>
            <option value={4}>4★ &amp; above</option>
            <option value={3}>3★ &amp; above</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="input"
            style={{ width: 'auto', minWidth: '180px', backgroundColor: '#ffffff' }}
          >
            <option value="default">Sort: Featured</option>
            <option value="most-selling">Popularity</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`btn ${selectedCategory === 'all' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.4rem 1rem', fontSize: '0.78rem' }}
            >
              All ({products.length})
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`btn ${selectedCategory === cat.id ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '0.4rem 1rem', fontSize: '0.78rem' }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={e => {
                setInStockOnly(e.target.checked);
                setVisibleCount(PAGE_SIZE);
              }}
            />
            In stock only
          </label>
        </div>
      </div>

      {/* Results count */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        <span>
          Showing <strong>{visibleProducts.length}</strong> of <strong>{filteredAndSorted.length}</strong> fragrances
        </span>
        {(search || selectedCategory !== 'all' || priceRange !== 'all' || minRating > 0 || inStockOnly) && (
          <button type="button" onClick={resetFilters} style={{ color: 'var(--foreground)', textDecoration: 'underline', fontSize: '0.85rem' }}>
            Clear all filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {visibleProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 1.5rem', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>No matching fragrances found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Try adjusting your search or clearing active filters.</p>
          <button type="button" onClick={resetFilters} className="btn btn-primary">
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '1.35rem',
            }}
          >
            {visibleProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
              <button
                type="button"
                onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}
                className="btn btn-outline"
              >
                Load More ({filteredAndSorted.length - visibleProducts.length} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
