"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import styles from './Header.module.css';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase/config';
import { signOut } from 'firebase/auth';
import { logoutUser } from '@/lib/actions/auth';
import { Category } from '@/types';

export default function Header({ categories = [] }: { categories?: Category[] }) {
  const { cartCount, setIsCartOpen } = useCart();
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearch(false);
      setSearchQuery('');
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
        <nav className={styles.nav}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button className={styles.mobileMenuBtn} onClick={() => setIsMobileMenuOpen(true)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <Link href="/" className={styles.brand} style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-0.05em', textTransform: 'uppercase' }}>Bbetter</span>
            </Link>
          </div>

          <div className={styles.links}>
            {categories.map((category) => (
              <div key={category.id}>
                {navLink(`/category/${category.id}`, category.name)}
              </div>
            ))}
            {categories.length === 0 && (
              <>
                {navLink('/category/men', 'Men')}
                {navLink('/category/women', 'Women')}
              </>
            )}
          </div>

          <div className={styles.actions}>
            {showSearch ? (
              <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-full)', padding: '0.25rem 0.5rem', border: '1px solid var(--border)' }}>
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Search..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.875rem', width: '120px', paddingLeft: '0.5rem' }} 
                />
                <button type="button" onClick={() => setShowSearch(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: 'var(--text-muted)' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </form>
            ) : (
              <button className={styles.iconBtn} aria-label="Search" onClick={() => setShowSearch(true)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </button>
            )}
            
            <div style={{ position: 'relative' }}>
              {user && !loading ? (
                <>
                  <button 
                    className={styles.iconBtn} 
                    aria-label="Account Menu"
                    onClick={() => setShowDropdown(!showDropdown)}
                  >
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user.displayName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}</span>
                    </div>
                  </button>
                  {showDropdown && (
                    <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0.5rem', minWidth: '150px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', zIndex: 100 }}>
                      <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', marginBottom: '0.5rem', wordBreak: 'break-all' }}>
                        {user.email}
                      </div>
                      {isAdmin && (
                        <Link href="/admin" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left', fontWeight: 'bold' }} onClick={() => setShowDropdown(false)}>
                          Admin Dashboard
                        </Link>
                      )}
                      <Link href="/my-orders" className={styles.link} style={{ display: 'block', padding: '0.5rem', margin: 0, textAlign: 'left' }} onClick={() => setShowDropdown(false)}>
                        My Orders
                      </Link>
                      <button onClick={handleLogout} className={styles.link} style={{ display: 'block', width: '100%', padding: '0.5rem', margin: 0, textAlign: 'left', color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }}>
                        Log Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link href="/auth/login" className={styles.iconBtn} aria-label="Account">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </Link>
              )}
            </div>

            <button 
              className={styles.iconBtn} 
              aria-label="Cart" 
              style={{ position: 'relative' }}
              onClick={() => setIsCartOpen(true)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              {cartCount > 0 && (
                <span className={styles.cartBadge}>{cartCount}</span>
              )}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className={styles.mobileDrawerOverlay} onClick={() => setIsMobileMenuOpen(false)}>
          <div className={styles.mobileDrawer} onClick={e => e.stopPropagation()}>
            <div className={styles.mobileDrawerHeader}>
              <span style={{ fontWeight: 800, fontSize: '1.25rem', textTransform: 'uppercase' }}>Menu</span>
              <button onClick={() => setIsMobileMenuOpen(false)} className={styles.iconBtn}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <div className={styles.mobileDrawerLinks}>
              {categories.map((category) => (
                <div key={category.id} onClick={() => setIsMobileMenuOpen(false)}>
                  {navLink(`/category/${category.id}`, category.name)}
                </div>
              ))}
              {categories.length === 0 && (
                <>
                  <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/category/men', 'Men')}</div>
                  <div onClick={() => setIsMobileMenuOpen(false)}>{navLink('/category/women', 'Women')}</div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
