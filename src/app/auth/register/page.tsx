"use client";
import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase/config';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { registerUser, loginUser } from '@/lib/actions/auth';
import styles from './page.module.css';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      // 1. Register user on server (creates Firebase User + Firestore doc)
      const res = await registerUser(formData);
      
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      // 2. Sign in on client to get ID Token
      if (!auth) throw new Error('Auth is not initialized');
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();

      // 3. Set session cookie via server action
      const loginRes = await loginUser(idToken);
      
      if (loginRes.error) {
        setError(loginRes.error);
        setLoading(false);
        return;
      }

      // 4. Success! Redirect
      if (redirect) {
        router.push(redirect);
      } else {
        router.push('/');
      }
      router.refresh();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 className={styles.title}>Join <span style={{ color: 'var(--primary)' }}>B</span>better</h1>
          <p className={styles.subtitle}>Create an account to start shopping smarter.</p>
        </div>

        {error && <div className={styles.errorMessage}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {method === 'email' ? (
            <>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="name">Full Name</label>
                <input type="text" name="name" id="name" className="input" placeholder="Your Name" required />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="email">Email address</label>
                <input type="email" name="email" id="email" className="input" placeholder="you@example.com" required />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="password">Password</label>
                <input type="password" name="password" id="password" className="input" placeholder="Create a password" required minLength={6} />
              </div>
            </>
          ) : null}

          <button 
            type="submit" 
            className={`btn btn-primary ${styles.submitBtn}`} 
            disabled={loading}
          >
            {loading && <span className="spinner"></span>}
            {loading ? 'Processing...' : 'Create Account'}
          </button>
        </form>

        <p className={styles.footerText}>
          Already have an account? <Link href="/auth/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className={styles.authContainer}>Loading...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
