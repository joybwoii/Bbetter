"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { auth } from '@/lib/firebase/config';
import { sendPasswordResetEmail } from 'firebase/auth';
import styles from './page.module.css';

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;

    if (!email) {
      setError('Please enter your email address');
      setLoading(false);
      return;
    }

    try {
      if (!auth) throw new Error('Authentication is not initialized properly.');
      await sendPasswordResetEmail(auth, email);
      // Always show success — never reveal whether an email exists or not
      setSuccess('If an account with this email exists, a password reset link has been sent. Please check your inbox.');
    } catch (err: any) {
      console.error(err);
      // Map Firebase errors to generic messages — do NOT expose user-not-found
      if (
        err.code === 'auth/invalid-email'
      ) {
        setError('Please enter a valid email address.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait a few minutes and try again.');
      } else {
        // For all other errors (including user-not-found), show generic success message
        // to prevent user enumeration
        setSuccess('If an account with this email exists, a password reset link has been sent. Please check your inbox.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 className={styles.title}>Reset Password</h1>
          <p className={styles.subtitle}>Enter your email to receive a password reset link</p>
        </div>

        {error && <div className={styles.errorMessage}>{error}</div>}
        {success && <div className={styles.successMessage}>{success}</div>}

        {!success && (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="email">Email address</label>
              <input 
                type="email" 
                name="email" 
                id="email" 
                className="input" 
                placeholder="you@example.com" 
                required 
              />
            </div>

            <button 
              type="submit" 
              className={`btn btn-primary ${styles.submitBtn}`} 
              disabled={loading}
            >
              {loading && <span className="spinner"></span>}
              {loading ? 'Sending link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className={styles.footerText}>
          Remembered your password? <Link href="/auth/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
