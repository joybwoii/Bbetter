"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import styles from './Header.module.css';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { auth } from '@/lib/firebase/config';
import { signOut } from 'firebase/auth';
import { logoutUser } from '@/lib/actions/auth';

export default function Header() {
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSearch(false);
        setShowDropdown(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearch(false);
    }
  };

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={`${styles.link} ${pathname === href ? styles.activeLink : ''}`}
    >
      {label}
    </Link>
  );

  const handleLogout = async () => {
    try {
      if (auth) await signOut(auth);
      await logoutUser();
      router.push('/');
      router.refresh();
      setShowDropdown(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header className={`${styles.header} ${isScrolled ? styles.scrolled : ''}`}>
      <div className="container">
        <nav className={styles.nav} aria-label="Primary Navigation">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              aria-label="Open menu"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <Link href="/" className={styles.brand} style={{ gap: '0.45rem' }}>
              <img src="/logo-mark.png" alt="Bbetter logo" width={26} height={26} style={{ objectFit: 'contain' }} />
              <span style={{ textTransform: 'none', letterSpacing: '-0.04em' }}>Bbetter.</span>
            </Link>
          </div>

          <div className={styles.links}>
            {navLink('/shop', 'Shop All')}
            {navLink('/category/men', 'Men')}
            {navLink('/category/women', 'Women')}
            {navLink('/shop?sort=most-selling', 'Bestsellers')}
            {navLink('/shop?sort=newest', 'New Arrivals')}
          </div>

          <div className={styles.actions}>
            {showSearch ? (
              <form
                onSubmit={handleSearch}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: 'var(--surface)',
                  borderRadius: 'var(--radius-full)',
                  padding: '0.25rem 0.65rem',
                  border: '1px solid var(--border)',
                }}
              >
                <input
                  type="search"
                  autoFocus
                  placeholder="Search fragrances..."
                  aria-label="Search products"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    fontSize: '0.875rem',
                    width: '150px',
                    paddingLeft: '0.25rem',
                    color: 'var(--foreground)',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    style={{ padding: '0.2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setShowSearch(false)}
                  style={{ padding: '0.25rem', color: 'var(--text-muted)' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </form>
            ) : (
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Search"
                onClick={() => setShowSearch(true)}
              >
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            )}

            <Link href="/wishlist" className={styles.iconBtn} aria-label="Wishlist" style={{ position: 'relative' }}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {wishlistCount > 0 && <span className={styles.cartBadge}>{wishlistCount}</span>}
            </Link>

            <div style={{ position: 'relative' }}>
              {user && !loading ? (
                <>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label="Account Menu"
                    onClick={() => setShowDropdown(!showDropdown)}
                  >
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--surface-hover)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                        {user.displayName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                  </button>
                  {showDropdown && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        marginTop: '0.5rem',
                        backgroundColor: 'var(--background)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.5rem',
                        minWidth: '185px',
                        boxShadow: 'var(--shadow-md)',
                        zIndex: 100,
                      }}
                    >
                      <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', marginBottom: '0.35rem', wordBreak: 'break-all' }}>
                        {user.email}
                      </div>
                      {isAdmin && (
                        <Link href="/admin" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left', fontWeight: 700 }} onClick={() => setShowDropdown(false)}>
                          Admin Dashboard
                        </Link>
                      )}
                      <Link href="/account" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left' }} onClick={() => setShowDropdown(false)}>
                        My Profile & Addresses
                      </Link>
                      <Link href="/my-orders" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left' }} onClick={() => setShowDropdown(false)}>
                        My Orders
                      </Link>
                      <Link href="/wishlist" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left' }} onClick={() => setShowDropdown(false)}>
                        Wishlist
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className={styles.link}
                        style={{ display: 'block', width: '100%', padding: '0.5rem', margin: 0, textAlign: 'left', color: 'var(--danger)' }}
                      >
                        Log Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link href="/auth/login" className={styles.iconBtn} aria-label="Account">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </Link>
              )}
            </div>

            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Cart"
              style={{ position: 'relative' }}
              onClick={() => setIsCartOpen(true)}
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className={styles.mobileDrawerOverlay} onClick={() => setIsMobileMenuOpen(false)}>
          <div className={styles.mobileDrawer} onClick={e => e.stopPropagation()}>
            <div className={styles.mobileDrawerHeader}>
              <span style={{ fontWeight: 800, fontSize: '1.25rem', textTransform: 'uppercase' }}>Bbetter</span>
              <button type="button" aria-label="Close menu" onClick={() => setIsMobileMenuOpen(false)} className={styles.iconBtn}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className={styles.mobileDrawerLinks}>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/shop', 'Shop All')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/category/men', 'Men')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/category/women', 'Women')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/shop?sort=most-selling', 'Bestsellers')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/shop?sort=newest', 'New Arrivals')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/wishlist', 'Wishlist')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/track-order', 'Track Order')}</div>
              <div onClick={() => setIsMobileMenuOpen(false)}>{navLink(user ? '/account' : '/auth/login', user ? 'My Account' : 'Sign In')}</div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
