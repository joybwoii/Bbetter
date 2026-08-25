"use client";
import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase/config';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { loginUser, logoutUser } from '@/lib/actions/auth';
import { useAuth } from '@/context/AuthContext';
import styles from './page.module.css';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { user, loading: authLoading, isAdmin } = useAuth();

  const handleLogout = async () => {
    try {
      if (auth) await signOut(auth);
      await logoutUser();
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      if (!auth) throw new Error('Auth is not initialized');
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();

      const res = await loginUser(idToken);

      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      // Redirect to original destination if provided, otherwise go home
      if (redirect) {
        router.push(redirect);
      } else {
        router.push('/');
      }
      router.refresh();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('Invalid email or password. Please try again.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.');
      } else {
        setError(err.message || 'An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className={styles.authContainer}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <span className="spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 className={styles.title}>My Account</h1>
            <p className={styles.subtitle}>Manage your orders and preferences</p>
          </div>

          <div style={{ backgroundColor: 'var(--surface-hover)', padding: '1.5rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem', textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', backgroundColor: 'var(--foreground)', color: 'var(--background)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 600, margin: '0 auto 1rem auto' }}>
              {user.email?.[0].toUpperCase()}
            </div>
            <p style={{ fontWeight: 600, fontSize: '1.125rem' }}>{user.displayName || user.email}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              {isAdmin ? 'Administrator' : 'Customer'}
            </p>
          </div>

          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <button onClick={() => router.push('/my-orders')} className="btn btn-primary" style={{ width: '100%' }}>
              My Orders
            </button>
            {isAdmin && (
              <button onClick={() => router.push('/admin')} className="btn btn-outline" style={{ width: '100%' }}>
                Admin Dashboard
              </button>
            )}
            <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%', color: 'var(--error)', borderColor: 'var(--error)' }}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 className={styles.title}>Welcome Back</h1>
          <p className={styles.subtitle}>Sign in to access your orders</p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#dc2626',
            padding: '0.875rem 1rem',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.875rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: '1px' }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="email">Email address</label>
            <input type="email" name="email" id="email" className="input" placeholder="you@example.com" required autoComplete="email" />
          </div>
          <div className={styles.formGroup}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label className={styles.label} htmlFor="password" style={{ marginBottom: 0 }}>Password</label>
              <Link href="/auth/forgot" className={styles.forgotLink}>Forgot password?</Link>
            </div>
            <input type="password" name="password" id="password" className="input" placeholder="••••••••" required autoComplete="current-password" />
          </div>

          <button
            type="submit"
            className={`btn btn-primary ${styles.loginBtn}`}
            disabled={loading}
          >
            {loading && <span className="spinner" />}
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className={styles.footerText}>
          Don&apos;t have an account? <Link href="/auth/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
